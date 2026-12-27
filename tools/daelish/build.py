# python3 build.py <out.glb> <events.json>
import sys, json
import numpy as np
from scipy.spatial.transform import Rotation as Rot
from rig import *
from solve import bake, FPS
from clips import CLIPS
from glb import Glb, materials

def build(out, events_path, only=None):
    g = Glb()
    mats = materials(g)
    nodes = g.j['nodes']
    def node(name, parent_index=None, **kw):
        nodes.append(dict(name=name, **kw))
        i = len(nodes) - 1
        if parent_index is None:
            g.j['scenes'][0]['nodes'].append(i)
        else:
            nodes[parent_index].setdefault('children', []).append(i)
        return i
    at = {'root': node('root')}
    local = {}
    for name in NAMES:
        par = PARENT[name]
        local[name] = POS[name] - POS[par]
        at[name] = node(name, at[par], translation=local[name].round(6).tolist())
    for name, (b, p) in ANCHORS.items():
        t = (np.zeros(3) if p is None else m(p) - POS[b])
        node(name, at[b], translation=t.round(6).tolist())

    # skinned mesh, one primitive per material
    ibm = np.tile(np.eye(4), (len(NAMES), 1, 1))
    for i, name in enumerate(NAMES):
        ibm[i, 3, :3] = -POS[name]          # column-major in the file
    ibm_acc = g.acc(ibm.reshape(len(NAMES), 16), 'MAT4', 5126)
    g.j['skins'] = [dict(joints=[at[n] for n in NAMES], inverseBindMatrices=ibm_acc, skeleton=at['root'])]
    groups = {}
    for name, v in PARTS.items():
        groups.setdefault(v['mat'], []).append((name, v))
    prims = []
    for mat, items in groups.items():
        P, N, UV, F, J, Wt, base = [], [], [], [], [], [], 0
        for name, v in items:
            j, w = skin(name, v)
            P.append(m(v['P'])); N.append(v['N']); UV.append(v['uv']); F.append(v['F'] + base); J.append(j); Wt.append(w)
            base += len(v['P'])
        P, N, UV, F, J, Wt = map(np.concatenate, (P, N, UV, F, J, Wt))
        idx = F.reshape(-1)
        prims.append(dict(material=mats[mat], indices=g.acc(idx, 'SCALAR', 5123 if base < 65535 else 5125, 34963),
                          attributes=dict(POSITION=g.acc(P, 'VEC3', 5126, 34962, mm=True), NORMAL=g.acc(N, 'VEC3', 5126, 34962),
                                          TEXCOORD_0=g.acc(UV, 'VEC2', 5126, 34962), JOINTS_0=g.acc(J, 'VEC4', 5121, 34962),
                                          WEIGHTS_0=g.acc(Wt, 'VEC4', 5121, 34962, norm=True))))
    g.j['meshes'] = [dict(name='Daelish', primitives=prims)]
    node('Daelish_Body', None, mesh=0, skin=0)

    anims, events, time_cache = [], {}, {}
    for cname, clip in CLIPS.items():
        if only and cname not in only:
            continue
        times, frames = bake(clip)
        n = len(times)
        key = (n, round(float(clip['duration']), 4))
        if key not in time_cache:
            time_cache[key] = g.acc(times.astype(np.float32), 'SCALAR', 5126, mm=True)
        scale = clip.get('scale')
        channels, samplers = [], []
        def track(nodei, path, data, typ, comp, norm=False):
            samplers.append(dict(input=time_cache[key], output=g.acc(data, typ, comp, norm=norm), interpolation='LINEAR'))
            channels.append(dict(sampler=len(samplers) - 1, target=dict(node=nodei, path=path)))
        for name in NAMES:
            par = PARENT[name]
            q = np.zeros((n, 4)); t = np.zeros((n, 3))
            for i, (R, P) in enumerate(frames):
                Rp, Pp = R[par], P[par]
                q[i] = Rot.from_matrix(Rp.T @ R[name]).as_quat()
                t[i] = Rp.T @ (P[name] - Pp)
                if i and q[i] @ q[i - 1] < 0:
                    q[i] = -q[i]
            if q[0, 3] < 0:
                q = -q
            if np.abs(np.abs(q[:, 3]) - 1).max() > 1e-6:
                track(at[name], 'rotation', np.round(q * 32767), 'VEC4', 5122, True)
            if np.abs(t - local[name]).max() > 5e-4:
                track(at[name], 'translation', t, 'VEC3', 5126)
        if scale:
            st = np.array([k[0] for k in scale])
            xz = np.interp(times, st, [k[1] for k in scale])
            y = np.interp(times, st, [k[2] for k in scale])
            # collapse towards the floor: hips are scaled and lowered together
            s = np.column_stack([xz, y, xz])
            track(at['b_hips'], 'scale', s, 'VEC3', 5126)
            for c in channels:
                if c['target'] == dict(node=at['b_hips'], path='translation'):
                    break
            tr = np.array([frames[i][1]['b_hips'] for i in range(n)])
            tr[:, 1] *= y
            channels[:] = [c for c in channels if c['target'] != dict(node=at['b_hips'], path='translation')]
            track(at['b_hips'], 'translation', tr, 'VEC3', 5126)
        anims.append(dict(name=cname, channels=channels, samplers=samplers))
        events[cname] = dict(duration=round(float(clip['duration']), 4), loop=clip['loop'], next=clip['next'],
                             events=[dict(name=e[0], time=e[1], **({'socket': e[2]} if e[2] else {})) for e in clip['events']])
    g.j['animations'] = anims
    g.j['asset'].update(generator='tools/daelish (USDZ import, rig, animation)',
                        extras=dict(source='Lord_of_the_Rings_The_Witch-king_of_Angmar.usdz', note='see daelish_LICENSE.txt'))
    g.save(out)
    json.dump(dict(animations=events), open(events_path, 'w'), indent=1)
    import os
    print(out, round(os.path.getsize(out) / 1e6, 2), 'MB', len(anims), 'clips', len(NAMES), 'bones',
          sum(len(v['F']) for v in PARTS.values()), 'tris')

if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2], sys.argv[3].split(',') if len(sys.argv) > 3 else None)
