# Skeleton and skin weights. Positions are authored in the source model's units and
# converted to metres (feet on y=0, facing +Z, the character's right side is -X).
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from load import parts

S, G = 0.01403, 82.26
def m(p):
    p = np.asarray(p, float)
    return (p + [0, G, 0]) * S

PARTS = parts()

def islands(v):
    _, weld = np.unique(v['P'].round(3), axis=0, return_inverse=True)
    weld = weld.reshape(-1)
    n = weld.max() + 1
    e = weld[v['F']]
    e = np.concatenate([e[:, [0, 1]], e[:, [1, 2]]])
    _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)
    return lab[weld]

# ---------------------------------------------------------------- weapons and hands
def axis_of(P):
    c = P.mean(0)
    d = np.linalg.svd(P - c, full_matrices=False)[2][0]
    if d[1] < 0:
        d = -d
    return c, d

SIDES = ('R', 'L')
FINGERS = ('index', 'middle', 'ring', 'pinky', 'thumb')
# Island numbers of the gauntlet plates: proximal, middle + distal.
PLATES = {
    'R': ('Hand_Armor_001', {'index': ([5], [4, 10]), 'middle': ([0], [2, 13]), 'ring': ([1], [3, 9]),
                             'pinky': ([8], [6, 12]), 'thumb': ([15], [14, 7])}),
    'L': ('Hand_Armor', {'index': ([6], [16]), 'middle': ([12], [19, 14]), 'ring': ([13], [17, 7]),
                         'pinky': ([10], [18, 11, 8]), 'thumb': ([5], [15, 9])}),
}
WRIST = {'R': (-72.5, 40, 10), 'L': (72, 37, 4.5)}
SWORD_P = PARTS['Sword_High_002']['P']
HANDLE_P = PARTS['Clave_Base_High']['P']
_, SWORD_AXIS = axis_of(SWORD_P)
_, HANDLE_AXIS = axis_of(HANDLE_P)

def grip_point(P, axis, y):
    c = P.mean(0)
    return c + axis * ((y - c[1]) / axis[1])

GRIP = {'R': grip_point(SWORD_P, SWORD_AXIS, 41.5), 'L': grip_point(HANDLE_P, HANDLE_AXIS, 37)}
AXIS = {'R': SWORD_AXIS, 'L': HANDLE_AXIS}
_t = (SWORD_P - GRIP['R']) @ SWORD_AXIS
SWORD_TIP = SWORD_P[_t.argmax()]
SWORD_LEN = _t.max()
SWORD_BLADE = GRIP['R'] + SWORD_AXIS * SWORD_LEN * 0.62

# ---------------------------------------------------------------- bones
BONES = {}   # name -> (parent, position in source units)
def bone(name, parent, pos):
    BONES[name] = (parent, np.asarray(pos, float))

bone('b_hips', 'root', (0, 5, 0))
bone('b_spine', 'b_hips', (0, 19, 0))
bone('b_spine2', 'b_spine', (0, 33, 0))
bone('b_chest', 'b_spine2', (0, 47, 0))
bone('b_neck', 'b_chest', (2, 66, 2))
bone('b_head', 'b_neck', (4, 76, 3))
bone('b_helmet', 'b_head', (6, 90, 6))
FINGER_AXIS = {}
for side, sx in (('R', -1), ('L', 1)):
    bone(f'b_shoulder_{side}', 'b_chest', (sx * 9, 57, 1))
    bone(f'b_upperarm_{side}', f'b_shoulder_{side}', (sx * 23, 55, 2))
    bone(f'b_forearm_{side}', f'b_upperarm_{side}', (sx * 46, 43, 2))
    bone(f'b_hand_{side}', f'b_forearm_{side}', WRIST[side])
    bone(f'b_pauldron_{side}', f'b_shoulder_{side}', (sx * 20, 58, 3))
    mesh, table = PLATES[side]
    v = PARTS[mesh]
    lab = islands(v)
    centre = lambda ids: v['P'][np.isin(lab, ids)].mean(0)
    for f in FINGERS:
        prox, rest = table[f]
        a, b = centre(prox), centre(rest)
        bone(f'b_{f}1_{side}', f'b_hand_{side}', a + (a - b) * 0.45)
        bone(f'b_{f}2_{side}', f'b_{f}1_{side}', (a + b) / 2)
        FINGER_AXIS[(side, f)] = (a, b)
    bone(f'weapon_{side}', f'b_hand_{side}', GRIP[side])
    for col, x in (('a', 37), ('b', 58)):
        top = np.interp(x, [23, 46, 73], [55, 43, 40])
        bone(f'b_sleeve{col}1_{side}', f'b_upperarm_{side}' if col == 'a' else f'b_forearm_{side}', (sx * x, top - 2, 2))
        bone(f'b_sleeve{col}2_{side}', f'b_sleeve{col}1_{side}', (sx * x, top - 22, 2))
    bone(f'b_thigh_{side}', 'b_hips', (sx * 11, 3, 0))
    bone(f'b_shin_{side}', f'b_thigh_{side}', (sx * 13, -34, 2))
    bone(f'b_foot_{side}', f'b_shin_{side}', (sx * 14, -69, -1))
    bone(f'b_toe_{side}', f'b_foot_{side}', (sx * 15.5, -78, 14))

COLUMNS = {'FL': 35, 'SL': 90, 'BL': 145, 'BR': -145, 'SR': -90, 'FR': -35}
SEG_Y = (10, -20, -47)
SEG_END = -74
def column_point(ang, y):
    r = np.interp(y, [-74, -47, -20, 10], [24, 21, 18, 14])
    a = np.radians(ang)
    return np.array([np.sin(a) * r, y, np.cos(a) * r * 0.75 + 1])
for col, ang in COLUMNS.items():
    par = 'b_hips'
    for i, y in enumerate(SEG_Y):
        bone(f'b_skirt{col}{i+1}', par, column_point(ang, y))
        par = f'b_skirt{col}{i+1}'

CHAIN = [(96, 66, 1.5), (98.6, 57, 2.5), (100, 49, 3), (100, 41, 4), (100.2, 32, 6), (100.5, 6, 8)]
# The flail hangs on a longer chain than in the source: links and head are moved down.
CHAIN_STRETCH = 1.25
def stretch(y):
    return CHAIN[0][1] - (CHAIN[0][1] - y) * CHAIN_STRETCH
for _name, _v in PARTS.items():
    if _name.startswith('Chain'):
        _v['P'] = _v['P'].copy()
        _v['P'][:, 1] = stretch(_v['P'][:, 1])
    elif _name == 'Clave_High':
        _v['P'] = _v['P'] + [0, stretch(CHAIN[4][1]) - CHAIN[4][1], 0]
CHAIN = [(x, stretch(y), z) for x, y, z in CHAIN]
par = 'weapon_L'
for i, p in enumerate(CHAIN[:4]):
    bone(f'b_chain{i+1}', par, p)
    par = f'b_chain{i+1}'
bone('b_flail', par, CHAIN[4])

NAMES = list(BONES)
IDX = {n: i for i, n in enumerate(NAMES)}
POS = {n: m(p) for n, (_, p) in BONES.items()}
POS['root'] = np.zeros(3)
PARENT = {n: q for n, (q, _) in BONES.items()}

# ---------------------------------------------------------------- weights
def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def ramp(value, keys):
    """Piecewise linear blend between named bones along one coordinate."""
    out = {}
    xs = [k for k, _ in keys]
    for i, (_, name) in enumerate(keys):
        basis = np.zeros(len(keys))
        basis[i] = 1
        out[name] = out.get(name, 0) + np.interp(value, xs, basis)
    return out

def cloth(P):
    n = len(P)
    W = np.zeros((n, len(NAMES)))
    x, y, z = P.T
    ax = np.abs(x)
    A = ss(21, 33, ax) * ss(-34, -10, y)
    k = ss(18, -6, y)
    torso = ramp(y, [(6, 'b_hips'), (20, 'b_spine'), (34, 'b_spine2'), (49, 'b_chest'), (62, 'b_chest'),
                     (70, 'b_neck'), (78, 'b_head')])
    for name, w in torso.items():
        W[:, IDX[name]] += (1 - A) * (1 - k) * w
    ang = np.degrees(np.arctan2(x, z - 1))
    cols = list(COLUMNS.items())
    order = sorted(cols, key=lambda c: c[1])
    angs = [order[-1][1] - 360] + [a for _, a in order] + [order[0][1] + 360]
    names = [order[-1][0]] + [c for c, _ in order] + [order[0][0]]
    colw = ramp(ang, list(zip(angs, names)))
    segw = ramp(y, [(-60, 3), (-34, 2), (-5, 1)])
    for col, cw in colw.items():
        for seg, sw in segw.items():
            W[:, IDX[f'b_skirt{col}{seg}']] += (1 - A) * k * cw * sw
    armY = np.interp(ax, [20, 23, 46, 73], [56, 55, 43, 40])
    drop = armY - y
    d = ss(5, 20, drop) * ss(22, 36, ax)
    for side, mask in (('R', x < 0), ('L', x >= 0)):
        a = A * mask
        chest = 1 - ss(17, 29, ax)
        fore = ss(40, 52, ax)
        W[:, IDX['b_chest']] += a * (1 - d) * chest
        W[:, IDX[f'b_upperarm_{side}']] += a * (1 - d) * np.clip(1 - chest - fore, 0, 1)
        W[:, IDX[f'b_forearm_{side}']] += a * (1 - d) * fore
        t = ss(38, 57, ax)
        s2 = ss(17, 32, drop)
        for col, cw in (('a', 1 - t), ('b', t)):
            W[:, IDX[f'b_sleeve{col}1_{side}']] += a * d * cw * (1 - s2)
            W[:, IDX[f'b_sleeve{col}2_{side}']] += a * d * cw * s2
    return W

def rigid(n, name):
    W = np.zeros((n, len(NAMES)))
    W[:, IDX[name]] = 1
    return W

def hand_labels(side):
    mesh, table = PLATES[side]
    v = PARTS[mesh]
    lab = islands(v)
    out = np.full(len(v['P']), IDX[f'b_hand_{side}'])
    for f in FINGERS:
        for seg, ids in enumerate(table[f]):
            out[np.isin(lab, ids)] = IDX[f'b_{f}{seg+1}_{side}']
    return v['P'], out

def weights(name, v):
    P = v['P']
    n = len(P)
    x, y, z = P.T
    if name.startswith('Hand_Armor'):
        side = 'R' if name.endswith('001') else 'L'
        _, lab = hand_labels(side)
        W = np.zeros((n, len(NAMES)))
        W[np.arange(n), lab] = 1
        # the cuff plate stays with the forearm
        f = ss(75, 68, np.abs(x))
        W *= (1 - f)[:, None]
        W[:, IDX[f'b_forearm_{side}']] += f
        return W
    if name.startswith('Glove'):
        side = 'R' if name.endswith('001') else 'L'
        Q, lab = hand_labels(side)
        d, i = cKDTree(Q).query(P, k=6)
        w = 1 / (d + 0.3) ** 3
        W = np.zeros((n, len(NAMES)))
        for j in range(6):
            np.add.at(W, (np.arange(n), lab[i[:, j]]), w[:, j])
        W /= W.sum(1, keepdims=True)
        f = ss(75, 68, np.abs(x))
        W *= (1 - f)[:, None]
        W[:, IDX[f'b_forearm_{side}']] += f
        return W
    if name.startswith('ArmArmor'):
        return rigid(n, 'b_forearm_L' if x.mean() > 0 else 'b_forearm_R')
    if name.startswith('Shoulder'):
        return rigid(n, 'b_pauldron_L' if x.mean() > 0 else 'b_pauldron_R')
    if name == 'Plane_010':
        W = np.zeros((n, len(NAMES)))
        for side, mask in (('R', x < 0), ('L', x >= 0)):
            shin = ss(-72, -65, y)
            toe = ss(12, 18, z) * ss(-70, -74, y)
            W[:, IDX[f'b_shin_{side}']] += mask * shin
            W[:, IDX[f'b_toe_{side}']] += mask * (1 - shin) * toe
            W[:, IDX[f'b_foot_{side}']] += mask * (1 - shin) * (1 - toe)
        return W
    if name.startswith('Sword'):
        return rigid(n, 'weapon_R')
    if name == 'Clave_Base_High':
        return rigid(n, 'weapon_L')
    if name == 'Clave_High':
        return rigid(n, 'b_flail')
    if name.startswith('Chain'):
        W = np.zeros((n, len(NAMES)))
        lab = islands(v)
        for i in np.unique(lab):
            cy = y[lab == i].mean()
            seg = next((k for k in range(4) if cy >= CHAIN[k + 1][1]), 3)
            W[lab == i, IDX[f'b_chain{seg+1}']] = 1
        return W
    if name in ('Plane_000', 'Mask2_Sculpt_002', 'Mask2_Sculpt_003'):
        return rigid(n, 'b_helmet')
    return cloth(P)

def skin(name, v):
    W = weights(name, v)
    j = np.argsort(-W, axis=1)[:, :4]
    w = np.take_along_axis(W, j, 1)
    w /= w.sum(1, keepdims=True)
    q = np.floor(w * 255).astype(int)
    q[:, 0] += 255 - q.sum(1)
    j[q == 0] = 0
    return j.astype(np.uint8), q.astype(np.uint8)

# ---------------------------------------------------------------- anchors: name -> (bone, source position)
ANCHORS = {
    'ground': ('root', None), 'head': ('b_head', (6, 88, 6)), 'chest': ('b_chest', (0, 46, 12)),
    'left_hand': ('b_hand_L', tuple(GRIP['L'])), 'right_hand': ('b_hand_R', tuple(GRIP['R'])),
    'left_palm': ('b_hand_L', (79, 37, 10)), 'right_palm': ('b_hand_R', (-80, 41, 17)),
    'weapon_handle': ('weapon_R', tuple(GRIP['R'])), 'weapon_blade': ('weapon_R', tuple(SWORD_BLADE)),
    'weapon_tip': ('weapon_R', tuple(SWORD_TIP)), 'flail_head': ('b_flail', (100.3, stretch(14), 7.5)),
    'grab_anchor': ('b_hand_L', (86, 37, 12)), 'cast_origin': ('b_hand_L', (86, 37, 16)),
    'soul_origin': ('b_chest', (0, 42, 18)),
    'left_foot': ('b_foot_L', (15, -79, 8)), 'right_foot': ('b_foot_R', (-15, -79, 8)),
}
