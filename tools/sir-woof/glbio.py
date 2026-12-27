import json,struct,numpy as np
CT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    d=open(p,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);c=NC[a['type']];t=np.dtype(CT[a['componentType']]);st=v.get('byteStride',c*t.itemsize)
        raw=np.frombuffer(b,np.uint8,count=(a['count']-1)*st+c*t.itemsize,offset=o)
        idx=np.arange(a['count'])[:,None]*st+np.arange(c*t.itemsize)[None,:]
        return np.frombuffer(raw[idx].tobytes(),t).reshape(a['count'],c).copy()
    def img(i):
        v=j['bufferViews'][j['images'][i]['bufferView']];o=v.get('byteOffset',0);return b[o:o+v['byteLength']]
    def world(i):
        def loc(n):
            if 'matrix' in n: return np.array(n['matrix'],float).reshape(4,4).T
            M=np.eye(4)
            if 'rotation' in n:
                x,y,z,w=n['rotation'];M[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
            M[:3,:3]*=n.get('scale',[1,1,1]);M[:3,3]=n.get('translation',[0,0,0]);return M
        par={c:k for k,n in enumerate(j['nodes']) for c in n.get('children',[])}
        k=next(k for k,n in enumerate(j['nodes']) if n.get('mesh')==i);M=np.eye(4)
        while k is not None: M=loc(j['nodes'][k])@M;k=par.get(k)
        return M
    pr=j['meshes'][0]['primitives'][0];M=world(0);N=np.linalg.inv(M[:3,:3]).T
    g={k:acc(v).astype(np.float64) for k,v in pr['attributes'].items()}
    g['POSITION']=g['POSITION']@M[:3,:3].T+M[:3,3]
    nr=g['NORMAL']@N.T;g['NORMAL']=nr/np.linalg.norm(nr,axis=1,keepdims=True)
    g['idx']=acc(pr['indices']).ravel().astype(np.int64) if 'indices' in pr else np.arange(len(g['POSITION']))
    return j,g,img
