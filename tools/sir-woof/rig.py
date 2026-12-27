"""Pose -> bone rotations (FK + leg IK) and numpy skinning used to verify every clip."""
import numpy as np
from model import *

I3 = np.eye(3)
TIP = load_sword(SWORD)[3]['tip']
def Rx(a): a = np.radians(a); return np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
def Ry(a): a = np.radians(a); return np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
def Rz(a): a = np.radians(a); return np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
def R(p=0, y=0, r=0): return Ry(y) @ Rx(-p) @ Rz(r)  # +p nose up, +y towards the wolf's left (+X)

REST = {n: BONES[n][1] for n in NAMES}
PAWS = ['fl', 'fr', 'rl', 'rr']
CENTER = v(0, 2.30, 0)
# paw joint height that puts the sole on the floor, filled in from the mesh
SOLE = {}
NEUTRAL = {'fl': v(.76, 0, 1.74), 'fr': v(-.82, 0, 1.68), 'rl': v(.80, 0, -.92), 'rr': v(-.62, 0, -.96)}

DEFAULT = dict(bx=0, by=0, bz=0, pitch=0, yaw=0, roll=0, turn=0,
               sp=0, sy=0, sr=0, np_=0, ny=0, hp=0, hy=0, hr=0, jaw=0, ears=0,
               tp=0, ty=0, tc=0, swp=0, swy=0, swr=0, free=0, fx=-1.6, fy=.2, fz=2.0, fyaw=0, fpitch=0, froll=0,
               loose=0, breath=0)
for k in PAWS: DEFAULT.update({k+'x': 0, k+'y': 0, k+'z': 0, k+'f': 0, k+'t': 0})

def frame(d, pole):
    d = unit(d); p = pole - d * (pole @ d); p = unit(p)
    return np.stack([d, p, np.cross(d, p)], 1)

def solve(P):
    """Returns global rotation and position of every bone, in root space (turn is the root's)."""
    G, X = {}, {}
    G['root'] = I3; X['root'] = v(0, 0, 0)
    body = R(P['pitch'], P['yaw'], P['roll'])
    G['pelvis'] = body
    X['pelvis'] = CENTER + body @ (REST['pelvis'] - CENTER) + v(P['bx'], P['by'], P['bz'])
    def child(n, local):
        parent = BONES[n][0]
        X[n] = X[parent] + G[parent] @ (REST[n] - REST[parent])
        G[n] = G[parent] @ local
    for n in ('spine_01', 'spine_02', 'chest_bone'):
        child(n, R(P['sp']/3 + (P['breath'] if n == 'chest_bone' else 0), P['sy']/3, P['sr']/3))
    child('neck', R(P['np_'], P['ny'], 0))
    child('head_bone', R(P['hp'], P['hy'], P['hr']))
    child('jaw_bone', R(-P['jaw'], 0, 0))
    for side, n in ((1, 'ear_l'), (-1, 'ear_r')):
        child(n, R(P['ears'], 0, side * P['ears'] * .25))
    for i in range(4):
        w = [1, .9, .8, .7][i]
        child(f'tail_0{i+1}', R(-(P['tp']/4*w*1.3 + P['tc']*(i > 0)/3), -P['ty']/4*(.6 + .25*i), 0))
    child('weapon', R(P['swp'], P['swy'], P['swr']))
    loose = P['loose']
    for k in PAWS:
        up, lo, ft, toe = (f'{k}_{s}' for s in ('upper', 'lower', 'foot', 'toe'))
        parent = BONES[up][0]; Gp = G[parent]
        J = LEGS[k]
        S = X[parent] + Gp @ (J[0] - REST[parent])
        off = v(P[k+'x'], P[k+'y'], P[k+'z'])
        planted = v(NEUTRAL[k][0], SOLE[k], NEUTRAL[k][2]) + off
        carried = X[parent] + Gp @ (v(NEUTRAL[k][0], SOLE[k], NEUTRAL[k][2]) - REST[parent] + off)
        target = planted * (1 - loose) + carried * loose
        follow = loose * Gp + (1 - loose) * I3
        U_, _, Vt = np.linalg.svd(follow); follow = U_ @ Vt
        foot_rot = follow @ Rx(P[k+'f'])
        toe_rot = follow @ Rx(P[k+'t'])
        W = target - foot_rot @ (J[3] - J[2])
        a, b = np.linalg.norm(J[1] - J[0]), np.linalg.norm(J[2] - J[1])
        d = W - S; L = np.linalg.norm(d)
        # the shoulder blade / hip gives a little before the leg runs out of reach
        if L > (a + b) * .97:
            give = min(.22, L - (a + b) * .97); S = S + d / L * give; d = W - S; L = np.linalg.norm(d)
        L = np.clip(L, abs(a - b) + .12, (a + b) * .998); d = unit(d) * L
        pole = v(0, 0, -1) if k[0] == 'f' else v(0, 0, 1)
        newpole = Gp @ pole
        ca = (a*a + L*L - b*b) / (2*a*L); h = np.sqrt(max(0, 1 - ca*ca))
        u = unit(d); n_ = unit(newpole - u * (newpole @ u))
        E = S + u * a * ca + n_ * a * h
        Wr = S + d
        G[up] = frame(E - S, newpole) @ frame(J[1] - J[0], pole).T
        G[lo] = frame(Wr - E, newpole) @ frame(J[2] - J[1], pole).T
        G[ft] = foot_rot; G[toe] = toe_rot
        X[up] = S; X[lo] = S + G[up] @ (J[1] - J[0]); X[ft] = X[lo] + G[lo] @ (J[2] - J[1]); X[toe] = X[ft] + foot_rot @ (J[3] - J[2])
    # the sword either rides in the jaws or lies free in root space (planted, dropped)
    Sr = sword_rest()
    held_R = G['weapon'] @ Sr; held_X = X['weapon']
    # the point never digs far into the floor: the grip gives in the jaws instead
    d = (Ry(P['turn']) @ held_R)[:, 0]
    floor_y = (-.12 - held_X[1]) / TIP
    if d[1] < floor_y:
        floor_y = max(floor_y, -.999)
        flat_ = v(d[0], 0, d[2]); flat_ = flat_ / np.linalg.norm(flat_)
        want = flat_ * np.sqrt(1 - floor_y**2) + v(0, floor_y, 0)
        ax = np.cross(d, want); s_ = np.linalg.norm(ax); c_ = d @ want
        ax = ax / s_
        K_ = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
        Q = I3 + K_ * s_ + K_ @ K_ * (1 - c_)
        held_R = Ry(P['turn']).T @ Q @ Ry(P['turn']) @ held_R
    if P['free'] > 0:
        f = P['free']
        free_R = Ry(P['fyaw']) @ Rz(P['fpitch']) @ Rx(P['froll'])  # sword +X = blade
        Rm = held_R * (1 - f) + free_R * f
        U_, _, Vt = np.linalg.svd(Rm); held_R = U_ @ np.diag([1, 1, np.linalg.det(U_ @ Vt)]) @ Vt
        held_X = held_X * (1 - f) + v(P['fx'], P['fy'], P['fz']) * f
    G['sword'] = held_R; X['sword'] = held_X
    return G, X

class Body:
    def __init__(s):
        _, P, N, UV, I, _ = load_wolf(WOLF)
        J, W = skin(P, I); s.P, s.J, s.W = P, J, W
        for k in PAWS:
            ids = [BI[f'{k}_toe']]
            m = (np.where(np.isin(J, ids), W, 0).sum(1) > .5)
            SOLE[k] = float(LEGS[k][3][1] - np.percentile(P[m, 1], .5))
    def pose(s, G, X, sub=1):
        P, J, W = s.P[::sub], s.J[::sub], s.W[::sub]
        out = np.zeros_like(P)
        rest = np.stack([REST[n] for n in NAMES]); g = np.stack([G[n] for n in NAMES]); x = np.stack([X[n] for n in NAMES])
        for c in range(4):
            j = J[:, c]
            out += W[:, c, None] * (np.einsum('nij,nj->ni', g[j], P - rest[j]) + x[j])
        return out

    def groups(s):
        if not hasattr(s, '_g'):
            dom = s.J[np.arange(len(s.J)), s.W.argmax(1)]
            sub = np.arange(len(s.J))
            def of(names): return sub[np.isin(dom, [BI[n] for n in names])][::2]
            s._g = {k: of([f'{k}_toe', f'{k}_foot']) for k in PAWS}
            s._g['tail'] = of([f'tail_0{i}' for i in range(1, 5)])
            s._g['head'] = of(['head_bone', 'jaw_bone', 'neck', 'ear_l', 'ear_r'])
            s._g['trunk'] = of([n for n in NAMES if n in ('pelvis', 'spine_01', 'spine_02', 'chest_bone') or n.endswith('upper') or n.endswith('lower')])
        return s._g
    def lows(s, p):
        G, X = solve(p); Rt = Ry(p['turn'])
        V = s.pose(G, X)
        return {k: float((V[i] @ Rt.T)[:, 1].min()) for k, i in s.groups().items()}

    def settle(s, p):
        """Nudges a pose until nothing sinks through the floor; a lying body is laid onto it."""
        p = dict(p)
        for it in range(10):
            low = s.lows(p)
            if p['loose'] > .02:
                # while the body is still rolling over, folded legs must not prop it back up
                worst = min(low.values()) if p['loose'] > .85 else min(low[k] for k in ('trunk', 'head'))
                gap = -.04 - worst if worst < -.04 else -(worst + .04) * smooth(.5, 1, p['loose'])
                if abs(gap) < .02: break
                p['by'] += float(gap) * .9
                continue
            done = True
            if low['trunk'] < -.03: p['by'] += -low['trunk']; done = False
            if low['head'] < -.03: p['np_'] += min(14, -low['head'] * 30); p['by'] += -low['head'] * .25; done = False
            if low['tail'] < -.03: p['tp'] += min(16, -low['tail'] * 40); done = False
            for k in PAWS:
                if low[k] < -.025: p[k+'y'] += -low[k]; done = False
            if done: break
        return p
