import struct,json,numpy as np,io,os
from PIL import Image
class Glb:
    def __init__(s):
        s.bin=bytearray(); s.j=dict(asset={'version':'2.0'},bufferViews=[],accessors=[],images=[],textures=[],samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],materials=[],meshes=[],nodes=[],scenes=[{'nodes':[]}],scene=0)
    def view(s,b,target=None):
        while len(s.bin)%4: s.bin.append(0)
        v=dict(buffer=0,byteOffset=len(s.bin),byteLength=len(b))
        if target: v['target']=target
        s.bin+=b; s.j['bufferViews'].append(v); return len(s.j['bufferViews'])-1
    def acc(s,a,typ,comp,target=None,mm=False,norm=False):
        dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5122:'<i2'}[comp]
        a=np.ascontiguousarray(a,dt)
        n=len(a)
        d=dict(componentType=comp,count=n,type=typ)
        width=a.shape[1] if a.ndim>1 else 1
        raw=a
        if target==34962 and (width*a.itemsize)%4:
            raw=np.zeros((n,width+(4-(width*a.itemsize)%4)//a.itemsize),dt); raw[:,:width]=a
        d['bufferView']=s.view(raw.tobytes(),target)
        if raw is not a: s.j['bufferViews'][-1]['byteStride']=raw.shape[1]*raw.itemsize
        if norm: d['normalized']=True
        if mm:
            d['min']=np.atleast_1d(a.min(0)).tolist(); d['max']=np.atleast_1d(a.max(0)).tolist()
        s.j['accessors'].append(d); return len(s.j['accessors'])-1
    def tex(s,data,mime,name):
        s.j['images'].append(dict(bufferView=s.view(data),mimeType=mime,name=name))
        s.j['textures'].append(dict(sampler=0,source=len(s.j['images'])-1)); return len(s.j['textures'])-1
    def save(s,path):
        while len(s.bin)%4: s.bin.append(0)
        s.j['buffers']=[{'byteLength':len(s.bin)}]
        j={k:v for k,v in s.j.items() if v!=[]}
        t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4)
        with open(path,'wb') as f:
            f.write(struct.pack('<III',0x46546C67,2,28+len(t)+len(s.bin))+struct.pack('<II',len(t),0x4E4F534A)+t+struct.pack('<II',len(s.bin),0x004E4942)+s.bin)
def materials(g,quality=None):
    T=os.path.join(os.environ['DAELISH_SRC'],'0','')
    def jpg(img,q):
        b=io.BytesIO(); img.save(b,'JPEG',quality=q,optimize=True,subsampling=0 if q>=92 else 2); return b.getvalue()
    out={}
    for m in ['ArmArmor','Black','Boots','Chains','Clava','Clave_Base','Gloves','HandArmor','Mask','Robe1','Robe2','Robe3','Shoulder1','Shoulder2','Shoulder3','Sword']:
        f=lambda k: T+'Material_%s_%s.jpg'%(m,k)
        d=dict(name='DA_'+m,doubleSided=True,pbrMetallicRoughness={})
        p=d['pbrMetallicRoughness']
        if m=='Black':
            p.update(baseColorFactor=[0,0,0,1],metallicFactor=0,roughnessFactor=0.9)
        else:
            # original JPEG bytes: no second lossy pass for colour and normals
            p['baseColorTexture']={'index':g.tex(open(f('baseColor'),'rb').read(),'image/jpeg',m+'_base')}
            if os.path.exists(f('normal')):
                d['normalTexture']={'index':g.tex(open(f('normal'),'rb').read(),'image/jpeg',m+'_normal')}
            ch={}
            for k,key in (('occl','metallicRoughness_occl'),('rough','metallicRoughness_rough'),('metal','metallicRoughness_metal')):
                path=f(key)
                if not os.path.exists(path) and os.path.exists(f(key+'_scale0')): ch[k]=0; continue
                if os.path.exists(path): ch[k]=Image.open(path).convert('L')
            size=max((v.size for v in ch.values() if not isinstance(v,int)),key=lambda s:s[0])
            def c(k,dflt):
                v=ch.get(k,dflt)
                return Image.new('L',size,v) if isinstance(v,int) else v.resize(size,Image.LANCZOS)
            orm=Image.merge('RGB',(c('occl',255),c('rough',255),c('metal',0)))
            t=g.tex(jpg(orm,88),'image/jpeg',m+'_orm')
            p.update(metallicRoughnessTexture={'index':t},metallicFactor=1,roughnessFactor=1)
            if 'occl' in ch: d['occlusionTexture']={'index':t}
        g.j['materials'].append(d); out[m]=len(g.j['materials'])-1
    return out
