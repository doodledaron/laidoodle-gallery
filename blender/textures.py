# makes room/oak.webp (1.2 x 2.4 m of oak veneer) and room/plaster.webp (2.4 m of trowelled plaster). Both repeat without a seam.
import numpy as np, os; from PIL import Image
R=os.path.dirname(os.path.abspath(__file__))+'/../room/'; rng=np.random.default_rng(4)
def soft(h,w,cy,cx,seed):                                     # smooth noise that repeats: cy, cx = blobs across the picture
    g=np.random.default_rng(seed).normal(size=(h,w)); fy=np.fft.fftfreq(h)[:,None]*h; fx=np.fft.rfftfreq(w)[None]*w
    n=np.fft.irfft2(np.fft.rfft2(g)*np.exp(-((fy/cy)**2+(fx/cx)**2)/2),s=(h,w)); return n/n.std()
def step(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
H,W=2048,1024; y,x=np.mgrid[0:H,0:W]; X=x/W*1.2; Y=y/H*2.4
bend=.030*soft(H,W,1.2,1.2,1)+.010*soft(H,W,3,4,2)+.0018*soft(H,W,10,24,3)
knots=[(.17,.42,.020),(.31,.52,.012),(.93,.95,.024),(.86,1.06,.011),(.55,1.62,.017),(.24,1.95,.022),(1.05,2.12,.012),(.72,.22,.009)]; kn=np.zeros((H,W)); burn=np.zeros((H,W))
for kx,ky,s in knots:                                        # the grain flows around each knot
    dx=(X-kx+.6)%1.2-.6; dy=(Y-ky+1.2)%2.4-1.2; d=np.hypot(dx,dy*.62)*(1+.10*soft(H,W,20,12,int(kx*99))); bend+=np.sign(dx)*s*1.5*np.exp(-(np.abs(dx)/(s*2.2)))*np.exp(-(dy/(s*4.5))**2)
    kn=np.maximum(kn,1-step(s*.45,s*.8,d)); burn=np.maximum(burn,np.exp(-(d/(s*1.7))**2))
u=X+bend; rings=u*30+1.1*np.sin(2*np.pi*(X/1.2)+soft(H,W,1.4,1.5,5)*.9); f=rings%1; dark=np.where(f<.75,(f/.75)**2.2,1-(f-.75)/.25)   # soft, then a sharp dark line, like a year of growth
fibre=soft(H,W,5,260,6)*.6+soft(H,W,14,420,7)*.4; streak=soft(H,W,1.6,26,8); pore=step(1.35,2.3,soft(H,W,46,430,9))*(.35+.65*dark); fleck=step(1.9,2.6,soft(H,W,60,55,10)); tone=soft(H,W,1.1,3,11)
L=1-.17*dark-.045*fibre-.055*streak-.30*pore+.05*fleck+.04*tone-.20*burn-.42*kn
warm=np.clip(1-L,0,1); rgb=np.stack([L+.10*warm,L-.02*warm,L-.24*warm],-1); mean=rgb.mean((0,1)); print('oak mean',mean.round(3))
Image.fromarray((np.clip(rgb/mean*.6,0,1)*255).astype('uint8')).save(R+'oak.webp',quality=80,method=6)        # .6 = 'no change', so the paint underneath sets the colour
N=1024; a=soft(N,N,2.2,2.6,20)*.5+soft(N,N,6,8,21)*.35+soft(N,N,18,14,22)*.2
strokes=np.zeros((N,N)); yy,xx=np.mgrid[0:N,0:N]
for k in range(150):                                         # trowel strokes: long faint smears with one crisp edge
    cx,cy=rng.random(2)*N; an=rng.normal(.25,.5); ln=rng.uniform(90,260); wd=rng.uniform(18,60); dx=(xx-cx+N/2)%N-N/2; dy=(yy-cy+N/2)%N-N/2; p=dx*np.cos(an)+dy*np.sin(an); q=-dx*np.sin(an)+dy*np.cos(an)+.00022*p*p
    strokes+=rng.normal()*np.exp(-(p/ln)**4)*np.where(q>0,np.exp(-(q/wd)**2),np.exp(-(q/3.5)**2))
strokes/=strokes.std(); sand=soft(N,N,330,330,23); pits=step(2.3,3.1,soft(N,N,120,120,24)); hair=np.exp(-(np.abs(soft(N,N,4,4,25)+.15*soft(N,N,30,30,26))/.012)**2)*step(.4,1.4,soft(N,N,3,3,27))
P=.5+.075*a+.042*strokes+.022*sand-.16*pits-.09*hair; Image.fromarray((np.clip(P,0,1)*255).astype('uint8')).save(R+'plaster.webp',quality=82,method=6)
print(os.path.getsize(R+'oak.webp')//1024,os.path.getsize(R+'plaster.webp')//1024,'KB')
