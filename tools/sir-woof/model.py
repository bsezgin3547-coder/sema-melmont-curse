"""Sir Woof static model: aligned wolf, repainted coat, armor, crown, eyes, sword, skeleton, skin weights."""
import io, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components
import glbio

SCALE = 5.2
if len(sys.argv) != 3: sys.exit('Kullanım: python3 tools/sir-woof/export.py <kurt.glb> <kilic.glb>')
WOLF, SWORD = sys.argv[1], sys.argv[2]
v = lambda *a: np.array(a, float)
def unit(a): return a / np.linalg.norm(a)
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def load_wolf(path):
    j, g, img = glbio.load(path)
    a = np.radians(25.35)  # the source stands diagonally; turn its spine onto +Z
    R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    P, N = g['POSITION'] @ R.T, g['NORMAL'] @ R.T
    for k in (0, 2): P[:, k] -= (P[:, k].min() + P[:, k].max()) / 2
    return j, P * SCALE, N, g['TEXCOORD_0'], g['idx'].reshape(-1, 3), img(0)

# ---------------------------------------------------------------- skeleton
BONES = {}  # name -> (parent, rest position)
def bone(n, p, *pos): BONES[n] = (p, v(*pos))
bone('root', None, 0, 0, 0)
bone('pelvis', 'root', 0, 2.30, -0.95)
bone('spine_01', 'pelvis', 0, 2.38, -0.35)
bone('spine_02', 'spine_01', 0, 2.40, 0.30)
bone('chest_bone', 'spine_02', 0, 2.35, 0.90)
bone('neck', 'chest_bone', 0, 2.50, 1.45)
bone('head_bone', 'neck', 0, 2.65, 2.00)
bone('jaw_bone', 'head_bone', 0, 2.40, 2.07)
bone('ear_l', 'head_bone', 0.36, 3.10, 2.20)
bone('ear_r', 'head_bone', -0.36, 3.10, 2.20)
bone('weapon', 'head_bone', 0, 2.22, 2.34)
TAIL = [v(0, 2.36, -1.30), v(0, 2.10, -1.72), v(0, 1.72, -2.10), v(0, 1.30, -2.44), v(0, 0.82, -2.74)]
for i in range(4): bone(f'tail_0{i+1}', 'pelvis' if i == 0 else f'tail_0{i}', *TAIL[i])
# shoulder/hip, elbow/knee, wrist/hock, paw, toe tip
LEGS = {
    'fl': [v(.48, 2.35, 1.12), v(.62, 1.42, .86), v(.64, .50, 1.50), v(.75, .22, 1.80), v(.80, .08, 2.10)],
    'fr': [v(-.52, 2.35, 1.04), v(-.72, 1.42, .76), v(-.76, .50, 1.40), v(-.86, .22, 1.70), v(-.92, .08, 2.00)],
    'rl': [v(.42, 2.25, -.95), v(.62, 1.40, -.62), v(.73, .72, -1.22), v(.90, .22, -.92), v(.99, .06, -.62)],
    'rr': [v(-.38, 2.25, -.95), v(-.42, 1.40, -.62), v(-.33, .72, -1.28), v(-.52, .24, -.96), v(-.60, .08, -.64)],
}
for k, J in LEGS.items():
    for i, part in enumerate(['upper', 'lower', 'foot', 'toe']):
        bone(f'{k}_{part}', ('chest_bone' if k[0] == 'f' else 'pelvis') if i == 0 else f"{k}_{['upper','lower','foot'][i-1]}", *J[i])
NAMES = list(BONES)
BI = {n: i for i, n in enumerate(NAMES)}

def seg_dist(P, a, b):
    ab = b - a; t = np.clip((P - a) @ ab / (ab @ ab), 0, 1)
    return np.linalg.norm(P - a - t[:, None] * ab, axis=1)

def weld(P, I):
    U, inv = np.unique(np.round(P, 4), axis=0, return_inverse=True)
    inv = inv.ravel(); T = inv[I]; n = len(U)
    A = coo_matrix((np.ones(len(T) * 3), (T.ravel(), T[:, [1, 2, 0]].ravel())), (n, n)).tocsr()
    A = ((A + A.T) > 0).astype(float)
    return U, inv, A

def skin(P, I):
    U, inv, A = weld(P, I)
    x, y, z = U.T
    n = len(U); W = np.zeros((n, len(NAMES)))
    # trunk: blend along the spine by z
    chain = ['pelvis', 'spine_01', 'spine_02', 'chest_bone', 'neck', 'head_bone']
    knots = [-.95, -.35, .30, .95, 1.62, 2.08]
    for i, name in enumerate(chain):
        hat = np.zeros(len(knots)); hat[i] = 1
        W[:, BI[name]] = np.interp(z, knots, hat)
    # the lower chest ruff stays with the chest instead of following the head
    low = smooth(2.25, 1.75, y) * smooth(1.2, 1.5, z)
    for name in ('neck', 'head_bone'):
        take = W[:, BI[name]] * low; W[:, BI[name]] -= take; W[:, BI['chest_bone']] += take
    # tail
    tw = smooth(-1.22, -1.55, z) * smooth(.45, .75, y)
    d = np.stack([seg_dist(U, TAIL[i], TAIL[i + 1]) for i in range(4)], 1)
    tt = np.exp(-d / .14); tt /= tt.sum(1, keepdims=True)
    W *= (1 - tw)[:, None]
    for i in range(4): W[:, BI[f'tail_0{i+1}']] += tw * tt[:, i]
    # legs
    for k, J in LEGS.items():
        side = smooth(.02, .22, x * np.sign(J[0][0]))
        if k[0] == 'f':
            band = smooth(.45, .80, z) * smooth(2.45, 2.0, z); top = smooth(2.05, 1.30, y)
        else:
            band = smooth(-.20, -.52, z) * smooth(-1.75, -1.45, z); top = smooth(2.10, 1.40, y)
            band = np.maximum(band, (z < -1.0) * (y < .9))  # hock sticks out behind
        amount = side * band * top
        ds = np.stack([seg_dist(U, J[i], J[i + 1]) for i in range(4)], 1)
        ww = np.exp(-ds / .085); ww /= ww.sum(1, keepdims=True)
        amount = amount * (1 - tw)
        W *= (1 - amount)[:, None]
        for i, part in enumerate(['upper', 'lower', 'foot', 'toe']): W[:, BI[f'{k}_{part}']] += amount * ww[:, i]
    # smooth across the surface
    D = np.asarray(A.sum(1)).ravel(); M = diags(1 / np.maximum(D, 1)) @ A
    for _ in range(3): W = .5 * W + .5 * (M @ W)
    # hips and shoulders get a much wider blend than the joints further down, so deep strides do not tear
    soft = W.copy()
    for _ in range(24): soft = .35 * soft + .65 * (M @ soft)
    wide = (smooth(.75, 1.25, y) * smooth(-1.75, -1.45, z) * smooth(1.9, 1.55, z))[:, None]
    W = W * (1 - wide) + soft * wide
    # ears and jaw are applied after smoothing so they stay crisp
    for side, name in ((1, 'ear_l'), (-1, 'ear_r')):
        e = smooth(3.02, 3.22, y) * smooth(1.95, 2.08, z) * smooth(.16, .26, x * side)
        W *= (1 - e)[:, None]; W[:, BI[name]] += e
    line = np.interp(z, [2.05, 2.25, 2.45, 2.80], [2.36, 2.27, 2.22, 2.22])
    jw = smooth(.02, -.03, y - line) * smooth(2.04, 2.20, z) * smooth(1.80, 1.92, y) * smooth(.45, .34, np.abs(x))
    W *= (1 - jw)[:, None]; W[:, BI['jaw_bone']] += jw
    W /= W.sum(1, keepdims=True)
    # loose fur tufts and teeth are separate shells: each follows one spot of the body rigidly
    ncomp, lab = connected_components(A, directed=False)
    main = np.argmax(np.bincount(lab)); body = np.where(lab == main)[0]; tree = cKDTree(U[body])
    for c in range(ncomp):
        if c == main: continue
        idx = np.where(lab == c)[0]; d, near = tree.query(U[idx]); W[idx] = W[body[near[np.argmin(d)]]]
    W = W[inv]
    J = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, J, 1); w /= w.sum(1, keepdims=True)
    J[w <= 0] = 0
    return J.astype(np.uint8), w.astype(np.float32)

# ---------------------------------------------------------------- coat
def paint(P, N, UV, I, jpg, eyes):
    tex = np.asarray(Image.open(io.BytesIO(jpg)).convert('RGB'), float) / 255
    S = tex.shape[0]
    pos = np.zeros((S, S, 3)); nrm = np.zeros((S, S, 3)); have = np.zeros((S, S), bool)
    for t in I:
        q = UV[t] * S - .5
        lo = np.floor(q.min(0)).astype(int) - 1; hi = np.ceil(q.max(0)).astype(int) + 1
        xs, ys = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1))
        a, b, c = q; den = (b[1]-c[1])*(a[0]-c[0]) + (c[0]-b[0])*(a[1]-c[1])
        if abs(den) < 1e-9: continue
        l1 = ((b[1]-c[1])*(xs-c[0]) + (c[0]-b[0])*(ys-c[1])) / den
        l2 = ((c[1]-a[1])*(xs-c[0]) + (a[0]-c[0])*(ys-c[1])) / den
        l3 = 1 - l1 - l2; m = (l1 > -.02) & (l2 > -.02) & (l3 > -.02)
        xx, yy = xs[m] % S, ys[m] % S
        L = np.stack([l1[m], l2[m], l3[m]], 1)
        pos[yy, xx] = L @ P[t]; nrm[yy, xx] = L @ N[t]; have[yy, xx] = True
    _, near = distance_transform_edt(~have, return_indices=True)
    pos = pos[near[0], near[1]]; nrm = nrm[near[0], near[1]]
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]
    lum = tex @ v(.299, .587, .114)
    soft = gaussian_filter(lum, 7)
    grain = np.clip((lum + .06) / (gaussian_filter(lum, 3) + .06), .55, 1.55)
    shade = np.clip(.45 + 1.15 * soft, .5, 1.25) * grain ** .75
    wobble = gaussian_filter(np.random.default_rng(7).standard_normal((S, S)), 9); wobble *= .16 / wobble.std()
    # height of the navy/white border along the body (z from tail to nose)
    border = np.interp(z, [-2.8, -1.6, -1.0, 0.0, .9, 1.5, 1.9, 2.3, 2.9], [1.6, 1.95, 1.95, 1.85, 1.95, 2.30, 2.50, 2.58, 2.52])
    upper = smooth(-.22, .22, y - border + wobble + .12 * nrm[..., 1])
    navy = v(.150, .200, .360)[None, None] * shade[..., None] * 1.12
    white = v(.775, .750, .690)[None, None] * np.clip(shade * 1.02, 0, 1.2)[..., None]
    white *= (1 - .30 * smooth(.55, .1, y))[..., None]  # dirty paws
    out = white * (1 - upper[..., None]) + navy * upper[..., None]
    r, g, b = tex[..., 0], tex[..., 1], tex[..., 2]
    mouth = (z > 2.0) & (y > 1.8) & (y < 2.5) & (np.abs(x) < .4) & (r > g * 1.45) & (r > .2) & (g < b * 1.35)
    nose = (z > 2.62) & (y > 2.30) & (lum < .2)
    claws = (y < .28) & (lum < .12)
    keep = mouth | nose | claws
    out[keep] = tex[keep]
    for e in eyes:
        d = np.linalg.norm(pos - e, axis=-1)
        rim = smooth(.16, .08, d)[..., None]; out = out * (1 - rim) + v(.04, .05, .09) * rim
    out = np.clip(out, 0, 1)
    b_ = io.BytesIO(); Image.fromarray((out * 255).astype(np.uint8)).save(b_, 'JPEG', quality=90)
    return b_.getvalue()

# ---------------------------------------------------------------- ray casting onto the coat
def ray(P, I, o, d):
    a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
    e1, e2 = b - a, c - a; p = np.cross(d, e2); det = (e1 * p).sum(1)
    ok = np.abs(det) > 1e-10; inv = np.where(ok, 1 / np.where(ok, det, 1), 0)
    s = o - a; u = (s * p).sum(1) * inv; q = np.cross(s, e1); w = (q @ d) * inv; t = (e2 * q).sum(1) * inv
    hit = ok & (u >= 0) & (w >= 0) & (u + w <= 1) & (t > 0)
    return o + d * t[hit].min() if hit.any() else None

# ---------------------------------------------------------------- props (positions in rest-pose space)
def flat(V, F):
    """Flat-shaded triangle soup."""
    V, F = np.asarray(V, float), np.asarray(F)
    p = V[F].reshape(-1, 3); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    return p, np.repeat(n, 3, 0)

def merge(parts):
    return np.concatenate([p for p, _ in parts]), np.concatenate([n for _, n in parts])

def solid(G, out, thick):
    """Extrude a (rows, cols, 3) grid into a closed plate."""
    r, c, _ = G.shape; V = np.concatenate([(G + out * thick).reshape(-1, 3), G.reshape(-1, 3)])
    off = r * c; F = []
    at = lambda i, j: i * c + j
    for i in range(r - 1):
        for j in range(c - 1):
            q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
            F += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
            F += [[q[0]+off, q[2]+off, q[1]+off], [q[0]+off, q[3]+off, q[2]+off]]
    edge = [(0, j) for j in range(c)] + [(i, c-1) for i in range(1, r)] + [(r-1, j) for j in range(c-2, -1, -1)] + [(i, 0) for i in range(r-2, 0, -1)]
    for k in range(len(edge)):
        a, b = at(*edge[k]), at(*edge[(k + 1) % len(edge)])
        F += [[a, b, b+off], [a, b+off, a+off]]
    V = np.array(V); F = np.array(F)
    vol = (V[F[:, 0]] * np.cross(V[F[:, 1]], V[F[:, 2]])).sum()
    if vol < 0: F = F[:, ::-1]
    return flat(V, F)

def ball(c, r, axes=np.eye(3), n=8, m=6):
    V = [c + axes.T @ (np.array([np.sin(np.pi*i/m)*np.cos(2*np.pi*j/n), np.sin(np.pi*i/m)*np.sin(2*np.pi*j/n), np.cos(np.pi*i/m)]) * r) for i in range(m+1) for j in range(n)]
    F = []
    for i in range(m):
        for j in range(n):
            a, b, d, e = i*n+j, i*n+(j+1)%n, (i+1)*n+j, (i+1)*n+(j+1)%n
            F += [[a, d, e], [a, e, b]]
    V = np.array(V); F = np.array(F)
    if ((V[F[:, 0]] - c) * np.cross(V[F[:, 1]] - c, V[F[:, 2]] - c)).sum() < 0: F = F[:, ::-1]
    return flat(V, F)

def pauldron(P, I, side):
    """Three overlapping lames that follow the shoulder surface, plus rivets and a spike."""
    steel, trim = [], []
    zs = np.linspace(.55, 1.55, 9)
    def surface(z, a):
        axis = v(0, 2.25, z); d = v(side * np.cos(a), np.sin(a), 0)
        hit = ray(P, I, axis + d * 4, -d)
        return np.linalg.norm(hit - axis) if hit is not None else .7
    angles = np.linspace(np.radians(-16), np.radians(66), 9)
    R = np.array([[surface(z, a) for z in zs] for a in angles])
    R = gaussian_filter(np.maximum(R, gaussian_filter(R, 1.2)), .9)
    Rf = lambda a, j: np.interp(a, angles, R[:, j])
    for k, (lo, hi, lift) in enumerate([(-4, 20, .05), (13, 40, .09), (33, 60, .13)]):
        aa = np.radians(np.linspace(lo, hi, 4))
        def grid(a_list, extra):
            G = np.zeros((len(a_list), len(zs), 3))
            for i, a in enumerate(a_list):
                for j, z in enumerate(zs):
                    f = np.clip((np.degrees(a) + 4) / 64, 0, 1)
                    zc = 1.12 + (z - 1.05) * (.42 + .42 * np.sin(np.pi * (.12 + .76 * f))) - .10 * f
                    rr = Rf(a, j) + lift + extra - .13 * ((z - 1.05) / .5) ** 2
                    G[i, j] = [side * np.cos(a) * rr, 2.25 + np.sin(a) * rr, zc]
            return G
        G = grid(aa, 0)
        out = G - np.array([0, 2.25, 0]); out[..., 2] = 0; out /= np.linalg.norm(out, axis=2, keepdims=True)
        steel.append(solid(G, out, .05))
        rim = grid(np.array([aa[0], aa[0] + np.radians(5)]), .045)
        trim.append(solid(rim, out[:2], .035))
        for j in (1, 4, 7):
            trim.append(ball(grid([aa[0] + np.radians(10)], .07)[0, j], np.array([.05, .05, .05]), n=6, m=4))
        if k == 2:
            base = grid([np.radians(46)], .05)[0, 4]; d = unit(v(side * .6, .75, -.25))
            a = unit(np.cross(d, v(0, 0, 1))); b = np.cross(d, a)
            V = [base + (a*np.cos(t) + b*np.sin(t)) * .11 for t in np.linspace(0, 2*np.pi, 7)[:-1]] + [base + d * .42]
            F = np.array([[i, (i+1) % 6, 6] for i in range(6)])
            if ((np.array(V)[F].mean(1) - base) * np.cross(np.array(V)[F[:, 1]] - np.array(V)[F[:, 0]], np.array(V)[F[:, 2]] - np.array(V)[F[:, 0]])).sum() < 0: F = F[:, ::-1]
            steel.append(flat(V, F))
    return merge(steel), merge(trim)

def crown(P, I):
    c = ray(P, I, v(0, 6, 2.16), v(0, -1, 0))
    c = v(0, c[1] + .015, 2.16); tilt = np.radians(-8)
    Rx = np.array([[1, 0, 0], [0, np.cos(tilt), -np.sin(tilt)], [0, np.sin(tilt), np.cos(tilt)]])
    gold, gem = [], []
    n = 30; G = np.zeros((3, n + 1, 3)); O = np.zeros_like(G)
    for j in range(n + 1):
        a = 2 * np.pi * j / n; o = v(np.sin(a), 0, np.cos(a))
        tooth = [.30, .22, .15, .15, .22][j % 5]
        for i, h in enumerate([-.04, .08, tooth]):
            G[i, j] = c + Rx @ (o * (.22 + .03 * i) + v(0, h, 0)); O[i, j] = Rx @ o
    gold.append(solid(G, O, .035))
    for k in range(6):
        a = 2 * np.pi * (k * 5) / n; o = v(np.sin(a), 0, np.cos(a))
        gold.append(ball(c + Rx @ (o * .30 + v(0, .31, 0)), np.array([.035]*3), n=6, m=4))
    gem.append(ball(c + Rx @ v(0, .05, .265), np.array([.055, .065, .04]), n=8, m=5))
    return merge(gold), merge(gem), c

def eyes_at(P, I):
    out = []
    for side in (1, -1):
        best = None
        for o in [v(side * .265, 2.70, 5)]:
            d = unit(v(0, 0, -1)); best = ray(P, I, o, d)
        out.append(best)
    return out

def eye_mesh(e, side):
    n = unit(v(side * .34, .06, 1)); a = unit(np.cross(v(0, 1, 0), n)); b = np.cross(n, a)
    t = np.radians(14) * side; a, b = a*np.cos(t) + b*np.sin(t), b*np.cos(t) - a*np.sin(t)
    axes = np.stack([a, b, n])
    return ball(e + n * .012, np.array([.072, .037, .032]), axes, 10, 6), ball(e + n * .038, np.array([.013, .031, .010]), axes, 6, 4)

# ---------------------------------------------------------------- sword
MOUTH = BONES['weapon'][1]
SWORD_LENGTH = 5.4
BLADE_DIR = unit(v(-.82, .0, -.57))  # out of the right side of the mouth, swept back past the mane

def load_sword(path):
    j, g, img = glbio.load(path)
    P = g['POSITION']; c = P.mean(0)
    _, _, Vt = np.linalg.svd(P - c, full_matrices=False)
    X, Y, Z = Vt
    if (P[:, 1] - c[1])[np.argmin((P - c) @ X)] < 0: X = -X        # +X runs to the tip (the low end)
    Z = Z if Z[2] > 0 else -Z; Y = np.cross(Z, X)
    R = np.stack([X, Y, Z]); Q = (P - c) @ R.T
    s = Q[:, 0]; lo, hi = s.min(), s.max(); k = SWORD_LENGTH / (hi - lo)
    wide = np.abs(Q[:, 1] - np.median(Q[:, 1]))
    guard = s[np.argmax(wide)]
    grip = lo + (guard - lo) * .47
    near = np.abs(s - grip) < (guard - lo) * .3
    cy = np.median(Q[near, 1]) if near.any() else 0; cz = np.median(Q[near, 2]) if near.any() else 0
    Q = (Q - v(grip, cy, cz)) * k
    Q[:, 1:] *= 1.45  # a heavier cross-section reads as the greatsword at game size
    N = g['NORMAL'] @ R.T; N = N / v(1, 1.45, 1.45); N /= np.linalg.norm(N, axis=1, keepdims=True); T = g['TANGENT'].copy(); T[:, :3] = T[:, :3] @ R.T
    info = dict(tip=(hi - grip) * k, guard=(guard - grip) * k, pommel=(lo - grip) * k)
    return j, dict(POSITION=Q, NORMAL=N, TANGENT=T, TEXCOORD_0=g['TEXCOORD_0'], idx=g['idx']), img, info

def sword_rest():
    X = BLADE_DIR
    roll = np.radians(18)
    up = v(0, np.cos(roll), np.sin(roll))
    Y = unit(up - X * (up @ X)); Z = np.cross(X, Y)
    return np.stack([X, Y, Z], 1)  # columns: sword axes in world space
