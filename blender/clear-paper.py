# paints the four pens' shadows out of the table paper, so there is clean paper to draw on. Run once after pack.py
import json,os,numpy as np
from PIL import Image
R=os.path.dirname(os.path.abspath(__file__))+'/../room/'
s=json.load(open(R+'room.json'))['shapes']; b=open(R+'room.bin','rb').read(); at=0
for n in ('floor','walls','things'):
    c,i=s[n]['corners'],s[n]['index']
    p=np.frombuffer(b,'<i2',c*3,at).reshape(-1,3)/1000; at+=c*6; uv=np.frombuffer(b,'<u2',c*2,at).reshape(-1,2)/65535; at+=c*4
    ix=np.frombuffer(b,'<u2',i,at).reshape(-1,3); at+=i*2; at+=-at&3
im=np.asarray(Image.open(R+'things.webp').convert('RGB')).astype(float); H,W,_=im.shape
t=p[ix]; area=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)/2
up=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:,1]; top=(t[:,:,1].min(1)>.7425)&(t[:,:,1].max(1)<.7455)&(area>.5)&(up>0); v=np.unique(ix[top]); print('paper pieces',top.sum(),p[v].tolist())
A=np.c_[p[v][:,[0,2]],np.ones(len(v))]; M=np.linalg.lstsq(A,np.c_[uv[v][:,0]*W,(1-uv[v][:,1])*H],rcond=None)[0]      # table position -> picture dot
print('fit error, dots',np.abs(A@M-np.c_[uv[v][:,0]*W,(1-uv[v][:,1])*H]).max())
Y,X=np.mgrid[0:H,0:W]; L=np.linalg.inv(M[:2]); q=(np.stack([X+.5,Y+.5],-1)-M[2])@L; x,z=q[...,0],q[...,1]
paper=(x>1.41)&(x<6.59)&(z>-.84)&(z<-.06)
assert np.abs(A@M-np.c_[uv[v][:,0]*W,(1-uv[v][:,1])*H]).max()<1.5
for px,pz in ((3.1,-.2),(3.25,-.16),(5.0,-.75),(5.6,-.1)):
    d=np.hypot(x-px,z-pz); hole=paper&(d<.18); ring=paper&(d>=.18)&(d<.29)&(np.hypot(x-6.2,z+.05)>.14)&(np.hypot(x-3.1,z+.2)>=.18)&(np.hypot(x-3.25,z+.16)>=.18)
    f=lambda m:np.c_[np.ones(m.sum()),x[m]-px,z[m]-pz]; im[hole]=f(hole)@np.linalg.lstsq(f(ring),im[ring],rcond=None)[0]; print('cleaned',hole.sum(),'dots, from',ring.sum())
Image.fromarray(im.clip(0,255).round().astype('uint8')).save(R+'things.webp',quality=90,method=6)
