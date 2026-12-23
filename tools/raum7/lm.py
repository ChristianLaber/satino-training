import numpy as np,sys,json
from PIL import Image
import oidn
raw=np.load(f'lm_{sys.argv[2]}.npy').astype(np.float32); K=float(sys.argv[1]); a=np.sqrt(np.clip(raw/8,0,1))
d=oidn.NewDevice(); oidn.CommitDevice(d); f=oidn.NewFilter(d,'RT'); r=np.zeros_like(a); a=np.ascontiguousarray(a)
oidn.SetSharedFilterImage(f,'color',a,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]); oidn.SetSharedFilterImage(f,'output',r,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]); oidn.CommitFilter(f); oidn.ExecuteFilter(f)
r=np.clip(r,0,1)**2*8; m=raw.sum(2)>.004; l=r*K; print('mean',l[m].mean(0),np.percentile(l[m].mean(1),[5,25,50,75,95,99.5]))
c=np.clip(l/4,0,1); s=np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055); Image.fromarray((s*255+.5).astype('u1')).save(f'terrace_{sys.argv[2]}.png')
