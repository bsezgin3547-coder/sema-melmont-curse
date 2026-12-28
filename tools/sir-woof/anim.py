"""The 40 clips. A clip is keyframes of pose parameters (and, for gaits, a generator)."""
import numpy as np
from rig import *

Body()  # fills the sole heights solve() needs
FPS = 30
CLIPS = {}

def ease(t, kind):
    if kind == 'in': return t ** 2.4
    if kind == 'out': return 1 - (1 - t) ** 2.4
    if kind == 'lin': return t
    return t * t * (3 - 2 * t)

def sample(keys, t):
    """keys: [(time, {params}, ease)] - every key is a full pose built on the clip base."""
    if t <= keys[0][0]: return dict(keys[0][1])
    for (t0, a, _), (t1, b, e) in zip(keys, keys[1:]):
        if t <= t1:
            u = ease((t - t0) / (t1 - t0), e)
            return {k: a[k] + (b[k] - a[k]) * u for k in a}
    return dict(keys[-1][1])

def clip(name, dur, keys=None, gen=None, loop=False, nxt='idle', phase=1, events=(), base=None, mod=None):
    base = {**DEFAULT, **(base or {})}
    n = int(round(dur * FPS)); dur = n / FPS
    if keys is not None:
        # a key lists only what differs from the clip's base stance
        full = [(k[0], {**base, **k[1]}, k[2] if len(k) > 2 else 'io') for k in keys]
    frames = []
    for i in range(n + 1):
        t = i / FPS
        p = sample(full, t) if keys is not None else {**base, **gen(t / dur)}
        if mod: mod(t, dur, p)
        frames.append(p)
    if loop: frames[-1] = dict(frames[0])
    ev = [(e[0], round(round(e[1] * FPS) / FPS, 4), e[2] if len(e) > 2 else None) for e in events]
    CLIPS[name] = dict(duration=round(dur, 4), loop=loop, next=None if loop or name == 'death' else nxt, phase=phase, events=sorted(ev, key=lambda e: e[1]), frames=frames)

def K(*dicts, **kw):
    out = {}
    for d in dicts: out.update(d)
    out.update(kw); return out

def paws(k, x=0, y=0, z=0, f=0, t=0):
    return {k+'x': x, k+'y': y, k+'z': z, k+'f': f, k+'t': t}

sin = lambda u, c=1, o=0: np.sin(2 * np.pi * (u * c + o))

# ------------------------------------------------------------------ gaits
def step(k, u, offset, duty, stride, lift, flex):
    """One paw through a cycle: planted it slides back, lifted it swings forward."""
    q = (u - offset) % 1
    if k[0] != 'f' and stride > 1.6:  # long gaits: the hips crease, so hind steps are shorter at the same ground speed
        stride, lift, duty = stride * .72, lift * .72, duty * .72
    if q < duty:
        s = q / duty
        return paws(k, z=stride * (.5 - s), f=0, t=0)
    s = (q - duty) / (1 - duty)
    front = k[0] == 'f'
    arc = np.sin(np.pi * s)
    fl = flex * (np.sin(np.pi * min(1, s * 1.25)) ** 1) * (1 if front else .7)
    return paws(k, z=stride * (-.5 + (s * s * (3 - 2 * s))), y=lift * arc ** .8 * (1 - .25 * s), f=fl, t=fl * .8)

def gait(offsets, duty, stride, lift, flex, extra, limp=None):
    def gen(u):
        p = {}
        for k in PAWS:
            o = offsets[k]
            d, st, lf = duty, stride, lift
            if limp and k in limp: d, st, lf = limp[k]
            p.update(step(k, u, o, d, st, lf, flex))
        for key, val in extra(u).items(): p[key] = p.get(key, 0) + val
        return p
    return gen

WALK = dict(rl=0, fl=.22, rr=.5, fr=.72)
TROT = dict(fl=0, rr=.02, fr=.5, rl=.52)
RUN = dict(rl=0, rr=.14, fl=.46, fr=.60)     # rotary gallop
SPRINT = dict(rr=0, rl=.09, fr=.48, fl=.57)  # double suspension

# ------------------------------------------------------------------ movement
clip('idle', 3.6, loop=True, gen=lambda u: dict(
    breath=1.6*sin(u, 2), by=.025*sin(u, 2, -.1), np_=1.5*sin(u, 2, .15), hp=2*sin(u, 1), hy=4*sin(u, 1, .3),
    jaw=1.5*max(0, sin(u, 2)), tp=4*sin(u, 1), ty=9*sin(u, 1, .2), ears=4*max(0, sin(u, 3))**8*4, swr=.8*sin(u, 2)))

clip('walk', 1.5, loop=True, gen=gait(WALK, .68, 1.15, .42, 38, lambda u: dict(
    by=-.04 + .04*sin(u, 2), yaw=1.5*sin(u, 1), sy=4*sin(u, 1, .25), sr=2.5*sin(u, 1), np_=-4 + 3*sin(u, 2, .2), hp=2*sin(u, 2),
    ty=14*sin(u, 1, .4), tp=2*sin(u, 2))))

clip('trot', .9333, loop=True, gen=gait(TROT, .47, 1.45, .6, 55, lambda u: dict(
    by=-.08 + .11*np.abs(sin(u, 1, .1)), pitch=1.2*sin(u, 2), np_=-9 + 3*sin(u, 2, .25), hp=4, ears=12,
    ty=8*sin(u, 1), tp=14 + 5*sin(u, 2), sp=2*sin(u, 2, .3))))

clip('run', .7333, loop=True, gen=gait(RUN, .34, 1.85, .85, 70, lambda u: dict(
    by=-.18 + .22*sin(u, 1, -.55), pitch=7*sin(u, 1, -.3), sp=10*sin(u, 1, .2), np_=-14 - 5*sin(u, 1, -.3), hp=10 - 3*sin(u, 1),
    ears=28, jaw=4 + 3*sin(u, 1), tp=26 + 14*sin(u, 1, .3), swr=3*sin(u, 1, .2))))

clip('sprint', .5667, loop=True, gen=gait(SPRINT, .24, 2.35, 1.15, 90, lambda u: dict(
    by=-.38 + .34*sin(u, 2, .05)*.7 + .12*sin(u, 1), pitch=10*sin(u, 1, -.15), sp=22*sin(u, 1, .3), np_=-24 - 8*sin(u, 1, -.2), hp=19,
    bz=.12*sin(u, 1, .2), ears=42, jaw=8, tp=42 + 18*sin(u, 1, .4), tc=8*sin(u, 1), swp=4*sin(u, 1), swr=-6)))

def turn_gen(u):
    s = u*u*(3-2*u); p = dict(turn=180*s, by=-.22*np.sin(np.pi*u), sy=34*np.sin(np.pi*u), ny=24*np.sin(np.pi*min(1, u*1.4)),
        hy=14*np.sin(np.pi*min(1, u*1.6)), roll=-7*np.sin(np.pi*u), ty=-40*np.sin(np.pi*u), tp=15*np.sin(np.pi*u))
    for i, k in enumerate(['fl', 'fr', 'rr', 'rl']):
        w = np.clip((u - i*.17)/.45, 0, 1)
        p.update(paws(k, y=.55*np.sin(np.pi*w), f=35*np.sin(np.pi*w), x=.12*np.sign(NEUTRAL[k][0])*np.sin(np.pi*u)))
    return p
clip('turn', 1.0, gen=turn_gen)

CROUCH = dict(by=-.55, np_=-6, hp=6, ears=25, tp=12)
def air(y=.9, f=45, z=0, x=0, keys=PAWS):
    out = {}
    for k in keys: out.update(paws(k, y=y, f=f, t=f*.6, z=z, x=x))
    return out
FRONT, HIND = ('fl', 'fr'), ('rl', 'rr')

clip('backstep', 1.0, keys=[(0, {}), (.18, K(by=-.45, pitch=-5, sp=6, np_=-8, hp=8, ears=20)),
    (.42, K(air(.85, 55, .55, keys=FRONT), air(.5, 30, -.55, keys=HIND), by=.45, bz=-.25, pitch=11, np_=-10, tp=30, ears=30), 'out'),
    (.66, K(paws('fl', z=.35), paws('fr', z=.3), paws('rl', z=-.35), paws('rr', z=-.3), by=-.6, pitch=-6, np_=-12, hp=12, tp=-8), 'in'),
    (1.0, {})])

clip('sidestep', .9333, keys=[(0, {}), (.16, K(by=-.45, roll=9, bx=.18, sy=-6)),
    (.40, K(air(.75, 40, 0, -.75), by=.3, bx=-.5, roll=-14, sy=16, ny=-12, hy=-8, ty=35, ears=18), 'out'),
    (.62, K(paws('fl', x=-.3), paws('fr', x=-.5), paws('rl', x=-.3), paws('rr', x=-.45), by=-.5, bx=-.3, roll=8, sy=-8, ty=-25), 'in'),
    (.9333, {})])

clip('hurt', .6667, keys=[(0, {}), (.10, K(paws('fl', y=.45, f=55, z=-.25), bz=-.4, by=-.2, roll=-9, yaw=-8, sy=-14, np_=10, ny=-24, hp=16, hr=18, jaw=20, ears=45, tp=-20), 'out'),
    (.30, K(bz=-.25, by=-.35, roll=-4, ny=-8, hp=-10, jaw=8, ears=30)), (.6667, {})])

clip('stagger', 1.8, keys=[(0, {}),
    (.20, K(paws('fl', y=.9, f=70, x=.25), paws('fr', y=.2, f=20, z=-.2), pitch=10, bz=-.5, roll=-8, sy=-12, np_=16, hp=18, jaw=24, ears=45), 'out'),
    (.52, K(paws('fl', x=.5, z=-.3), paws('rr', x=-.45), by=-.55, bx=.35, roll=12, yaw=9, sy=14, np_=-18, ny=20, hp=-8, hr=-20, tp=-20)),
    (.88, K(paws('fl', x=.5, z=-.3), paws('fr', x=-.4, z=.35), paws('rr', x=-.45), by=-.85, bx=-.2, pitch=-8, roll=-8, np_=-26, hp=-12, hr=16, jaw=14, ears=40, ty=20)),
    (1.25, K(paws('fr', x=-.35, z=.25), by=-.6, roll=3, np_=-18, ny=-10, hp=4, hy=12)),
    (1.45, K(by=-.35, np_=-8, hy=-16, hr=-8)), (1.8, {})])

# ------------------------------------------------------------------ sword
# The blade leaves the right side of the jaws. Positive yaw brings it forward,
# head roll -90 lifts it overhead; the body does the swinging, the jaws only adjust.
def atk(name, dur, keys, windup, start, impacts, end, recovery, nxt='idle', phase=1, extra=(), base=None):
    ev = [('windup', windup, 'jaw'), ('slash_start', start, 'sword_tip'), ('slash_end', end, 'sword_tip'), ('recovery', recovery, 'chest')]
    if len(impacts) == 1: ev.append(('impact', impacts[0], 'sword_blade'))
    else: ev += [(f'impact_{i+1}', t, 'sword_blade') for i, t in enumerate(impacts)]
    clip(name, dur, keys=keys, events=ev + list(extra), nxt=nxt, phase=phase, base=base)

W_R = dict(yaw=-24, sy=-30, ny=-26, hy=-18, by=-.45, bz=-.25, hp=4, sr=-6, roll=-5, ears=30, ty=30, jaw=3, swy=-12,
           **paws('fl', z=.3, x=.2), **paws('fr', z=-.35, x=-.15))
S_R = dict(yaw=26, sy=36, ny=34, hy=24, by=-.4, bz=.45, hp=-4, sr=8, roll=7, ears=45, ty=-38, jaw=6, swy=38,
           **paws('fl', z=-.15, x=.3), **paws('fr', z=.55, x=-.2))

atk('sword_slash_horizontal', 1.6, [(0, {}), (.55, W_R), (.68, K(W_R, by=-.55, ny=-30)), (.90, S_R, 'in'),
    (1.10, K(S_R, yaw=31, sy=40, ny=38, by=-.48), 'out'), (1.6, {})], 0, .70, [.82], .95, 1.12)

# reverse: the head rolls the blade across to the front-left first, then sweeps back out
W_V = dict(yaw=28, sy=34, ny=30, hy=30, hr=16, swy=48, by=-.35, bz=-.15, sr=8, ears=30, ty=-30,
           **paws('fr', z=.45, x=-.3), **paws('fl', z=-.25))
S_V = dict(yaw=-30, sy=-34, ny=-30, hy=-22, hr=-12, swy=-38, by=-.6, bz=.3, sr=-8, ears=45, ty=36, jaw=8,
           **paws('fl', z=.45, x=.35), **paws('fr', z=-.4, x=-.1))
atk('sword_slash_reverse', 1.7, [(0, {}), (.55, W_V), (.72, K(W_V, by=-.5, hy=34)), (.96, S_V, 'in'),
    (1.18, K(S_V, yaw=-35, ny=-34, by=-.66), 'out'), (1.7, {})], 0, .73, [.86], 1.02, 1.2)

# vertical: rear up with the blade overhead, then drive it into the ground on the right
UP = dict(pitch=26, by=.35, bz=-.35, np_=14, hp=6, hr=-72, swy=14, swr=-8, ears=30, jaw=4, tp=-25,
          **paws('fl', y=1.15, z=.15, f=60), **paws('fr', y=1.3, z=.25, f=65), **paws('rl', z=.3), **paws('rr', z=.2))
DOWN = dict(pitch=-13, by=-.6, bz=.55, sp=-6, np_=-20, hp=-10, hr=30, yaw=12, ny=10, swy=40, ears=48, tp=30,
            **paws('fl', z=.55, x=.3), **paws('fr', z=.65, x=-.35))
atk('sword_slash_vertical', 2.1, [(0, {}), (.30, K(by=-.6, hp=-8, ears=20)), (.85, UP, 'out'), (1.02, K(UP, pitch=29, hr=-80)),
    (1.24, DOWN, 'in'), (1.55, K(DOWN, by=-.7, hp=-13)), (2.1, {})], 0, 1.04, [1.22], 1.30, 1.56)

atk('sword_double_combo', 2.4, [(0, {}), (.46, W_R), (.72, S_R, 'in'), (.88, K(S_R, yaw=30, by=-.55)),
    (1.14, K(W_V, hr=26, swy=50)), (1.40, K(S_V, by=-.65, bz=.65), 'in'), (1.65, K(S_V, yaw=-36), 'out'), (2.4, {})],
    0, .50, [.66, 1.33], 1.45, 1.66)

atk('sword_triple_combo', 3.4, [(0, {}), (.48, W_R), (.74, S_R, 'in'), (1.02, W_V), (1.30, S_V, 'in'),
    (1.55, K(by=-.75, pitch=-6, ears=35)), (1.95, K(UP, by=.75, pitch=30), 'out'), (2.12, K(UP, by=.85, pitch=31, hr=-82)),
    (2.34, K(DOWN, bz=.8, by=-.75), 'in'), (2.75, K(DOWN, by=-.82, hp=-14, jaw=8)), (3.4, {})],
    0, .52, [.68, 1.22, 2.32], 2.40, 2.76)

def spin_keys(t0, t1, turns, pose, start_turn=0):
    return [(t0, K(pose, turn=start_turn)), (t1, K(pose, turn=start_turn + 360*turns), 'io')]
SPIN = dict(by=-.7, yaw=6, sy=-12, ny=-10, hy=-8, hp=-4, swy=8, sr=-6, roll=-6, ears=45, ty=44, tp=30, jaw=6,
            **paws('fl', x=.3, z=.2), **paws('fr', x=-.35, z=.2), **paws('rl', x=.25, z=-.2), **paws('rr', x=-.3, z=-.2))
atk('sword_spin_360', 2.3, [(0, {}), (.55, K(W_R, by=-.7, turn=-35)), (.72, K(SPIN, turn=-20)), (1.42, K(SPIN, turn=360), 'io'),
    (1.70, K(SPIN, turn=378, by=-.8, sy=20, ny=16), 'out'), (2.3, {'turn': 360})], 0, .74, [1.0, 1.26], 1.45, 1.72)

LOW = dict(by=-.8, pitch=-7, np_=-24, hp=10, hr=12, swy=-18, ears=48, tp=20, **paws('fl', z=.25), **paws('fr', z=.25))
clip_dash = [(0, {}), (.55, K(LOW, bz=-.55)), (.72, K(LOW, bz=-.7, by=-.9)),
    (.90, K(air(.5, 35, .9, keys=FRONT), air(.4, 40, -.9, keys=HIND), by=-.45, bz=.5, pitch=2, np_=-14, hp=12, sp=-10, swy=-6, ears=55, tp=48), 'in'),
    (1.14, K(paws('fl', z=.6), paws('fr', z=.75), paws('rl', z=.2), paws('rr', z=.15), by=-.6, bz=.55, yaw=16, sy=26, ny=26, hy=18, swy=42, ears=50, jaw=8, tp=35), 'out'),
    (1.45, K(paws('fl', z=.6), paws('fr', z=.75), by=-.75, bz=.35, pitch=5, yaw=20, sy=28, ny=28, hy=20, swy=40)), (2.0, {})]
atk('sword_dash_slash', 2.0, clip_dash, 0, .74, [1.0], 1.18, 1.46, extra=[('launch', .76, 'ground'), ('landing', 1.12, 'front_right_paw')])

TUCK = K(air(.95, 65, -.2, keys=FRONT), air(1.0, 45, .25, keys=HIND))
LAND = dict(by=-.85, pitch=-9, sp=-8, np_=-18, hp=2, hr=26, yaw=10, ny=12, swy=40, ears=45, tp=40,
            **paws('fl', z=.55, x=.3), **paws('fr', z=.6, x=-.35), **paws('rl', z=.1), **paws('rr', z=.05))
atk('sword_leap_slash', 2.6, [(0, {}), (.45, K(CROUCH, by=-.85, hr=-30, pitch=6)), (.62, K(CROUCH, by=-.95, hr=-45, pitch=9)),
    (.90, K(air(.8, 30, .2, keys=FRONT), paws('rl', z=-.7, y=.5, f=-20), paws('rr', z=-.75, y=.4, f=-20), by=1.2, pitch=24, np_=8, hr=-70, tp=10), 'out'),
    (1.20, K(TUCK, rly=2.2, rry=2.2, fly=2.6, fry=2.7, by=2.15, pitch=6, np_=4, hr=-80, sp=8, tp=-10, ears=40)),
    (1.48, K(air(.45, 30, .55, keys=FRONT), air(1.0, 40, -.3, keys=HIND), by=.45, pitch=-20, np_=-14, hr=5, swy=34, tp=50), 'in'),
    (1.58, LAND, 'out'), (2.0, K(LAND, by=-.9, hp=-4)), (2.6, {})],
    0, 1.30, [1.57], 1.66, 2.02, extra=[('launch', .70, 'ground'), ('landing', 1.57, 'front_right_paw')])

atk('sword_uppercut', 1.8, [(0, {}), (.52, K(LOW, hr=34, hp=-14, swy=30, yaw=10, ny=14, by=-.9)), (.68, K(LOW, hr=38, hp=-16, swy=34, yaw=12, ny=16, by=-.95)),
    (.92, K(paws('fl', y=.95, f=60, z=.35), paws('fr', y=.7, f=45, z=.4), pitch=25, by=.4, bz=.35, np_=22, hp=16, hr=-62, swy=34, yaw=-6, ny=-8, jaw=5, ears=40, tp=-18), 'in'),
    (1.14, K(paws('fl', y=1.2, f=65, z=.2), paws('fr', y=1.1, f=60, z=.2), pitch=31, by=.65, bz=.25, np_=24, hp=18, hr=-84, swy=24, yaw=-12, tp=-22), 'out'),
    (1.45, K(by=-.55, pitch=-4, hr=-25)), (1.8, {})], 0, .70, [.86], 1.10, 1.45)

SLAM = dict(pitch=-17, by=-.95, bz=.45, sp=-12, np_=-28, hp=-14, hr=34, yaw=8, ny=8, swy=46, ears=50, jaw=10, tp=45,
            **paws('fl', z=.6, x=.4), **paws('fr', z=.6, x=-.45))
atk('sword_ground_slam', 2.8, [(0, {}), (.35, K(by=-.7, hp=-6)),
    (.95, K(UP, pitch=44, by=.85, bz=-.55, np_=18, hr=-84, **paws('fl', y=1.9, z=-.1, f=70), **paws('fr', y=2.1, z=.0, f=75)), 'out'),
    (1.30, K(UP, pitch=48, by=1.0, bz=-.6, np_=20, hr=-90, jaw=8, **paws('fl', y=2.1, f=78), **paws('fr', y=2.3, f=82))),
    (1.50, SLAM, 'in'), (1.62, K(SLAM, by=-.82, pitch=-13)), (1.80, K(SLAM, by=-.98)), (2.2, K(SLAM, by=-.9, jaw=6)), (2.8, {})],
    0, 1.32, [1.50], 1.56, 2.2, extra=[('ground_impact', 1.50, 'sword_tip')])

# drag charge: the point scrapes behind while running, then rips upward
def drag_keys():
    base = dict(by=-.6, pitch=-5, np_=-22, hp=4, hr=20, swy=-22, ears=45, tp=30)
    keys = [(0, {}), (.45, K(base, by=-.85, hr=26, bz=-.3))]
    g = gait(RUN, .36, 1.6, .7, 60, lambda u: {})
    for i in range(1, 19):
        t = .45 + i*.085; u = (i*.085/.68) % 1
        p = K(base, g(u), by=-.6 + .16*sin(u, 1, -.55), sp=7*sin(u, 1, .2), pitch=-4 + 4*sin(u, 1, -.3), hr=24 + 2*sin(u, 2))
        keys.append((round(t, 4), p, 'lin'))
    keys += [(2.20, K(base, by=-.85, hr=30, yaw=-12, ny=-16, swy=-30, **paws('fl', z=.5), **paws('fr', z=.3))),
        (2.45, K(paws('fl', y=.6, f=45, z=.5), paws('fr', y=.3, f=20, z=.5), pitch=17, by=.15, bz=.55, yaw=22, sy=26, ny=22, hp=18, hr=-52, swy=44, np_=12, jaw=8, ears=40), 'in'),
        (2.75, K(paws('fl', z=.3), paws('fr', z=.4), pitch=8, by=-.3, bz=.4, yaw=26, sy=28, ny=26, hr=-62, swy=30, np_=10), 'out'), (3.3, {})]
    return keys
atk('sword_drag_charge', 3.3, drag_keys(), 0, 2.22, [2.40], 2.55, 2.76,
    extra=[('launch', .50, 'ground'), ('drag_start', .60, 'sword_tip'), ('drag_end', 2.18, 'sword_tip')])

# ------------------------------------------------------------------ physical
def phys(name, dur, keys, events, phase=1, nxt='idle'): clip(name, dur, keys=keys, events=events, phase=phase, nxt=nxt)

PW = dict(by=-.3, bx=-.3, roll=9, yaw=12, sy=8, hy=-10, hp=4, ears=35, **paws('fl', x=.75, y=1.55, z=.2, f=75, t=30), **paws('fr', x=-.2))
PS = dict(by=-.7, bx=.1, bz=.35, roll=-9, yaw=-22, sy=-20, ny=-6, pitch=-6, ears=45, **paws('fl', x=-1.05, y=.25, z=.95, f=-12, t=-20), **paws('fr', x=-.2))
phys('paw_swipe', 1.3, [(0, {}), (.45, PW, 'out'), (.56, K(PW, fly=1.7)), (.72, PS, 'in'), (.90, K(PS, flx=-1.2, yaw=-25), 'out'), (1.3, {})],
    [('windup', 0, 'front_left_paw'), ('slash_start', .57, 'front_left_paw'), ('impact', .68, 'front_left_paw'), ('slash_end', .76, 'front_left_paw'), ('recovery', .9, 'chest')])

mir = lambda p: {('fr' + k[2:] if k.startswith('fl') and len(k) == 3 else 'fl' + k[2:] if k.startswith('fr') and len(k) == 3 else k): (-val if k in ('bx', 'roll', 'yaw', 'sy', 'ny', 'hy', 'flx', 'frx') else val) for k, val in p.items()}
phys('double_paw_swipe', 2.0, [(0, {}), (.42, PW, 'out'), (.64, PS, 'in'), (.86, K(mir(PW), bz=.3, by=-.4)), (.96, K(mir(PW), fry=1.8, bz=.35)),
    (1.14, K(mir(PS), bz=.8), 'in'), (1.38, K(mir(PS), bz=.85, by=-.8), 'out'), (2.0, {})],
    [('windup', 0, 'front_left_paw'), ('slash_start', .48, 'front_left_paw'), ('impact_1', .60, 'front_left_paw'), ('impact_2', 1.10, 'front_right_paw'), ('slash_end', 1.18, 'front_right_paw'), ('recovery', 1.4, 'chest')])

phys('body_charge', 2.2, [(0, {}), (.35, K(by=-.55, bz=-.45, yaw=14, np_=-10, ears=30, **paws('fr', y=.5, z=-.3, f=50))),
    (.62, K(by=-.8, bz=-.65, yaw=22, sy=-8, np_=-22, hy=-14, ears=45, tp=20)),
    (.82, K(air(.45, 35, .7, keys=FRONT), air(.3, 25, -.7, keys=HIND), by=-.2, bz=.5, yaw=30, sy=-12, np_=-20, hy=-22, roll=-8, ears=55, tp=40), 'in'),
    (1.02, K(paws('fl', z=.55, x=.2), paws('fr', z=.7), by=-.35, bz=.95, yaw=38, sy=-16, roll=-18, np_=-14, hy=-26, ears=55, tp=25), 'out'),
    (1.30, K(by=-.55, bz=.45, yaw=14, roll=8, sy=8, np_=4, hy=8, hr=-12, jaw=10)), (1.62, K(by=-.35, yaw=-4, hy=-12, hr=8)), (2.2, {})],
    [('windup', 0, 'chest'), ('launch', .66, 'ground'), ('impact', .98, 'chest'), ('recovery', 1.3, 'chest')])

TW = dict(by=-.55, turn=-40, sy=14, ny=20, hy=18, ty=-60, tp=10, ears=30, **paws('rl', x=.2), **paws('rr', x=-.25))
phys('tail_sweep', 1.9, [(0, {}), (.55, TW), (.70, K(TW, turn=-52, by=-.65)),
    (1.08, K(turn=205, by=-.6, sy=-18, ny=-18, hy=-14, ty=75, tp=-16, tc=-10, pitch=-7, ears=45, **paws('rl', x=.3), **paws('rr', x=-.35)), 'io'),
    (1.30, K(turn=232, by=-.55, ty=20, tp=-6, pitch=-4), 'out'), (1.9, {'turn': 360})],
    [('windup', 0, 'tail_tip'), ('slash_start', .72, 'tail_tip'), ('impact', .92, 'tail_tip'), ('slash_end', 1.1, 'tail_tip'), ('recovery', 1.32, 'chest')])

PO = dict(by=-.95, bz=-.5, pitch=-4, np_=-20, hp=16, ears=50, tp=30, jaw=6, **paws('fl', z=.35), **paws('fr', z=.3))
FLY = K(paws('fl', y=2.6, z=.9, f=-25), paws('fr', y=2.7, z=1.0, f=-25), paws('rl', y=1.5, z=-.9, f=45), paws('rr', y=1.4, z=-.8, f=45),
        by=1.95, bz=.3, pitch=10, np_=-8, hp=4, sp=10, ears=55, tp=25, jaw=22)
phys('predator_leap', 1.5, [(0, {}), (.55, PO), (.72, K(PO, by=-1.05, bz=-.6, ty=12)),
    (.92, K(paws('fl', y=1.2, z=.6, f=20), paws('fr', y=1.3, z=.7, f=20), paws('rl', z=-.8), paws('rr', z=-.75), by=.8, pitch=28, bz=.2, np_=-6, sp=12, tp=15, jaw=18, ears=55), 'out'),
    (1.5, FLY, 'out')],
    [('windup', 0, 'chest'), ('launch', .84, 'ground'), ('recovery', 1.4, 'chest')], nxt='predator_landing')

TOUCH = dict(by=-.95, pitch=-11, sp=-12, np_=-6, hp=-2, ears=40, tp=55, jaw=14, **paws('fl', z=.7, x=.3), **paws('fr', z=.75, x=-.35), **paws('rl', y=.3, z=.1, f=20), **paws('rr', y=.35, z=.15, f=20))
phys('predator_landing', 1.4, [(0, FLY), (.22, K(paws('fl', y=.7, z=1.0, f=-10), paws('fr', y=.75, z=1.05, f=-10), paws('rl', y=1.1, z=-.5, f=40), paws('rr', y=1.0, z=-.45, f=40), by=.75, pitch=-20, np_=4, tp=45, jaw=26, ears=50), 'in'),
    (.34, TOUCH, 'out'), (.52, K(TOUCH, rly=0, rry=0, rlf=0, rrf=0, rlt=0, rrt=0, by=-1.1, pitch=-3, np_=-20, hp=8, tp=10)),
    (.85, K(by=-.55, np_=-10, hp=4, jaw=6)), (1.4, {})],
    [('windup', 0, 'front_left_paw'), ('impact', .34, 'front_left_paw'), ('landing', .34, 'ground'), ('recovery', .85, 'chest')])

# ------------------------------------------------------------------ special
BITE = dict(yaw=-10, ny=-30, hy=-24, sy=-14, np_=-8, hp=-4, hr=8, jaw=28)
_at = solve({**DEFAULT, **BITE, 'by': -.3})[1]['weapon']
PLANT = dict(free=1, fx=float(_at[0]), fy=float(_at[1]), fz=float(_at[2]), fpitch=-36, fyaw=145, froll=0)   # point stuck in the ground
def howl_mod(t0, t1):
    def m(t, dur, p):
        if t0 < t < t1:
            w = min(1, (t - t0)/.25, (t1 - t)/.25)
            p['jaw'] += 2.2*w*np.sin(t*47); p['hy'] += 1.6*w*np.sin(t*23); p['breath'] += 1.5*w*np.sin(t*17)
    return m
HOWL = dict(swy=26, pitch=16, by=-.42, bz=-.25, sp=8, np_=38, hp=40, jaw=34, ears=50, tp=-14,
            **paws('fl', z=.25), **paws('fr', z=.25), **paws('rl', z=.35), **paws('rr', z=.3))

clip('intro', 6.4, keys=[(0, K(PLANT, by=-1.35, np_=-34, hp=-14, ears=-6, tp=-25, pitch=2)),
    (1.2, K(PLANT, by=-1.35, np_=-34, hp=-14, breath=2.5)),
    (1.9, K(PLANT, by=-.35, np_=14, hp=4, hy=16, ears=18)),
    (2.5, K(PLANT, ny=-14, hy=-16, hp=2)),
    (3.15, K(PLANT, BITE, by=-.3)),
    (3.45, K(PLANT, BITE, by=-.3, jaw=2)),
    (4.1, K(free=0, by=-.1, np_=14, hp=8, hr=-64, ny=-6, pitch=8, jaw=2), 'io'),
    (4.55, K(yaw=14, sy=18, ny=16, hy=14, swy=34, by=-.55, hr=12, **paws('fr', z=.5, x=-.3)), 'in'),
    (5.0, K(by=-.45, np_=-10, hp=6, ears=30, **paws('fr', z=.4, x=-.25))),
    (6.4, {})],
    events=[('sword_grab', 3.45, 'sword_handle'), ('sword_draw', 4.0, 'sword_tip'), ('windup', 4.1, 'jaw'), ('slash_start', 4.2, 'sword_tip'),
            ('slash_end', 4.55, 'sword_tip'), ('intro_complete', 6.4, 'chest')], base={})

clip('howl', 3.4, keys=[(0, {}), (.45, K(by=-.55, np_=-22, hp=-8, ears=25, breath=3)), (1.0, HOWL, 'out'), (2.5, K(HOWL, np_=42, hp=44, pitch=18)),
    (2.85, K(by=-.3, np_=-8, hp=-4, jaw=6)), (3.4, {})], mod=howl_mod(1.0, 2.5),
    events=[('windup', 0, 'chest'), ('howl_start', 1.0, 'head'), ('howl_end', 2.5, 'head'), ('recovery', 2.85, 'chest')])

ANG = dict(by=-.72, pitch=-7, np_=-22, hp=10, jaw=24, ears=55, tp=38,
           **paws('fl', x=.35, z=.3), **paws('fr', x=-.4, z=.25), **paws('rl', x=.2), **paws('rr', x=-.25))
def shake(t, dur, p):
    if .5 < t < 1.5:
        w = np.sin(np.pi*(t-.5)); p['hy'] += 11*w*np.sin(t*38); p['sr'] += 7*w*np.sin(t*31); p['roll'] += 3*w*np.sin(t*27)
clip('enrage', 2.8, keys=[(0, {}), (.45, ANG, 'out'), (1.5, K(ANG, jaw=30)),
    (1.78, K(paws('fl', y=1.3, f=65, x=.2), paws('fr', y=1.5, f=70, x=-.25), pitch=27, by=.35, np_=20, hp=14, jaw=36, hr=-30, ears=50), 'out'),
    (2.02, K(ANG, by=-.95, hp=-6, hr=0), 'in'), (2.35, K(ANG, by=-.6)), (2.8, {})], mod=shake,
    events=[('windup', 0, 'chest'), ('roar_start', .5, 'jaw'), ('roar_end', 1.5, 'jaw'), ('impact', 2.02, 'ground'), ('recovery', 2.35, 'chest')])

P2 = dict(by=-.48, pitch=-4, np_=-13, hp=9, hr=-16, swy=12, jaw=9, ears=32, tp=22,
          **paws('fl', x=.3, z=.25), **paws('fr', x=-.35, z=-.05), **paws('rl', x=.18, z=-.2), **paws('rr', x=-.22, z=.1))
clip('phase2_transition', 6.0, keys=[(0, {}),
    (.35, K(paws('fl', y=.6, f=50), roll=-9, by=-.3, sy=-16, ny=-24, hy=-16, hp=12, jaw=22, ears=50), 'out'),
    (1.0, K(by=-1.15, pitch=-6, np_=-32, hp=-14, ears=45, tp=-25, ny=8)),
    (1.9, K(by=-1.25, pitch=-7, np_=-34, hp=-16, ears=48, tp=-30, breath=4, jaw=12)),
    (2.45, K(by=-.55, np_=-10, hp=2, ears=30)),
    (3.0, HOWL, 'out'), (4.2, K(HOWL, np_=42, hp=44)),
    (4.55, K(UP, hr=-60), 'io'), (4.82, K(DOWN, jaw=30), 'in'), (5.3, K(DOWN, by=-.75, jaw=18)), (6.0, P2)],
    mod=howl_mod(3.0, 4.2), nxt='phase2_idle', phase=2,
    events=[('windup', 0, 'chest'), ('roar_start', 3.0, 'head'), ('roar_end', 4.2, 'head'), ('impact', 4.82, 'sword_tip'), ('phase2_start', 5.3, 'chest'), ('recovery', 5.3, 'chest')])

clip('phase2_idle', 1.6, loop=True, phase=2, base=P2, gen=lambda u: dict(
    by=P2['by'] + .075*sin(u, 2), bx=.09*sin(u, 1), breath=3.2*sin(u, 2, .1), jaw=9 + 5*max(0, sin(u, 2)), hy=7*sin(u, 1, .2),
    np_=P2['np_'] + 3*sin(u, 2, .3), ty=26*sin(u, 1, .1), tp=22 + 9*sin(u, 2), roll=2*sin(u, 1), swr=2.5*sin(u, 2)))

clip('phase2_run', .6, loop=True, phase=2, gen=gait(dict(rl=0, rr=.04, fr=.45, fl=.55), .27, 2.1, 1.05, 88, lambda u: dict(
    by=-.5 + .46*sin(u, 1, -.6), pitch=15*sin(u, 1, -.32), sp=17*sin(u, 1, .22), np_=-20 - 12*sin(u, 1, -.32), hp=14, hr=-24 + 6*sin(u, 1),
    swy=16, jaw=16 + 7*sin(u, 1), ears=52, tp=30 + 24*sin(u, 1, .35), ty=12*sin(u, 1))), nxt=None)

# berserk combo: four rabid cuts with almost no wind-down between them
B_R = K(S_R, by=-.6, jaw=20, sr=14, hr=10)
B_V = K(S_V, jaw=20, sr=-14)
clip('berserk_combo', 3.6, base=None, keys=[(0, P2), (.40, K(W_R, by=-.75, jaw=18, turn=0)), (.58, K(B_R, bz=.55), 'in'),
    (.78, K(W_V, by=-.55, jaw=14, bz=.3)), (.98, K(B_V, bz=.7), 'in'),
    (1.20, K(UP, by=.9, pitch=36, jaw=24, hr=-86)), (1.42, K(SLAM, bz=.75), 'in'),
    (1.72, K(SPIN, turn=-40, jaw=18, bz=.2)), (2.34, K(SPIN, turn=360, jaw=24), 'io'), (2.60, K(SPIN, turn=380, by=-.85, sy=22), 'out'),
    (3.0, K(P2, turn=360, by=-.85, np_=-24, jaw=22, breath=4)), (3.6, K(P2, turn=360))], phase=2, nxt='phase2_idle',
    events=[('windup', 0, 'jaw'), ('slash_start', .42, 'sword_tip'), ('impact_1', .52, 'sword_blade'), ('impact_2', .91, 'sword_blade'),
            ('impact_3', 1.42, 'sword_blade'), ('ground_impact', 1.42, 'sword_tip'), ('impact_4', 2.02, 'sword_blade'), ('slash_end', 2.36, 'sword_tip'), ('recovery', 2.65, 'chest')])

# berserk spin: two airborne revolutions, the blade whipping high then low
def bspin(u):
    pass
AIRS = K(TUCK, fly=1.5, fry=1.6, rly=1.4, rry=1.4, loose=0, by=.95, jaw=22, ears=55, tp=30, ty=55)
clip('berserk_spin', 3.2, keys=[(0, P2), (.50, K(SPIN, turn=-70, by=-1.0, jaw=20, hr=-8)), (.66, K(SPIN, turn=-55, by=-1.05)),
    (1.05, K(AIRS, turn=240, hr=-38, pitch=10), 'in'), (1.45, K(SPIN, turn=520, by=-.6, hr=22, roll=-12), 'lin'),
    (1.85, K(AIRS, turn=790, hr=-30, pitch=-8, by=.75), 'lin'), (2.20, K(SPIN, turn=1060, by=-.85, hr=26), 'out'),
    (2.55, K(SPIN, turn=1100, by=-.95, sy=24, ny=20, jaw=14), 'out'), (3.2, K(P2, turn=1080))], phase=2, nxt='phase2_idle',
    events=[('windup', 0, 'jaw'), ('launch', .72, 'ground'), ('slash_start', .72, 'sword_tip'), ('impact_1', .95, 'sword_blade'), ('impact_2', 1.34, 'sword_blade'),
            ('impact_3', 1.84, 'sword_blade'), ('impact_4', 2.14, 'sword_blade'), ('landing', 2.16, 'ground'), ('slash_end', 2.24, 'sword_tip'), ('recovery', 2.6, 'chest')])

EXH = dict(by=-.85, pitch=-5, np_=-32, hp=-4, hr=34, swy=16, jaw=22, ears=-4, tp=-32,
           **paws('fl', x=.4, z=.2), **paws('fr', x=-.45, z=.2), **paws('rl', x=.3, z=.1), **paws('rr', x=-.3, z=.15))
clip('exhausted', 2.6, loop=True, phase=2, base=EXH, gen=lambda u: dict(
    breath=5.5*sin(u, 3), by=EXH['by'] + .07*sin(u, 3, -.1), np_=EXH['np_'] + 4*sin(u, 3, .2), jaw=22 + 9*sin(u, 3, .15),
    hy=5*sin(u, 1), sr=3*sin(u, 1, .2), tp=EXH['tp'] + 3*sin(u, 3)))

# wounded: the left foreleg barely takes weight
WND = dict(by=-.55, roll=-7, pitch=-3, sy=7, np_=-22, ny=-7, hp=2, hr=14, swy=6, jaw=12, ears=18, tp=-30,
           **paws('fl', x=-.15, y=.38, z=-.15, f=55, t=40), **paws('fr', x=-.1, z=.1), **paws('rl', x=.2, z=-.1), **paws('rr', x=-.25, z=.15))
clip('wounded_idle', 2.8, loop=True, phase=2, base=WND, gen=lambda u: dict(
    breath=4*sin(u, 2), by=WND['by'] + .06*sin(u, 2), bx=-.12 + .07*sin(u, 1), flY=0, fly=.38 + .16*max(0, sin(u, 2, .2))**3,
    np_=WND['np_'] + 4*sin(u, 1, .2), jaw=12 + 6*sin(u, 2, .2), hy=6*sin(u, 1, .4), roll=WND['roll'] + 1.5*sin(u, 2)))

def limp_extra(u):
    q = (u - .22) % 1
    load = np.sin(np.pi*min(1, q/.3)) if q < .3 else 0  # weight on the hurt leg
    return dict(by=-.5 - .36*load, roll=-4 - 9*load, pitch=-2 - 7*load, np_=-20 - 14*load, hp=2 + 10*load, hr=12, sy=6 + 4*sin(u, 1),
                jaw=10 + 12*load, ears=18 + 25*load, tp=-28, ty=6*sin(u, 1), swr=3*load)
clip('wounded_walk', 2.2, loop=True, phase=2, gen=gait(WALK, .72, .85, .28, 30, limp_extra, limp={'fl': (.3, .5, .72), 'rl': (.78, .6, .12)}))

WW = K(WND, yaw=-18, sy=-20, ny=-22, hy=-14, by=-.75, bz=-.3, jaw=14, hr=4, swy=-10)
WS = K(WND, yaw=18, sy=26, ny=22, hy=16, by=-.7, bz=.3, jaw=26, roll=-12, pitch=-9, swy=32, hr=26, fly=.05, flf=0, flt=0, flz=.1)
clip('wounded_slash', 2.8, keys=[(0, WND), (.85, WW), (1.20, K(WW, by=-.85, breath=4)), (1.48, WS, 'in'),
    (1.72, K(WS, by=-1.15, np_=-34, hr=34, pitch=-12), 'out'), (2.2, K(WS, by=-1.1, np_=-36, jaw=28, breath=5, yaw=14)), (2.8, WND)],
    phase=2, nxt='wounded_idle',
    events=[('windup', 0, 'jaw'), ('slash_start', 1.22, 'sword_tip'), ('impact', 1.40, 'sword_blade'), ('slash_end', 1.55, 'sword_tip'), ('recovery', 1.75, 'chest')])

# ------------------------------------------------------------------ death
SIDE = dict(loose=1, roll=-82, by=-1.55, bx=.2, np_=-16, ny=-14, hp=-6, hr=-4, jaw=14, ears=-8, tp=-10, ty=-20,
            **paws('fr', x=.3, y=.45, z=.5, f=30), **paws('fl', x=-.1, y=.8, z=.2, f=40), **paws('rr', x=.3, y=.4, z=-.35, f=-15), **paws('rl', x=-.1, y=.85, z=.1, f=10))
DROP = dict(free=1, fx=-2.3, fy=.2, fz=3.3, fyaw=97, fpitch=0, froll=90)
def lay(t, dur, p): pass
clip('death', 5.2, keys=[(0, {}), (.45, K(paws('fl', y=.6, f=50, x=.2), pitch=10, by=-.2, np_=20, hp=24, jaw=30, ears=40), 'out'),
    (1.15, K(by=-.9, roll=10, np_=-20, hp=-8, hr=18, jaw=14, **paws('fl', x=.5, z=-.3), **paws('rr', x=-.4))),
    (1.55, K(by=-.55, roll=-6, np_=4, hp=8, jaw=18, **paws('fl', x=.3), **paws('rr', x=-.4))),
    (2.4, K(by=-1.45, pitch=-9, np_=-30, hp=-18, jaw=10, ears=-5, tp=-20, **paws('fl', z=.65, x=.3, f=-20), **paws('fr', z=.6, x=-.2))),
    (2.9, K(by=-1.4, pitch=-6, np_=-18, hp=-8, jaw=26, **paws('fl', z=.65, x=.3), **paws('fr', z=.6, x=-.2))),
    (3.3, K(DROP, by=-1.55, pitch=-6, np_=-30, hp=-16, jaw=16, roll=-10, **paws('fl', z=.65, x=.3), **paws('fr', z=.6, x=-.2)), 'in'),
    (3.75, K(SIDE, DROP, roll=-38, by=-1.65, fly=1.3, fry=.9, rly=1.3, rry=.9), 'lin'), (4.25, K(SIDE, DROP), 'in'), (4.45, K(SIDE, DROP, roll=-78, hr=-12)), (4.8, K(SIDE, DROP)), (5.2, K(SIDE, DROP, jaw=8))],
    phase=2,
    events=[('knee_impact', 2.4, 'ground'), ('weapon_drop', 3.0, 'sword_handle'), ('body_impact', 4.25, 'chest'), ('death_complete', 5.2, 'chest')])
