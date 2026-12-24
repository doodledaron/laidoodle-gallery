# turns the baked pictures into small web files. run after bake.py: python blender/pack.py
import json, os, numpy as np; from PIL import Image, ImageFilter
R=os.path.dirname(os.path.abspath(__file__))+'/'; rng=np.random.default_rng(3)
for n,q in (('floor',88),('walls',88),('things',88),('art',88)):
    im=Image.open(R+f'bake/{n}.png').convert('RGB')
    a=np.asarray(im).astype(float); im=Image.fromarray(np.clip(a+rng.normal(0,1.3,a.shape[:2])[...,None],0,255).round().astype('uint8'))   # fine grain hides colour steps
    im.save(R+f'../room/{"art-light" if n=="art" else n}.webp',quality=q,method=6); print(n,os.path.getsize(R+f'../room/{"art-light" if n=="art" else n}.webp')//1024,'KB')
Image.open(R+'bake/things.png').convert('RGB').resize((2048,2048),Image.LANCZOS).save(R+'../room/things-phone.webp',quality=90,method=6)      # phones and tablets: less than half the memory
for n,q in (('shops',78),('cars',84),('trees',80),('road',74)):                # the street (street.py)
    im=Image.open(R+f'bake/street-{n}.png'); im=im if n in ('cars','trees','shops') else im.convert('RGB'); im.save(R+f'../room/street-{n}.webp',quality=q,method=6); print(n,os.path.getsize(R+f'../room/street-{n}.webp')//1024,'KB')
# shapes: millimetres and 16-bit picture positions, each corner stored once
import struct; head={}; blob=b''
for n in ('floor','walls','things'):
    d=json.load(open(R+f'bake/{n}.json')); p=np.round(np.array(d['pos']).reshape(-1,3)*1000).astype('<i4'); u=np.round(np.clip(np.array(d['uv']).reshape(-1,2),0,1)*65535).astype('<i4'); w=np.round(np.array(d['wood']).reshape(-1,2)*1000).astype('<i4'); k=np.array(d['kind']).reshape(-1,1).astype('<i4')
    v,idx=np.unique(np.hstack([p,u,w,k]),axis=0,return_inverse=True); idx=idx.reshape(-1); assert len(v)<65536 and abs(v[:,5:7]).max()<32767
    head[n]=dict(corners=len(v),index=len(idx)); part=v[:,:3].astype('<i2').tobytes()+v[:,3:5].astype('<u2').tobytes()+v[:,5:8].astype('<i2').tobytes()+idx.astype('<u2').tobytes(); blob+=part+b'\0'*(-len(part)%4)      # place, picture position, wood grain and kind of surface
open(R+'../room/room.bin','wb').write(blob)
json.dump(dict(shapes=head,art=json.load(open(R+'bake/hang.json'))),open(R+'../room/room.json','w'),separators=(',',':')); print('shapes',len(blob)//1024,'KB',head)
