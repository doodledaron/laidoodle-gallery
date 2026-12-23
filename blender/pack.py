# turns the baked pictures into small web files. run after bake.py: python blender/pack.py
import json, os, numpy as np; from PIL import Image, ImageFilter
R=os.path.dirname(os.path.abspath(__file__))+'/'; rng=np.random.default_rng(3)
for n,q in (('floor',88),('walls',88),('outside',80)):
    im=Image.open(R+f'bake/{n}.png').convert('RGB')
    if n=='outside': im=im.filter(ImageFilter.GaussianBlur(2.2))          # soft, like something out of focus
    else: a=np.asarray(im).astype(float); im=Image.fromarray(np.clip(a+rng.normal(0,1.3,a.shape[:2])[...,None],0,255).round().astype('uint8'))   # fine grain hides colour steps
    im.save(R+f'../room/{n}.webp',quality=q,method=6); print(n,os.path.getsize(R+f'../room/{n}.webp')//1024,'KB')
json.dump({n:json.load(open(R+f'bake/{n}.json')) for n in('floor','walls')},open(R+'../room/room.json','w'),separators=(',',':'))
