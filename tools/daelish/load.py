import os
from usdc import *
# DAELISH_SRC: the folder the source .usdz was unzipped into
SRC = os.environ['DAELISH_SRC']
c = Crate(os.path.join(SRC, 'scene.usdc'))
def local(p):
    M=np.eye(4)
    for op in (c.get(p+'.xformOpOrder','default') or []):
        v=c.get(p+'.'+op,'default')
        if op.endswith('transform'): T=np.array(v)
        elif op.endswith('scale'): T=np.diag([*v,1.0])
        elif op.endswith('translate'): T=np.eye(4); T[3,:3]=v
        else: raise ValueError(op)
        M=T@M
    return M
def world(p):
    M=np.eye(4)
    while p and p!='/':
        M=M@local(p); p=p.rsplit('/',1)[0]
    return M
def parts():
    out={}
    for p in c.specs:
        if '.' in p or c.get(p,'typeName')!='Mesh': continue
        M=world(p)
        P=c.get(p+'.points','default').astype(float)@M[:3,:3]+M[3,:3]
        N=c.get(p+'.normals','default').astype(float)@np.linalg.inv(M[:3,:3]).T
        N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
        uv=c.get(p+'.primvars:st0','default')
        uv=np.zeros((len(P),2)) if uv is None else np.column_stack([uv[:,0],1-uv[:,1]])
        F=np.array(c.get(p+'.faceVertexIndices','default')).reshape(-1,3).astype(np.int64)
        if np.linalg.det(M[:3,:3])<0: F=F[:,::-1]
        name=p.split('/')[-1].split('_Material_')[0]
        mat=c.get(p+'.material:binding','targetPaths')[0].split('Material_')[-1]
        out[name]=dict(P=P,N=N,uv=uv.astype(float),F=F,mat=mat)
    return out
