import sys, io, json, struct, pathlib, numpy as np
from anim import *

body = Body()
for name, c in CLIPS.items():
    c['frames'] = [body.settle(p) for p in c['frames']]
    if c['loop']: c['frames'][-1] = dict(c['frames'][0])
print('settled')

J_ = dict(nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], images=[], textures=[], samplers=[{}], animations=[])
BIN = bytearray()
def view(data, target=None):
    while len(BIN) % 4: BIN.append(0)
    bv = dict(buffer=0, byteOffset=len(BIN), byteLength=len(data))
    if target: bv['target'] = target
    BIN.extend(data); J_['bufferViews'].append(bv); return len(J_['bufferViews']) - 1
def acc(a, type_, ctype=5126, target=None, minmax=False, norm=False):
    a = np.asarray(a, {5126: np.float32, 5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5122: np.int16}[ctype])
    d = dict(bufferView=view(a.tobytes(), target), componentType=ctype, count=len(a), type=type_)
    if norm: d['normalized'] = True
    if minmax: d['min'] = np.atleast_1d(a.min(0)).tolist(); d['max'] = np.atleast_1d(a.max(0)).tolist()
    J_['accessors'].append(d); return len(J_['accessors']) - 1
def texture(data, mime):
    J_['images'].append(dict(bufferView=view(data), mimeType=mime)); J_['textures'].append(dict(source=len(J_['images']) - 1, sampler=0))
    return dict(index=len(J_['textures']) - 1)
def material(name, color=(1, 1, 1), metal=0, rough=.9, emissive=None, tex=None, double=False):
    m = dict(name=name, pbrMetallicRoughness=dict(baseColorFactor=[*color, 1], metallicFactor=metal, roughnessFactor=rough))
    if tex: m['pbrMetallicRoughness']['baseColorTexture'] = tex
    if emissive: m['emissiveFactor'] = list(emissive)
    if double: m['doubleSided'] = True
    J_['materials'].append(m); return len(J_['materials']) - 1
def mesh(name, attrs, mat, idx=None):
    a = {}
    for k, val in attrs.items():
        t = {2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[val.shape[1]]
        a[k] = acc(val, t, 5121 if k == 'JOINTS_0' else 5126, 34962, k == 'POSITION')
    pr = dict(attributes=a, material=mat)
    if idx is not None: pr['indices'] = acc(idx.ravel(), 'SCALAR', 5123 if idx.max() < 65535 else 5125, 34963)
    J_['meshes'].append(dict(name=name, primitives=[pr])); return len(J_['meshes']) - 1
def node(name, parent=None, **kw):
    J_['nodes'].append(dict(name=name, **kw)); i = len(J_['nodes']) - 1
    if parent is not None: J_['nodes'][parent].setdefault('children', []).append(i)
    return i

def quat(M):
    t = np.trace(M)
    if t > 0:
        s = np.sqrt(t + 1) * 2; q = [(M[2, 1] - M[1, 2]) / s, (M[0, 2] - M[2, 0]) / s, (M[1, 0] - M[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(M))); j, k = (i + 1) % 3, (i + 2) % 3
        s = np.sqrt(1 + M[i, i] - M[j, j] - M[k, k]) * 2; q = [0, 0, 0, 0]
        q[i] = s / 4; q[j] = (M[j, i] + M[i, j]) / s; q[k] = (M[k, i] + M[i, k]) / s; q[3] = (M[k, j] - M[j, k]) / s
    q = np.array(q); return q / np.linalg.norm(q)

# bones
bn = {}
for n in NAMES:
    parent, pos = BONES[n]
    bn[n] = node(n, bn.get(parent), translation=(pos - (BONES[parent][1] if parent else 0)).tolist())
Sr = sword_rest()
bn['sword'] = node('sword', bn['weapon'], rotation=quat(Sr).tolist())

# wolf
_, P, N, UV, I, jpg = load_wolf(WOLF)
eyes = eyes_at(P, I)
coat = paint(P, N, UV, I, jpg, eyes)
m_coat = material('SirWoof_Coat', rough=.95, tex=texture(coat, 'image/jpeg'), double=True)
wolf = mesh('SirWoof_Body', dict(POSITION=P.astype(np.float32), NORMAL=N.astype(np.float32), TEXCOORD_0=UV.astype(np.float32), JOINTS_0=body.J, WEIGHTS_0=body.W), m_coat, I)

# armor, crown, eyes
steel = material('SirWoof_Steel', (.21, .25, .36), .55, .52, double=True)
gold = material('SirWoof_Gold', (.83, .58, .16), .55, .35, emissive=(.09, .06, .01), double=True)
gem = material('SirWoof_Gem', (.05, .16, .55), .2, .2, emissive=(.03, .09, .35))
iris = material('SirWoof_Eye', (1.0, .72, .02), 0, .4, emissive=(.85, .56, .0))
pupil = material('SirWoof_Pupil', (.01, .008, .005), 0, .5)
def prop(name, bone_, geo, mat):
    p, n = geo
    node(name, bn[bone_], mesh=mesh(name, dict(POSITION=(p - BONES[bone_][1]).astype(np.float32), NORMAL=n.astype(np.float32)), mat))
for side, tag in ((1, 'l'), (-1, 'r')):
    st, tr = pauldron(P, I, side)
    prop(f'armor_plate_{tag}', 'chest_bone', st, steel); prop(f'armor_trim_{tag}', 'chest_bone', tr, gold)
    iris_g, pup = eye_mesh(eyes[0 if side > 0 else 1], side)
    prop(f'eye_{tag}', 'head_bone', iris_g, iris); prop(f'pupil_{tag}', 'head_bone', pup, pupil)
g, gm, _ = crown(P, I)
prop('crown_band', 'head_bone', g, gold); prop('crown_gem', 'head_bone', gm, gem)

# sword (original textures)
sj, sg, simg, info = load_sword(SWORD)
src = sj['materials'][0]
tx = {}
def stex(ref):
    k = sj['textures'][ref['index']]['source']
    if k not in tx: tx[k] = texture(simg(k), sj['images'][k]['mimeType'])
    return dict(tx[k])
pbr = src['pbrMetallicRoughness']
J_['materials'].append(dict(name='SirWoof_Sword', pbrMetallicRoughness=dict(baseColorTexture=stex(pbr['baseColorTexture']), metallicRoughnessTexture=stex(pbr['metallicRoughnessTexture']), metallicFactor=.6, roughnessFactor=1),
    normalTexture=stex(src['normalTexture']), occlusionTexture=stex(src['occlusionTexture'])))
node('sword_mesh', bn['sword'], mesh=mesh('SirWoof_SwordMesh', {k: sg[k].astype(np.float32) for k in ('POSITION', 'NORMAL', 'TANGENT', 'TEXCOORD_0')}, len(J_['materials']) - 1, sg['idx'].reshape(-1, 3)))

# anchors
def anchor(name, bone_, pos): node(name, bn[bone_], translation=(v(*pos) - BONES[bone_][1]).tolist())
anchor('ground', 'root', (0, 0, 0))
anchor('head', 'head_bone', (0, 2.78, 2.45))
anchor('jaw', 'jaw_bone', (0, 2.10, 2.48))
anchor('chest', 'chest_bone', (0, 2.05, 1.55))
anchor('tail_tip', 'tail_04', TAIL[4])
for k, full in (('fl', 'front_left_paw'), ('fr', 'front_right_paw'), ('rl', 'rear_left_paw'), ('rr', 'rear_right_paw')):
    J3 = LEGS[k][3]; anchor(full, f'{k}_toe', (J3[0], J3[1] - SOLE[k], J3[2] + .12))
for name, x in (('sword_handle', 0.0), ('sword_blade', info['guard'] + (info['tip'] - info['guard']) * .55), ('sword_tip', info['tip'])):
    node(name, bn['sword'], translation=[float(x), 0, 0])

# skin
ibm = []
for n in NAMES:
    M = np.eye(4); M[:3, 3] = -BONES[n][1]; ibm.append(M.T.ravel())
J_['skins'] = [dict(joints=[bn[n] for n in NAMES], inverseBindMatrices=acc(ibm, 'MAT4'), skeleton=bn['root'])]
body_node = node('SirWoof_Body', mesh=wolf, skin=0)

# animations
ROT = NAMES + ['sword']
MOV = ['pelvis', 'fl_upper', 'fr_upper', 'rl_upper', 'rr_upper', 'sword']
meta = {}
for name, c in CLIPS.items():
    rot = {n: [] for n in ROT}; mov = {n: [] for n in MOV}
    for p in c['frames']:
        G, X = solve(p)
        for n in ROT:
            if n == 'root': q = quat(Ry(p['turn']))
            elif n == 'sword': q = quat(G['weapon'].T @ G['sword'])
            else: q = quat(G[BONES[n][0]].T @ G[n])
            if rot[n] and q @ rot[n][-1] < 0: q = -q
            rot[n].append(q)
        for n in MOV:
            par = 'weapon' if n == 'sword' else BONES[n][0]
            mov[n].append(G[par].T @ (X[n] - X[par]))
    times = acc(np.arange(len(c['frames'])) / FPS, 'SCALAR', minmax=True)
    samplers, channels = [], []
    for path, table, t in (('rotation', rot, 'VEC4'), ('translation', mov, 'VEC3')):
        for n, vals in table.items():
            vals = np.array(vals)
            if path == 'rotation':
                out = acc(np.round(vals * 32767), t, 5122, norm=True)
            else:
                out = acc(vals, t)
            samplers.append(dict(input=times, output=out, interpolation='LINEAR'))
            channels.append(dict(sampler=len(samplers) - 1, target=dict(node=bn[n], path=path)))
    J_['animations'].append(dict(name=name, samplers=samplers, channels=channels))
    meta[name] = {k: c[k] for k in ('duration', 'loop', 'next', 'phase', 'events')}

J_['asset'] = dict(version='2.0', generator='sir-woof build.py', extras=dict(
    title='Sir Woof', changes='Aligned, rescaled, coat repainted, rigged and animated; armor, crown and eyes added; sword re-oriented and rescaled.',
    sources=[
        dict(title='Low Poly Wolf animal 3d model free', author='iRahulRajput (https://sketchfab.com/rt699448)', license='CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', source='https://sketchfab.com/3d-models/low-poly-wolf-animal-3d-model-free-b0ca2941be3c4cda8e907c5788b9b14b'),
        dict(title='Sword of Artorias', author='Samize (https://sketchfab.com/samize)', license='CC-BY-NC-SA-4.0 (http://creativecommons.org/licenses/by-nc-sa/4.0/)', source='https://sketchfab.com/3d-models/sword-of-artorias-298e29d014374a87b85b3bcdaa07a5ce')]))
J_['scenes'] = [dict(nodes=[bn['root'], body_node])]; J_['scene'] = 0
while len(BIN) % 4: BIN.append(0)
J_['buffers'] = [dict(byteLength=len(BIN))]
js = json.dumps(J_, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
ROOT = pathlib.Path(__file__).resolve().parents[2]
out = ROOT / 'assets/models/sir_woof.glb'
with open(out, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(BIN)))
    f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
    f.write(struct.pack('<I4s', len(BIN), b'BIN\0')); f.write(BIN)

# content pack: clips and the test scene are regenerated, hand-tuned rig settings are kept
pack_file = ROOT / 'game/packs/rig3d.sir_woof.json'
old = json.loads(pack_file.read_text()) if pack_file.exists() else {}
clips = {}
for name, m in meta.items():
    c = dict(duration=m['duration'], loop=m['loop'], phase=m['phase'])
    if m['next']: c['next'] = m['next']
    c['events'] = [dict(id=i, kind='marker', time=t, **({'anchor': a} if a else {})) for i, t, a in m['events']]
    clips[name] = c
ANCHORS = ['root', 'ground', 'head', 'jaw', 'sword_handle', 'sword_blade', 'sword_tip', 'front_left_paw', 'front_right_paw',
           'rear_left_paw', 'rear_right_paw', 'chest', 'tail_tip']
rig = dict(model='assets/models/sir_woof.glb', pixelsPerMeter=37, yaw=0, ground=0, camera=dict(azimuth=-62, elevation=3),
           view=dict(width=14.4, height=10, below=1.5),
           lights=dict(ambient=dict(sky='#dde1ff', ground='#55505a', intensity=1.3),
                       sun=[dict(color='#ffedd1', intensity=2.1, azimuth=-92, elevation=35), dict(color='#b8ccff', intensity=1.0, azimuth=-25, elevation=8),
                            dict(color='#9fb4ff', intensity=1.1, azimuth=110, elevation=40)]),
           emissive={}, crossfade=0.18, rootNode='root', states=dict(idle='idle', move='walk'), anchors={a: a for a in ANCHORS}, patrolSpeed=42)
rig.update(old.get('rig3d', {}).get('sir_woof', {}))
rig['clips'] = clips
pack = dict(schemaVersion=1, id='rig3d.sir_woof', type='pack', rig3d=dict(sir_woof=rig),
            types={'model.sir_woof': dict(name='Sir Woof', role='npc', rig3d='sir_woof', silent=True, speed=0, hp=1, w=150, h=111, color='#27335c')},
            maps={'rig3d.sir_woof': dict(name='Sir Woof test sahnesi', width=1400, solid=[[0, 460, 1400, 90]], slopes=[], oneWay=[], spawns=dict(start=[300, 460]),
                  entities=[['model.sir_woof', 420, 460]], doors=[dict(x=60, y=460, target='village', spawn='start')], grapples=[], triggers=[])})
pack_file.write_text(json.dumps(pack, ensure_ascii=False, indent=1) + '\n')
print(out, round(out.stat().st_size / 2**20, 2), 'MiB', len(clips), 'klip')
