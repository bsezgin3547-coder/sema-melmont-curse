# Pose channels -> bone world transforms (IK), then cloth and chain simulation.
import numpy as np
from scipy.spatial.transform import Rotation as Rot
from scipy.interpolate import PchipInterpolator
from rig import *

FPS = 30
I3 = np.eye(3)

def unit(v):
    return v / max(np.linalg.norm(v), 1e-9)
def direction(az, el):
    a, e = np.radians([az, el])
    return np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)])
def frame(y, z):
    y = unit(y)
    z = z - y * (z @ y)
    if np.linalg.norm(z) < 1e-5:
        z = np.cross(y, [1.0, 0, 0])
    z = unit(z)
    return np.column_stack([np.cross(y, z), y, z])
def euler(pitch, yaw, roll):
    # pitch: lean forward, yaw: turn towards the character's left, roll: tip to the right
    return (Rot.from_euler('y', yaw, degrees=True) * Rot.from_euler('x', pitch, degrees=True)
            * Rot.from_euler('z', roll, degrees=True)).as_matrix()
def slerp(a, b, t):
    if t <= 0:
        return a
    if t >= 1:
        return b
    d = Rot.from_matrix(b @ a.T).as_rotvec()
    return Rot.from_rotvec(d * t).as_matrix() @ a
def between(a, b):
    a, b = unit(a), unit(b)
    c = np.cross(a, b)
    s = np.linalg.norm(c)
    if s < 1e-7:
        return I3 if a @ b > 0 else Rot.from_rotvec(unit(np.cross(a, [0.3, 0.1, 1])) * np.pi).as_matrix()
    return Rot.from_rotvec(c / s * np.arctan2(s, a @ b)).as_matrix()

# ---------------------------------------------------------------- channels
class Channels:
    """Keys of whole poses -> a smooth, monotone curve per number."""
    def __init__(self, keys, duration, loop):
        keys = sorted(keys, key=lambda k: k[0])
        if loop:
            first = keys[0]
            keys = [k for k in keys if k[0] < duration - 1e-6]
            keys = ([(t - duration, p) for t, p in keys] + keys + [(t + duration, p) for t, p in keys]
                    + [(2 * duration + first[0], first[1])])
        t = np.array([k[0] for k in keys])
        self.lo, self.hi = t[0], t[-1]
        self.f = {n: PchipInterpolator(t, np.array([np.atleast_1d(np.asarray(k[1][n], float)) for k in keys]), axis=0)
                  if len(keys) > 1 else (lambda _, v=np.atleast_1d(np.asarray(keys[0][1][n], float)): v)
                  for n in keys[0][1]}
    def __call__(self, t):
        t = min(max(t, self.lo), self.hi)
        return {n: f(t) for n, f in self.f.items()}

# ---------------------------------------------------------------- body solve
def two_bone(start, target, l1, l2, pole):
    d = target - start
    dist = np.clip(np.linalg.norm(d), abs(l1 - l2) + 0.03, l1 + l2 - 0.004)
    u = unit(d)
    p = unit(pole - u * (pole @ u))
    cos = np.clip((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1)
    joint = start + u * l1 * cos + p * l1 * np.sqrt(1 - cos * cos)
    return joint, start + u * dist

REST_DIR = {}
def rest_vec(a, b):
    return POS[b] - POS[a]

PLANT_DEFAULT = np.array([-0.55, 1.20, 0.42])

def solve(c, memory, plant_at):
    R, P = {'root': I3}, {'root': np.zeros(3)}
    def put(name, rot):
        par = PARENT[name]
        R[name] = rot
        P[name] = P[par] + R[par] @ (POS[name] - POS[par])
    hips = euler(*c['hr'])
    R['b_hips'] = hips
    P['b_hips'] = POS['b_hips'] + c['hp']
    bend, twist, side = c['sp']
    for name, k in (('b_spine', 1), ('b_spine2', 2), ('b_chest', 3)):
        put(name, hips @ euler(bend * k / 3, twist * k / 3, side * k / 3))
    chest = R['b_chest']
    head = chest @ euler(*c['hd'])
    put('b_neck', slerp(chest, head, 0.5))
    put('b_head', head)

    # hand targets are written as if standing at rest; the body carries them along
    carry = euler(bend * 0.55, twist * 0.75, side * 0.55)
    pivot = POS['b_spine']
    def place(p):
        local = pivot + carry @ (p - pivot)
        return P['b_hips'] + hips @ (local - POS['b_hips'])
    def aim(d):
        return hips @ carry @ d

    grips = {}
    for sd, sx, key in (('R', -1, 'r'), ('L', 1, 'l')):
        target = place(c[key + 'h'])
        sdir = aim(direction(*c[key + 'a']))
        planted = key == 'r' and c['plant'][0] > 0
        if planted:
            sdir = unit(sdir + (np.array([0, -1.0, 0.05]) - sdir) * c['plant'][0])
            target = target + (plant_at - target) * c['plant'][0]
        stow = c['stow'][0] if sd == 'L' else 0
        if sd == 'R' and not planted:
            # the blade never passes through the floor: tilt it up around the grip
            low = (-0.06 - target[1]) / (SWORD_LEN * S)
            if sdir[1] < low:
                low = min(low, 0.3)
                flat = unit(np.array([sdir[0], 0, sdir[2] + 1e-6]))
                sdir = flat * np.sqrt(1 - low * low) + np.array([0, low, 0])
        # clavicle follows the hand
        sh_rest = chest
        sh_pos = P['b_chest'] + chest @ (POS[f'b_upperarm_{sd}'] - POS['b_chest'])
        local = chest.T @ (target - sh_pos)
        lift = np.clip(np.degrees(np.arctan2(local[1], 0.6)), -8, 28)
        reach = np.clip(local[2] * 22, -12, 18)
        put(f'b_shoulder_{sd}', chest @ euler(0, -sx * reach, sx * lift * 0.7))
        put(f'b_upperarm_{sd}', sh_rest)          # position only, rotation is set below
        S0 = P[f'b_upperarm_{sd}']
        l1 = np.linalg.norm(rest_vec(f'b_upperarm_{sd}', f'b_forearm_{sd}'))
        l2 = np.linalg.norm(rest_vec(f'b_forearm_{sd}', f'b_hand_{sd}'))
        fore_rest = unit(rest_vec(f'b_forearm_{sd}', f'b_hand_{sd}'))
        axis_rest = unit(AXIS[sd])
        grip_rest = m(GRIP[sd])
        offset = grip_rest - POS[f'b_hand_{sd}']
        pole = chest @ c[key + 'e']
        opened = c[key + 'o'][0]
        fdir = aim(direction(*c[key + 'p'][:2]))
        pn = aim(direction(*c[key + 'p'][2:]))
        R_open = frame(fdir, pn) @ frame(np.array([sx, 0.0, 0]), np.array([0, 0, 1.0])).T

        hint = memory.get(sd)
        wrist = target - offset * 0.6
        for it in range(3):
            elbow, wr = two_bone(S0, wrist, l1, l2, pole)
            fore = unit(wr - elbow)
            # not normalised: when the blade lines up with the forearm this fades out and the
            # previous roll of the grip takes over, instead of flipping with numeric noise
            down = np.array([0, -1.0, 0])
            want = (fore - sdir * (fore @ sdir)) + 0.25 * (down - sdir * (down @ sdir))
            z = want if hint is None else 0.55 * unit(hint - sdir * (hint @ sdir)) + 0.45 * want
            z = unit(z - sdir * (z @ sdir))
            R_grip = frame(sdir, z) @ frame(axis_rest, fore_rest).T
            R_hand = slerp(R_grip, R_open, opened)
            wrist = target - R_hand @ offset
        memory[sd] = z
        elbow, wr = two_bone(S0, wrist, l1, l2, pole)
        up_dir, fore = unit(elbow - S0), unit(wr - elbow)
        up_rest = unit(rest_vec(f'b_upperarm_{sd}', f'b_forearm_{sd}'))
        # bend plane: the elbow points backwards in the rest pose
        bend_now = up_dir - fore
        bend_now = unit(bend_now - up_dir * (bend_now @ up_dir)) if np.linalg.norm(bend_now) > 0.12 else unit(pole - up_dir * (pole @ up_dir))
        R_up = frame(up_dir, bend_now) @ frame(up_rest, np.array([0, 0, -1.0])).T
        R[f'b_upperarm_{sd}'] = R_up
        swing = between(R_up @ fore_rest, fore) @ R_up
        # half of the hand's twist goes into the forearm so the wrist does not pinch
        rel = Rot.from_matrix(R_hand @ swing.T).as_quat()
        tw = 2 * np.arctan2(rel[:3] @ fore, rel[3])
        # the forearm eases towards its share of the twist: when the hand's twist wraps past
        # 180 degrees the forearm rolls back over a few frames instead of spinning in one
        tw = (tw + np.pi) % (2 * np.pi) - np.pi
        last = memory.get('tw' + sd, tw)
        tw = last + np.clip(tw - last, -0.45, 0.45)
        memory['tw' + sd] = tw
        R_fore = Rot.from_rotvec(fore * tw * 0.55).as_matrix() @ swing
        put(f'b_forearm_{sd}', R_fore)
        put(f'b_hand_{sd}', R_hand)
        put(f'b_pauldron_{sd}', slerp(R[f'b_shoulder_{sd}'], R_up, 0.3))
        grips[sd] = P[f'b_hand_{sd}'] + R_hand @ offset

        # fingers
        ax_w = axis_rest
        for f in FINGERS:
            a, b = FINGER_AXIS[(sd, f)]
            a, b = m(a), m(b)
            centre = grip_rest + ax_w * ((b - grip_rest) @ ax_w)
            th = 0.35
            away = lambda s: np.linalg.norm(Rot.from_rotvec(ax_w * s * th).apply(b - POS[f'b_{f}1_{sd}']) + POS[f'b_{f}1_{sd}'] - centre)
            sign = 1 if away(1) > away(-1) else -1
            amount = 0.55 if f == 'thumb' else 1.0
            r1 = Rot.from_rotvec(ax_w * sign * np.radians(48) * amount * opened).as_matrix()
            r2 = Rot.from_rotvec(ax_w * sign * np.radians(62) * amount * opened).as_matrix()
            put(f'b_{f}1_{sd}', R_hand @ r1)
            put(f'b_{f}2_{sd}', R_hand @ r1 @ r2)

        # weapon: in the hand, planted in the ground (sword) or hung on the belt (flail)
        wname = f'weapon_{sd}'
        put(wname, R_hand)
        # plant = hand and sword at the planted spot; drop = the sword stays there alone
        p = min(1.0, c['plant'][0] + c['drop'][0])
        if sd == 'R' and p > 0:
            R_pl = between(axis_rest, np.array([0, -1.0, 0.05]))
            R[wname] = slerp(R_hand, R_pl, p)
            P[wname] = P[wname] + (plant_at - P[wname]) * p
        if sd == 'L' and stow > 0:
            belt = P['b_hips'] + hips @ np.array([0.40, -0.04, -0.06])
            R_st = between(axis_rest, hips @ unit(np.array([0.35, 1.0, -0.1])))
            R[wname] = slerp(R_hand, R_st, stow)
            P[wname] = P[wname] + (belt - P[wname]) * stow

    # helmet: on the head, or held between the two hands
    put('b_helmet', head)
    h = c['helm'][0]
    if h > 0:
        mid = (grips['R'] + grips['L']) / 2 + chest @ np.array([0, -0.04, 0.02])
        P['b_helmet'] = P['b_helmet'] + (mid - P['b_helmet']) * h
        R['b_helmet'] = slerp(head, chest, h)

    # legs
    yaw_only = euler(0, c['hr'][1], 0)
    for sd, sx, key in (('R', -1, 'r'), ('L', 1, 'l')):
        put(f'b_thigh_{sd}', hips)
        H = P[f'b_thigh_{sd}']
        l1 = np.linalg.norm(rest_vec(f'b_thigh_{sd}', f'b_shin_{sd}'))
        l2 = np.linalg.norm(rest_vec(f'b_shin_{sd}', f'b_foot_{sd}'))
        foot = c[key + 'f'].copy()
        knee_pole = slerp(yaw_only, hips, 0.7) @ np.array([sx * 0.12, 0, 1.0])
        knee, ankle = two_bone(H, foot, l1, l2, knee_pole)
        for name, a, b, start, end in ((f'b_thigh_{sd}', f'b_thigh_{sd}', f'b_shin_{sd}', H, knee),
                                       (f'b_shin_{sd}', f'b_shin_{sd}', f'b_foot_{sd}', knee, ankle)):
            d = unit(end - start)
            z = knee_pole - d * (knee_pole @ d)
            rot = frame(d, z) @ frame(unit(rest_vec(a, b)), np.array([0, 0, 1.0])).T
            if name == f'b_thigh_{sd}':
                R[name] = rot
            else:
                put(name, rot)
        foot_rot = yaw_only @ euler(c[key + 'fp'][0], 0, 0)
        put(f'b_foot_{sd}', foot_rot)
        put(f'b_toe_{sd}', foot_rot @ euler(-max(0, c[key + 'fp'][0]) * 0.8, 0, 0))
    return R, P, place

# ---------------------------------------------------------------- simulation
def seg_dist(p, a, b):
    ab = b - a
    t = np.clip((p - a) @ ab / max(ab @ ab, 1e-9), 0, 1)
    return a + ab * t

class Strand:
    def __init__(self, names, points, anchor, stiff, damp, gravity):
        self.names, self.rest, self.anchor = names, [np.asarray(p) for p in points], anchor
        self.stiff, self.damp, self.g = stiff, damp, gravity
        self.len = [np.linalg.norm(b - a) for a, b in zip(self.rest, self.rest[1:])]
        self.p = None
        self.rot = [None] * len(self.len)

def strands():
    out = []
    for col, ang in COLUMNS.items():
        pts = [m(column_point(ang, y)) for y in SEG_Y + (SEG_END,)]
        out.append(('skirt', col, Strand([f'b_skirt{col}{i}' for i in (1, 2, 3)], pts, 'b_hips', [0.10, 0.06, 0.04], 0.86, 6.0)))
    for sd in SIDES:
        for c_ in ('a', 'b'):
            names = [f'b_sleeve{c_}1_{sd}', f'b_sleeve{c_}2_{sd}']
            a = POS[names[1]] - POS[names[0]]
            pts = [POS[names[0]], POS[names[1]], POS[names[1]] + a]
            out.append(('sleeve', sd, Strand(names, pts, PARENT[names[0]], [0.16, 0.09], 0.82, 7.0)))
    names = ['b_chain1', 'b_chain2', 'b_chain3', 'b_chain4', 'b_flail']
    out.append(('chain', 'L', Strand(names, [m(p) for p in CHAIN], 'weapon_L',
                                    [0.05, 0.04, 0.035, 0.03, 0.03], 0.80, 9.8)))
    return out

def simulate(sts, R, P, dt):
    hips = R['b_hips']
    for kind, tag, s in sts:
        A = R[s.anchor]
        top = P[s.anchor] + A @ (s.rest[0] - POS[s.anchor])
        if kind == 'chain':
            target = [top]
            for L in s.len:
                target.append(target[-1] - np.array([0, L, 0]))
        elif kind == 'skirt':
            follow = slerp(I3, hips, 0.75)
            target = [top]
            for a, b in zip(s.rest, s.rest[1:]):
                target.append(target[-1] + follow @ (b - a))
        else:
            d = unit(0.3 * (A @ np.array([0, -1.0, 0])) + 0.7 * np.array([0, -1.0, -0.22]))
            target = [top]
            for L in s.len:
                target.append(target[-1] + d * L)
        if s.p is None:
            s.p = [t.copy() for t in target]
            s.prev = [t.copy() for t in target]
        sub = 3
        h = dt / sub
        for _ in range(sub):
            for i in range(1, len(s.p)):
                vel = (s.p[i] - s.prev[i]) * s.damp ** (1 / sub)
                s.prev[i] = s.p[i].copy()
                k = s.stiff[min(i - 1, len(s.stiff) - 1)]
                s.p[i] = s.p[i] + vel + np.array([0, -s.g, 0]) * h * h + (target[i] - s.p[i]) * k
            s.p[0] = s.prev[0] = top
            for i in range(1, len(s.p)):
                if kind == 'skirt':
                    # legs push the cloth outwards, never through to the other side
                    out_dir = unit(np.array([np.sin(np.radians(COLUMNS[tag])), 0, np.cos(np.radians(COLUMNS[tag]))]))
                    out_dir = euler(0, np.degrees(np.arctan2(hips[0, 2], hips[2, 2])), 0) @ out_dir
                    for sd in SIDES:
                        for a, b in ((f'b_thigh_{sd}', f'b_shin_{sd}'), (f'b_shin_{sd}', f'b_foot_{sd}')):
                            q = seg_dist(s.p[i], P[a], P[b])
                            d = s.p[i] - q
                            if np.linalg.norm(d - out_dir * (d @ out_dir)) < 0.24 and d @ out_dir < 0.13:
                                s.p[i] = s.p[i] + out_dir * (0.13 - d @ out_dir) * 0.8
                if kind == 'chain':
                    a, b = P['b_hips'], P['b_neck']
                    q = seg_dist(s.p[i], a, b)
                    d = s.p[i] - q
                    n = np.linalg.norm(d)
                    if n < 0.34:
                        s.p[i] = q + unit(d) * 0.34
                floor = 0.20 if (kind == 'chain' and i >= 4) else 0.025
                if s.p[i][1] < floor:
                    s.p[i] = np.array([s.p[i][0], floor, s.p[i][2]])
                    s.prev[i] = s.prev[i] + (s.p[i] - s.prev[i]) * 0.5
                d = s.p[i] - s.p[i - 1]
                s.p[i] = s.p[i - 1] + unit(d) * s.len[i - 1]
        par = A
        pos = top
        for i, name in enumerate(s.names):
            d0 = s.rest[i + 1] - s.rest[i]
            # the chain turns from its own last frame, so the head never flips about itself
            base = s.rot[i] if kind == 'chain' and s.rot[i] is not None else par
            rot = between(base @ d0, s.p[i + 1] - s.p[i]) @ base
            s.rot[i] = rot
            R[name] = rot
            P[name] = pos
            pos = pos + rot @ d0
            par = rot

def bake(clip):
    """clip: dict(duration, loop, keys=[(t, pose)], plant=vec) -> times, [(R, P)]"""
    dur, loop = clip['duration'], clip['loop']
    ch = Channels(clip['keys'], dur, loop)
    n = max(2, int(round(dur * FPS)) + 1)
    times = np.linspace(0, dur, n)
    dt = dur / (n - 1)
    plant = np.asarray(clip.get('plant_at', PLANT_DEFAULT), float)
    sts, memory, out = strands(), {}, []
    if loop:
        warm = max(2, int(np.ceil(2.5 / dur)))
        for k in range(warm * (n - 1)):
            R, P, _ = solve(ch((k % (n - 1)) * dt), memory, plant)
            simulate(sts, R, P, dt)
    else:
        for k in range(45):
            R, P, _ = solve(ch(0), memory, plant)
            simulate(sts, R, P, dt)
    for i, t in enumerate(times):
        R, P, _ = solve(ch(t % dur if loop else t), memory, plant)
        simulate(sts, R, P, dt)
        out.append((R, P))
    if loop:  # close the seam of the simulated parts
        first = out[0]
        k = min(8, n // 3)
        for j in range(k):
            i = n - k + j
            a = (j + 1) / k
            R, P = out[i]
            for _, _, s in sts:
                for name in s.names:
                    R[name] = slerp(R[name], first[0][name], a)
                    P[name] = P[name] + (first[1][name] - P[name]) * a
    return times, out
