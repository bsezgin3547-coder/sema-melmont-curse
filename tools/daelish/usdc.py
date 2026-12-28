import struct, numpy as np
def lz4block(src, out):
    i=0; n=len(src)
    while i<n:
        t=src[i]; i+=1
        L=t>>4
        if L==15:
            while True:
                b=src[i]; i+=1; L+=b
                if b!=255: break
        out+=src[i:i+L]; i+=L
        if i>=n: break
        off=src[i]|src[i+1]<<8; i+=2
        M=t&15
        if M==15:
            while True:
                b=src[i]; i+=1; M+=b
                if b!=255: break
        M+=4
        s=len(out)-off
        if off>=M: out+=out[s:s+M]
        else:
            for k in range(M): out.append(out[s+k])
def fastdec(buf):
    out=bytearray()
    n=buf[0]
    if n==0: lz4block(buf[1:],out)
    else:
        p=1
        for _ in range(n):
            s=struct.unpack_from('<i',buf,p)[0]; p+=4
            lz4block(buf[p:p+s],out); p+=s
    return bytes(out)
def intdec(comp, num, is64=False):
    if num==0: return np.zeros(0,np.int64)
    d=fastdec(comp)
    w=8 if is64 else 4
    common=int.from_bytes(d[:w],'little',signed=True)
    cb=np.frombuffer(d,np.uint8,(num*2+7)//8,w)
    codes=np.stack([(cb>>s)&3 for s in (0,2,4,6)],1).reshape(-1)[:num]
    sizes=np.array([0,w//4,w//2,w])[codes]
    start=w+len(cb)+np.concatenate([[0],np.cumsum(sizes)[:-1]])
    vals=np.full(num,common,np.int64)
    raw=np.frombuffer(d,np.uint8)
    for c,sz in ((1,w//4),(2,w//2),(3,w)):
        idx=np.nonzero(codes==c)[0]
        if len(idx):
            b=raw[start[idx][:,None]+np.arange(sz)]
            vals[idx]=np.frombuffer(b.tobytes(),'<i%d'%sz)
    return np.cumsum(vals)

VEC={19:('<f8',2),20:('<f4',2),21:('<f2',2),22:('<i4',2),23:('<f8',3),24:('<f4',3),25:('<f2',3),26:('<i4',3),27:('<f8',4),28:('<f4',4),29:('<f2',4),30:('<i4',4),16:('<f8',4),17:('<f4',4),18:('<f2',4)}
SCALAR={1:'<u1',2:'<u1',3:'<i4',4:'<u4',5:'<i8',6:'<u8',7:'<f2',8:'<f4',9:'<f8'}
MAT={13:2,14:3,15:4}
class Crate:
    def __init__(s,path):
        d=s.d=open(path,'rb').read()
        assert d[:8]==b'PXR-USDC'
        off=s.u64(16); sec={}
        for i in range(s.u64(off)):
            e=off+8+i*32
            sec[d[e:e+16].split(b'\0')[0].decode()]=struct.unpack_from('<QQ',d,e+16)
        p=sec['TOKENS'][0]; n,usz,csz=struct.unpack_from('<QQQ',d,p)
        s.tokens=[t.decode() for t in fastdec(d[p+24:p+24+csz]).split(b'\0')][:n]
        p=sec['STRINGS'][0]; s.strings=list(np.frombuffer(d,'<u4',s.u64(p),p+8))
        p=sec['FIELDS'][0]; n=s.u64(p); p+=8
        ti,p=s.ints(p,n); cs=s.u64(p); reps=np.frombuffer(fastdec(d[p+8:p+8+cs]),'<u8')
        s.fields=[(s.tokens[t],int(r)) for t,r in zip(ti,reps)]
        p=sec['FIELDSETS'][0]; n=s.u64(p); fs,_=s.ints(p+8,n); s.fieldsets=fs
        p=sec['PATHS'][0]; s.u64(p); n=s.u64(p+8); p+=16
        pi,p=s.ints(p,n); et,p=s.ints(p,n); jp,p=s.ints(p,n)
        s.paths=[None]*s.u64(sec['PATHS'][0])
        stack=[(0,'')]
        while stack:
            i,parent=stack.pop()
            while True:
                tok=int(et[i]); j=int(jp[i])
                if not parent: path_='/'
                elif tok<0: path_=parent+'.'+s.tokens[-tok]
                else: path_=parent.rstrip('/')+'/'+s.tokens[tok]
                s.paths[pi[i]]=path_
                child=j>0 or j==-1; sib=j>=0
                if child and sib: stack.append((i+j,parent))
                if child: parent=path_
                if not (child or sib): break
                i+=1
        p=sec['SPECS'][0]; n=s.u64(p); p+=8
        a,p=s.ints(p,n); b,p=s.ints(p,n); c,p=s.ints(p,n)
        s.specs={}
        for path_i,fsi,typ in zip(a,b,c):
            f={}; k=int(fsi)
            while k<len(s.fieldsets) and s.fieldsets[k]!=-1 and s.fieldsets[k]!=0xffffffff:
                name,rep=s.fields[s.fieldsets[k]]; f[name]=rep; k+=1
            s.specs[s.paths[path_i]]=(int(typ),f)
    def u64(s,p): return struct.unpack_from('<Q',s.d,p)[0]
    def ints(s,p,n):
        cs=s.u64(p); return intdec(s.d[p+8:p+8+cs],n),p+8+cs
    def get(s,path,field,default=None):
        sp=s.specs.get(path)
        if not sp or field not in sp[1]: return default
        return s.value(sp[1][field])
    def value(s,rep):
        arr=rep>>63&1; inl=rep>>62&1; comp=rep>>61&1; t=rep>>48&255; pl=rep&((1<<48)-1); d=s.d
        if arr:
            if pl==0: return np.zeros(0)
            n=s.u64(pl); p=pl+8
            if t in SCALAR:
                if comp and n>=16:
                    if t in (3,4): v,_=s.ints(p,n); return v
                    if t in (7,8,9):
                        code=d[p:p+1]; p+=1
                        if code==b'i': v,_=s.ints(p,n); return v.astype(SCALAR[t])
                        ls=struct.unpack_from('<I',d,p)[0]; p+=4
                        lut=np.frombuffer(d,SCALAR[t],ls,p); p+=ls*lut.itemsize
                        v,_=s.ints(p,n); return lut[v]
                    raise ValueError('compressed %d'%t)
                return np.frombuffer(d,SCALAR[t],n,p)
            assert not comp,('compressed',t)
            if t in VEC: dt,k=VEC[t]; return np.frombuffer(d,dt,n*k,p).reshape(n,k)
            if t in MAT: k=MAT[t]; return np.frombuffer(d,'<f8',n*k*k,p).reshape(n,k,k)
            if t==11: return [s.tokens[i] for i in np.frombuffer(d,'<u4',n,p)]
            raise ValueError('array type %d'%t)
        if t==1: return bool(pl&1)
        if t in (2,3,4): return int(np.int32(np.uint32(pl&0xffffffff)))
        if t==8 or (t==9 and inl): return struct.unpack('<f',struct.pack('<I',pl&0xffffffff))[0]
        if t==11: return s.tokens[pl]
        if t==10: return s.tokens[s.strings[pl]]
        if t==12: return s.tokens[pl] if inl else s.tokens[s.u64(pl)&0xffffffff]
        if t in (42,43,44): return pl
        if t in SCALAR: return np.frombuffer(d,SCALAR[t],1,pl)[0]
        if t in VEC:
            dt,k=VEC[t]
            if inl: return np.frombuffer(struct.pack('<I',pl&0xffffffff),'i1')[:k].astype(float)
            return np.frombuffer(d,dt,k,pl)
        if t in MAT:
            k=MAT[t]
            if inl: return np.diag(np.frombuffer(struct.pack('<I',pl&0xffffffff),'i1')[:k].astype(float))
            return np.frombuffer(d,'<f8',k*k,pl).reshape(k,k)
        if t==41: return [s.tokens[i] for i in np.frombuffer(d,'<u4',s.u64(pl),pl+8)]
        if t==40: return [s.paths[i] for i in np.frombuffer(d,'<u4',s.u64(pl),pl+8)]
        if t in (32,34):
            h=d[pl]; p=pl+1; out=[]
            for bit,keep in ((2,1),(4,1),(32,1),(64,1),(8,0),(16,0)):
                if h&bit:
                    n=s.u64(p); idx=np.frombuffer(d,'<u4',n,p+8); p+=8+4*n
                    if keep: out+=[(s.paths if t==34 else s.tokens)[i] for i in idx]
            return out
        return ('<type %d>'%t)
