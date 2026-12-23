# THE STREET OUTSIDE: a made-up row of shoplots with the feel of SS2, Petaling Jaya. No real shops, brands, mascots, phone numbers or number plates.
# usage: street.py <samples> <dots per metre, shops> shops|cars|trees|road     then: pack.py
# x along the street, y away from the gallery window (0 = shop fronts, -14 = the window), z up
import bpy, sys, math, random, os
from mathutils import Vector as V
R=os.path.dirname(os.path.abspath(__file__))+'/'; OUT=R+'bake/'; os.makedirs(OUT,exist_ok=True)
samples,ppm,part=int(sys.argv[1]),float(sys.argv[2]),sys.argv[3]
random.seed(11); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; D=bpy.data
def srgb(h): c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
mats={}
def mat(h,rough=.7,metal=0,emit=0,dirt=0,coat=0):
    k=(h,rough,metal,emit,dirt,coat)
    if k in mats: return mats[k]
    m=D.materials.new(str(len(mats))); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Base Color'].default_value=srgb(h); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.04
    if emit: b.inputs['Emission Color'].default_value=srgb(h); b.inputs['Emission Strength'].default_value=emit
    if dirt:                                                  # rain streaks and blotches, like every wall here
        g=n.new('ShaderNodeNewGeometry'); mix=None; col=srgb(h)
        for sc_,k0,lo,hi in (((3.2,3.2,.22),1.0,.42,.72),((.5,.5,.6),.6,.38,.7),((9,9,9),.25,.3,.7)):
            mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=sc_; t=n.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value=8; t.inputs['Roughness'].default_value=.65; l.new(g.outputs['Position'],mp.inputs[0]); l.new(mp.outputs[0],t.inputs['Vector'])
            r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=lo; r.inputs[2].default_value=hi; r.inputs[3].default_value=0; r.inputs[4].default_value=dirt*k0; l.new(t.outputs[0],r.inputs[0])
            x=n.new('ShaderNodeMix'); x.data_type='RGBA'; l.new(r.outputs[0],x.inputs[0]); x.inputs[7].default_value=srgb('#3b3a35')
            if mix: l.new(mix.outputs[2],x.inputs[6])
            else: x.inputs[6].default_value=col
            mix=x
        l.new(mix.outputs[2],b.inputs['Base Color'])
    mats[k]=m; return m
GROUP=None; groups={}
def put(me,m,smooth=False):
    o=D.objects.new('o',me); o.data.materials.append(m); sc.collection.objects.link(o); groups.setdefault(GROUP,[]).append(o)
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=.7)
    return o
def mesh(v,f): me=D.meshes.new('m'); me.from_pydata([tuple(p) for p in v],[],f); me.update(); return me
def box(x0,x1,y0,y1,z0,z1,m,bevel=0):
    v=[(x,y,z) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)]; o=put(mesh(v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]),m)
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=2
    return o
def slab(pts,y0,y1,m,bevel=0,seg=3):                          # a flat outline (x,z) with thickness
    n=len(pts); v=[(x,y0,z) for x,z in pts]+[(x,y1,z) for x,z in pts]; o=put(mesh(v,[tuple(range(n))]+[tuple(range(2*n-1,n-1,-1))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)]),m)
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=.6; o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=.7)
    return o
def cyl(c,r,h,m,axis='z',v=20):
    a=[2*math.pi*i/v for i in range(v)]; P={'z':lambda p,q,s:(c[0]+p,c[1]+q,c[2]+s),'y':lambda p,q,s:(c[0]+p,c[1]+s,c[2]+q),'x':lambda p,q,s:(c[0]+s,c[1]+p,c[2]+q)}[axis]
    return put(mesh([P(r*math.cos(t),r*math.sin(t),s) for s in (-h/2,h/2) for t in a],[tuple(range(v-1,-1,-1)),tuple(range(v,2*v))]+[(i,(i+1)%v,v+(i+1)%v,v+i) for i in range(v)]),m,v>12)
def rod(a,b,r,m,v=6):
    a,b=V(a),V(b); d=(b-a).normalized(); u=d.orthogonal().normalized(); w=d.cross(u); ring=lambda c:[c+u*r*math.cos(2*math.pi*i/v)+w*r*math.sin(2*math.pi*i/v) for i in range(v)]
    return put(mesh(ring(a)+ring(b),[(i,(i+1)%v,v+(i+1)%v,v+i) for i in range(v)]),m)
fonts={}
def font(p):
    if p not in fonts: fonts[p]=D.fonts.load(p)
    return fonts[p]
LATIN='/System/Library/Fonts/Supplemental/Arial Bold.ttf'; NARROW='/System/Library/Fonts/Supplemental/Arial Narrow Bold.ttf'; HAN=next(p for p in ('/System/Library/Fonts/STHeiti Medium.ttc','/System/Library/Fonts/Hiragino Sans GB.ttc','/System/Library/Fonts/PingFang.ttc') if os.path.exists(p))
def text(s,x,z,y,h,m,w=None,f=LATIN):
    c=D.curves.new('t','FONT'); c.body=s; c.font=font(f); c.size=h; c.align_x='CENTER'; c.align_y='CENTER'; c.extrude=.02; o=D.objects.new('t',c); sc.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(math.pi/2,0,0); c.materials.append(m); groups.setdefault(GROUP,[]).append(o)
    bpy.context.view_layer.update()
    if w and o.dimensions.x>w: k=w/o.dimensions.x; o.scale=(k,k,1)
GLASS=mat('#1d2a30',.06,0); FRAME=mat('#8f9494',.4,.6); DARK=mat('#20211f',.6); STEEL=mat('#a7aaa8',.35,.8); WHITE=mat('#e9e8e2',.6)

# ---------- the shoplots: 8 lots, each 6 m wide, 4 floors. Every name and logo here is made up
SUP='/System/Library/Fonts/Supplemental/'; pickf=lambda *n:next((SUP+f for f in n if os.path.exists(SUP+f)),LATIN)
FAT=pickf('Arial Rounded Bold.ttf'); IMPACT=pickf('Impact.ttf'); BLACK=pickf('Arial Black.ttf'); SERIF=pickf('Georgia Bold.ttf'); SCRIPT=pickf('Brush Script.ttf','Georgia Bold.ttf'); SOFT=pickf('Trebuchet MS Bold.ttf')
G=3.35; F=2.75; TOP=G+F*3-.55                                                 # ground floor, upper floors, roof line
def board(x0,x1,z0,z1,c,y=-.45,rim='#c9c9c4',lit=.12):
    box(x0,x1,y,y+.16,z0,z1,mat(c,.35,emit=lit),.012); r=mat(rim,.4,.4)
    for a,b_,c_,d in ((x0-.03,x1+.03,z1,z1+.045),(x0-.03,x1+.03,z0-.045,z0),(x0-.03,x0+.015,z0,z1),(x1-.015,x1+.03,z0,z1)): box(a,b_,y-.02,y+.17,c_,d,r)
def put_text(s,x,z,h,c,w,f=LATIN,y=-.47): text(s,x,z,y,h,mat(c,.4,emit=.3),w,f)
def disc(x,z,r,c,y=-.48,t=.03): cyl((x,y,z),r,t,mat(c,.4,emit=.25),'y',32)
def aircon(x,z,y=-.42): box(x,x+.82,y,y+.32,z,z+.58,mat('#dcdcd4',.5,dirt=.3),.02); cyl((x+.3,y-.01,z+.29),.21,.02,mat('#54585a',.5),'y'); cyl((x+.3,y-.02,z+.29),.05,.02,WHITE,'y'); rod((x+.7,y+.28,z+.1),(x+.72,-.06,z-.7),.018,WHITE); box(x-.03,x+.85,y,y+.36,z-.04,z,DARK)
def windows(x0,x1,z,h,style):
    n=max(2,round((x1-x0)/.72)); w=(x1-x0)/n; box(x0,x1,.02,.1,z-.04,z,FRAME); box(x0,x1,.02,.1,z+h,z+h+.04,FRAME)
    for q in range(n):
        a=x0+q*w; box(a-.02,a+.03,.0,.1,z,z+h,FRAME)
        if style=='open' and q%3!=0:                                          # pushed open at the bottom, like all of SS2 on a hot day
            o=random.uniform(.25,.5); put(mesh([(a+.04,.02,z+h),(a+w-.03,.02,z+h),(a+w-.03,-o,z+.12),(a+.04,-o,z+.12)],[(0,1,2,3)]),GLASS); rod((a+.04,-o,z+.12),(a+w-.03,-o,z+.12),.022,FRAME); rod((a+.04,.02,z+h),(a+.04,-o,z+.12),.02,FRAME); rod((a+w-.03,.02,z+h),(a+w-.03,-o,z+.12),.02,FRAME); box(a+.03,a+w-.02,.3,.31,z,z+h,mat('#15181a'))
        else:
            box(a+.03,a+w-.02,.06,.07,z,z+h,GLASS)
            if random.random()<.5: box(a+.05,a+w-.03,.05,.058,z+h*random.uniform(.0,.5),z+h,mat(random.choice(['#d8d2c2','#b9c3c0','#c9b79a','#e6e2d6']),.9))
    if style=='grille':
        for q in range(int((x1-x0)/.17)+1): a=x0+q*.17; rod((a,-.05,z),(a,-.05,z+h),.008,WHITE,4)
        for r in (.03,.33,.66,.97): rod((x0,-.05,z+h*r),(x1,-.05,z+h*r),.01,WHITE,4)
def awning(x0,x1,z,c):                                                          # canvas with a scalloped edge
    put(mesh([(x0,-.1,z+.42),(x1,-.1,z+.42),(x1,-1.0,z),(x0,-1.0,z)],[(0,1,2,3)]),mat(c,.8)); n=round((x1-x0)/.22); w=(x1-x0)/n
    for q in range(n): a=x0+q*w; put(mesh([(a,-1.0,z),(a+w,-1.0,z),(a+w*.85,-1.0,z-.13),(a+w*.5,-1.0,z-.17),(a+w*.15,-1.0,z-.13)],[(0,1,2,3,4)]),mat(c,.8))
def blade(x,z0,z1,c,ink,s,f=LATIN): 
    box(x-.36,x+.36,-1.15,-1.0,z0,z1,mat(c,.35,emit=.12),.012); rod((x,-1.05,z1-.1),(x,0,z1-.1),.025,DARK); n=len(s); h=(z1-z0-.2)/n
    for i,ch in enumerate(s): text(ch,x,z1-.1-h*(i+.5),-1.17,min(h*.95,.5),mat(ink,.4,emit=.3),.6,f)
def flag(x,z,w=1.25):                                                           # Jalur Gemilang
    h=w/2
    for i in range(14): box(x,x+w,-.62,-.61,z+h*(13-i)/14,z+h*(14-i)/14,mat('#c8202c' if i%2==0 else '#f4f2ec',.8,emit=.1))
    box(x,x+w/2,-.63,-.615,z+h*6/14,z+h,mat('#1b2f7a',.8,emit=.1)); cy_=mat('#f2c318',.7,emit=.2); cyl((x+w*.19,-.635,z+h*.71),h*.2,.01,cy_,'y',28); cyl((x+w*.215,-.645,z+h*.71),h*.165,.01,mat('#1b2f7a',.8,emit=.1),'y',28)
    c=(x+w*.32,z+h*.71); pts=[(c[0]+(h*.15 if k%2==0 else h*.075)*math.sin(k*math.pi/14),c[1]+(h*.15 if k%2==0 else h*.075)*math.cos(k*math.pi/14)) for k in range(28)]; slab(pts,-.64,-.632,cy_)
def goods(x0,x1,y,z0,z1,cols,rows):
    for r in range(rows):
        z=z0+(z1-z0)*r/rows; box(x0,x1,y,y+.3,z-.03,z,mat('#8a6a48')); x=x0+.05
        while x<x1-.1: w=random.uniform(.06,.2); box(x,x+w*.9,y+.05,y+.25,z,z+random.uniform(.5,.85)*(z1-z0)/rows,mat(random.choice(cols),.5)); x+=w
def inside(x0,x1,c,floor='#b9ad98',light='#fff4dc'):
    box(x0,x1,.7,5.6,.15,.17,mat(floor,.35)); box(x0,x1,5.5,5.6,0,G,mat(c,.8)); box(x0,x1,.6,5.6,2.75,2.8,mat('#c9c5ba',.8))
    for q in range(2): a=x0+(x1-x0)*(q+.5)/2; box(a-.6,a+.6,1.6,1.75,2.7,2.74,mat(light,1,emit=26)); box(a-.6,a+.6,3.8,3.95,2.7,2.74,mat(light,1,emit=26))
def glassfront(x0,x1,c='#8f9494',y=.55):
    m=mat(c,.4,.3); n=max(2,round((x1-x0)/1.15)); w=(x1-x0)/n
    for q in range(n+1): a=x0+q*w; box(a-.03,a+.03,y,y+.07,.15,2.62,m)
    box(x0,x1,y,y+.07,2.1,2.16,m); box(x0,x1,y,y+.07,2.58,2.66,m); box(x0,x1,y+.02,y+.03,.15,2.6,CLEAR)
def shutter(x0,x1,c,y=.5):
    for k in range(42): box(x0,x1,y+(.03 if k%2 else 0),y+.06,.16+k*.06,.22+k*.06,mat(c,.45,.4,dirt=.3))
def stairs(x0,x1,c):                                                            # the narrow door up to the offices
    box(x0,x1,3.2,3.3,0,G,mat('#cfcabb',.8,dirt=.4)); [box(x0,x1,.8+k*.26,3.2,.16+k*.17,.16+(k+1)*.17,mat('#a9a294',.7,dirt=.3)) for k in range(9)]
    for q in range(5): a=x0+.02+q*.05; box(a,a+.018,.42,.5,.15,2.6,mat(c,.5,.4))
def poster(x,z,w,h,c,s='',ink='#ffffff',y=.5,f=LATIN): box(x,x+w,y,y+.012,z,z+h,mat(c,.5,emit=.12)); s and text(s,x+w/2,z+h*.72,y-.005,h*.2,mat(ink,.5,emit=.2),w*.88,f)
def boxes(x,y,n):
    for k in range(n): a=x+(k%2)*.62+random.uniform(-.04,.04); z=.14+(k//2)*.62; box(a,a+.58,y,y+.5,z,z+.6,mat('#a97f52',.85,dirt=.2),.008); box(a+.27,a+.31,y-.004,y,z,z+.6,mat('#c9a878',.6))
def shell(x,w,wall,roof=.9,brick=None):                                         # bare building: party walls, bands between the windows, mildew at the top
    m=mat(wall,.85,dirt=.32); top=mat(wall,.85,dirt=roof); grey=mat('#c9c6bb',.85,dirt=.55)
    for a in (x,x+w-.2): box(a,a+.2,-.12,5.6,0,TOP+.55,m)
    box(x,x+w,-.12,.7,-.02,.16,mat('#8f7a6b' if int(x)%12 else '#9c9a90',.55,dirt=.45)); box(x,x+w,.0,.2,2.66,G+.1,grey)
    for f in range(3):
        z=G+f*F; c=m if f else mat(brick,.9,dirt=.3) if brick else grey; box(x,x+w,-.02,.2,z,z+.85,c); box(x,x+w,-.02,.2,z+1.98,z+F,m if f else grey); box(x,x+w,.8,.9,z,z+F,mat('#24282a')); box(x-.02,x+w+.02,-.28,.1,z+2.5,z+2.62,grey)
    box(x,x+w,-.14,.1,TOP-.3,TOP+.6,top); box(x-.02,x+w+.02,-.2,.16,TOP+.6,TOP+.68,grey); rod((x+w-.3,-.17,.2),(x+w-.3,-.17,TOP+.5),.045,mat('#d3d0c6',.6,dirt=.4),10)
def row(x,w,f,style,gaps=1,z=.87,h=1.1):
    k=(w-.5)/gaps; [windows(x+.25+q*k+.08,x+.25+(q+1)*k-.08,G+f*F+z,h,style) for q in range(gaps)]
def street():
    # 1  pink: shaved ice, optician, dentist
    x=0; shell(x,6,'#d9918c',1.1,'#a5583f'); row(x,6,2,'plain',2); row(x,6,1,'plain',2)
    board(x+.1,x+5.4,G+3.35,G+4.35,'#3f86c4'); put_text('KLINIK PERGIGIAN LIM & ONG',x+2.75,G+4.05,.36,'#fff6da',4.9); put_text('林王牙醫務所',x+2.0,G+3.62,.34,'#fff6da',2.6,HAN); put_text('DENTAL SURGERY',x+4.2,G+3.62,.2,'#fff6da',1.9)
    board(x+.1,x+5.4,G+1.75,G+3.15,'#e8cf9a'); box(x+.12,x+5.38,-.465,-.45,G+2.18,G+2.62,mat('#1f8f8f',.4,emit=.15)); put_text('PUSAT OPTIK CERAH',x+2.4,G+2.88,.34,'#7a5a2c',4.2); put_text('BRIGHT OPTOMETRY CENTRE',x+2.75,G+2.4,.28,'#fff8e0',4.9,LATIN,-.48); put_text('明亮眼鏡',x+4.1,G+1.95,.26,'#3f7f6f',1.8,HAN)
    board(x+.1,x+5.5,G-.42,G+.72,'#f6f3ee'); disc(x+.95,G+.15,.42,'#df4637'); [rod((x+.65+q*.2,-.51,G+.02+.1*(q%2)),(x+.85+q*.2,-.51,G+.02+.1*((q+1)%2)),.022,mat('#2b2927')) for q in range(3)]; put_text('salju senja',x+3.2,G+.28,.52,'#df4637',3.3,FAT); put_text('Fluffy Shaved Ice',x+3.2,G-.17,.24,'#2b2927',2.6,SOFT)
    inside(x+.2,x+4.4,'#f3ece0'); glassfront(x+.25,x+4.4,'#e9e6df'); poster(x+.4,.5,.8,1.4,'#df4637','ais'); poster(x+3.2,.9,.9,.9,'#f3d9d0','NEW!','#df4637'); stairs(x+4.55,x+5.75,'#5f8f86'); aircon(x+4.75,G+.95); blade(x+5.75,G+.9,G+3.1,'#26292b','#e8e4f4','H W K')
    # 2+3  bright green double lot: baby shop, gym, natural food
    x=6; shell(x,12,'#3fae3a',.18); row(x+4.6,7.3,2,'open',3,.95,.95); row(x,12,1,'plain',4,.92,.85)
    board(x-.1,x+4.5,G+4.2,TOP+1.0,'#e5533d',-.62); put_text('kumokko',x+1.72,G+6.75,.95,'#ffffff',2.8,FAT,-.64); put_text('jalan-jalan, senyap-senyap.',x+1.72,G+5.9,.2,'#ffffff',2.6,SOFT,-.64); box(x+3.35,x+4.46,-.66,-.62,G+4.22,TOP+.98,mat('#b9ab98',.5,emit=.12))
    for a in (3.62,4.16): cyl((x+a,-.7,G+4.85),.17,.03,DARK,'y',24)                               # a pram, drawn from scratch
    slab([(x+3.5,G+5.35),(x+4.3,G+5.35),(x+4.2,G+5.75),(x+3.95,G+6.3),(x+3.6,G+6.2),(x+3.48,G+5.8)],-.72,-.68,mat('#3b4048',.6),.02); rod((x+3.62,-.71,G+4.85),(x+4.15,-.71,G+5.4),.025,STEEL); rod((x+4.16,-.71,G+4.85),(x+3.6,-.71,G+5.4),.025,STEEL)
    board(x+5.2,x+11.7,G+4.35,G+5.35,'#1c1d1f',-.5); disc(x+5.95,G+4.85,.56,'#c9a44a',-.53); disc(x+5.95,G+4.85,.46,'#1c1d1f',-.55); put_text('OB',x+5.95,G+4.85,.42,'#d9b65c',.7,BLACK,-.58); put_text('PUSAT KECERGASAN',x+9.1,G+5.15,.22,'#f2efe6',3.2,LATIN,-.52); put_text('OTOT BESI GYM',x+9.1,G+4.82,.46,'#e2bf66',4.9,BLACK,-.52); put_text('FITNESS & BOXING',x+9.1,G+4.51,.17,'#f2efe6',2.6,LATIN,-.52)
    board(x+.3,x+11.7,G+2.15,G+3.55,'#eceaf0',-.55); put_text('BUTIK',x+.95,G+3.25,.24,'#2b2927',1,LATIN,-.57); put_text('BAYI',x+.88,G+2.97,.24,'#2b2927',1,LATIN,-.57)
    c=(x+2.5,G+2.85); slab([(c[0]+(.56 if k%2==0 else .27)*math.sin(k*math.pi/5),c[1]+(.56 if k%2==0 else .27)*math.cos(k*math.pi/5)) for k in range(10)],-.62,-.56,mat('#f2b632',.4,emit=.25),.03); disc(c[0]-.12,c[1]+.02,.045,'#2b2927',-.63); disc(c[0]+.12,c[1]+.02,.045,'#2b2927',-.63)
    text('BINTANG KECIL',x+6.75,G+2.9,-.6,1.02,mat('#2456b4',.25,emit=.2),7.2,FAT); put_text('SEMUA UNTUK SI KECIL',x+9.9,G+2.3,.2,'#d2382f',3,FAT,-.57)
    for q in range(3): awning(x+.35+q*3.85,x+4.1+q*3.85,G+1.62,'#1f6b4f')
    for q,cc in enumerate(('#c9c2b4','#e6cdb8','#b9a994')): box(x+.4+q*3.85,x+4.0+q*3.85,-.12,-.08,G+.78,G+1.6,mat(cc,.6,emit=.05)); [disc(x+1.1+q*3.85+k*.95,G+1.18,.27,('#f2d6bd','#e9c4a4','#f6e2cf')[(k+q)%3],-.13) for k in range(3)] if q==1 else put_text(('kereta sorong','','katil bayi')[q],x+2.2+q*3.85,G+1.2,.26,'#4a4038',2.6,SOFT,-.13)
    for q in range(66): box(x+.5+q*.165,x+.65+q*.165,-.5,-.4,G-.5,G+.62,mat('#8a5433' if q%3 else '#7a4829',.6))
    put_text('KEDAI SEMULAJADI',x+2.3,G+.1,.3,'#f0dcc0',2.9,LATIN,-.52); slab([(x+4.6,G-.12),(x+5.05,G+.05),(x+5.25,G+.6),(x+4.75,G+.5),(x+4.5,G+.2)],-.56,-.52,mat('#4fae3f',.4,emit=.2),.03); put_text('dusun hijau',x+7.3,G+.1,.62,'#57b83f',3.6,FAT,-.52); put_text('PANTRY',x+10.3,G+.08,.34,'#d8b48a',1.6,LATIN,-.52)
    inside(x+.3,x+7.4,'#5a4332','#9a7a58'); goods(x+3.2,x+7.2,4.2,.3,2.2,['#4f8f3f','#d9a441','#8a5a34','#e6dcc4','#b5492f'],4); glassfront(x+.4,x+7.4,'#3a3a38'); poster(x+2.2,1.2,1.2,.9,'#2b2f3c','KOPI SEGAR'); poster(x+4.9,.6,.7,1.2,'#e9efe0','ORGANIK','#3f7f2f'); shutter(x+7.7,x+10,'#cfd3d4'); shutter(x+10.15,x+11.6,'#cdbf9d')
    for q in (.6,3.9,7.7,10.6): aircon(x+q,G+3.62,-.5)
    for q in (2,5,8,10.4): rod((x+q,-.1,G+3.7),(x+q,-1.1,G+3.95),.02,DARK); box(x+q-.13,x+q+.13,-1.2,-1.05,G+3.86,G+4.02,DARK)
    # 4  pale pink with a black-stained roof: phone repair, clams
    x=18; shell(x,6,'#d9b5b0',1.5); row(x,6,2,'open',2,.95,.95); row(x,6,1,'plain',1,.95,.9)
    board(x+.2,x+5.8,G+1.95,G+3.35,'#232527'); put_text('fonfix',x+2.2,G+2.8,.72,'#ffffff',2.6,FAT); put_text('asia',x+4.1,G+2.8,.72,'#f2c02c',1.7,FAT); put_text('Service . Spares . Sales . Secure',x+3,G+2.25,.22,'#d9d9d6',4.4,SOFT)
    box(x+.3,x+5.6,-.1,-.06,G+.8,G+1.75,mat('#e8b81f',.4,emit=.1)); poster(x+.6,G+.88,1.1,.75,'#7fb0d0','','#fff',-.12); poster(x+3.9,G+.88,1.3,.75,'#f6e6a8','baiki skrin','#2b2927',-.12)
    board(x+.2,x+5.8,G-.42,G+.6,'#c9242b',-.5,'#1f7a4a'); [disc(x+.25+k*.23,q,.025,'#ffe9a8',-.53,.02) for k in range(25) for q in (G-.37,G+.55)]; disc(x+3.0,G+.1,.5,'#f3c98a',-.53); disc(x+3.0,G+.42,.24,'#fffaf0',-.56); disc(x+2.85,G+.1,.045,'#2b2927',-.56); disc(x+3.15,G+.1,.045,'#2b2927',-.56); disc(x+3,G-.12,.09,'#b03a2a',-.56); put_text('LALA PANAS',x+1.4,G+.1,.42,'#fff3d0',2.0,BLACK,-.52); put_text('上湯啦啦煲',x+4.65,G+.1,.42,'#fff3d0',1.95,HAN,-.52)
    inside(x+.25,x+4.5,'#e9d9b8'); goods(x+2.6,x+4.4,5.0,1.2,2.5,['#c0392b','#e4b43a','#3f8f5a','#e8e2d2'],2)
    for a,b_ in ((x+1.0,-.55),(x+3.1,-.4),(x+1.5,2.0),(x+3.6,2.3)):
        cyl((a,b_,.9),.42,.04,mat('#e2dfd8',.2)); cyl((a,b_,.53),.04,.7,DARK)
        for k in (-.6,.58): cyl((a+k,b_-.05,.42),.15,.46,mat(random.choice(['#c8302c','#2f63a8','#c8302c']),.35),v=14)
    disc(x+.95,1.7,.4,'#c9242b',.45); put_text('LALA',x+.95,1.7,.26,'#ffe9a8',.62,FAT,.4); stairs(x+4.65,x+5.75,'#3a3a38'); poster(x+4.6,G-.95,1.2,.45,'#1c1d1f','GYM  ↑','#e2bf66',-.2); aircon(x+.5,G+3.42)
    # 5  orange-red with a string of bulbs: noodles upstairs, tea downstairs
    x=24; shell(x,6,'#e2492d',.25); box(x+.4,x+5.6,-.03,.0,G+2*F+.85,G+2*F+1.95,mat('#c9c5bd',.8,dirt=.4)); windows(x+1.6,x+3.2,G+2*F+.95,.85,'plain'); row(x,6,1,'plain',2,.9,.95); bulb=mat('#ffe3a0',1,emit=5)
    for k in range(38): box(x+.12+k*.155,x+.16+k*.155,-.2,-.16,TOP+.45,TOP+.49,bulb); k<34 and box(x+.1,x+.14,-.2,-.16,G+3+k*.155,G+3.04+k*.155,bulb)
    board(x+.3,x+5.7,G+3.3,G+4.7,'#e2492d',-.5,'#f0b93a'); put_text('麵食大王',x+2.4,G+4.2,.72,'#ffe08a',3.8,HAN,-.52); put_text('RESTORAN RAJA MEE',x+2.5,G+3.62,.32,'#ffffff',4,BLACK,-.52); cyl((x+5.0,-.58,G+4.0),.52,.08,mat('#f6efe0',.4,emit=.15),'y',32); [rod((x+4.75+k*.16,-.64,G+3.85),(x+4.75+k*.16+.1,-.64,G+4.3),.03,mat('#e8b030',.4)) for k in range(4)]; disc(x+5.0,G+3.78,.3,'#2456b4',-.65)
    box(x+1.6,x+5.6,-.16,-.14,G+1.15,G+1.8,mat('#e8a0c0',.7,emit=.1)); put_text('SELAMAT DATANG KE SS2',x+3.6,G+1.6,.29,'#a8203c',3.7,BLACK,-.18); put_text('GONG XI FA CAI',x+3.6,G+1.3,.22,'#a8203c',3,BLACK,-.18)
    for q in range(34): box(x+.25+q*.165,x+.38+q*.165,-.5,-.4,G-.42,G+.55,mat('#6a4632',.6))
    disc(x+.95,G+.07,.4,'#c23a34',-.53); put_text('茶',x+.95,G+.07,.46,'#fff6e6',.6,HAN,-.56); put_text('TEH KERAJAAN',x+3.6,G+.22,.42,'#f3e6d0',3.8,SERIF,-.52); put_text('王朝鮮茶',x+3.6,G-.2,.28,'#f3e6d0',2.2,HAN,-.52)
    inside(x+.25,x+5.7,'#7a5a42','#8a6a4c','#ffdca8'); glassfront(x+.3,x+5.7,'#2b2622'); [cyl((x+1+k*1.1,2.4,1.9),.16,.9,mat('#ead9b8',.7),v=16) for k in range(4)]; box(x+.6,x+5.2,3.0,3.6,.17,1.15,mat('#a57c50',.5)); poster(x+.6,.5,.7,1.3,'#d7e3e8','小杯','#7a2d2a',.45,HAN); aircon(x+.6,G+2.25); aircon(x+4.4,G+2.25)
    # 6  electrical shop: one board on top of another, boxes on the pavement
    x=30; shell(x,6,'#8f8d84',1.6,'#8a4a38'); row(x,6,2,'grille',2,.95,1.0)
    for k,(s_,c) in enumerate((('MAKIRO','#d63a44'),('DELUNA','#2f66bd'),('SORANO','#d63a44'),('KIPAZ','#d63a44'))): z=G+4.55-k*1.12; board(x+.1,x+5.9,z,z+1.06,c,-.7,'#e6e4de'); text(s_,x+3.2,z+.54,-.76,.82,mat('#efeeea',.3,emit=.12),4.0,BLACK if k%2==0 else LATIN)
    put_text('sejak 1988',x+5.2,G+1.3,.14,'#ffffff',1,LATIN,-.72)
    for q in range(60): rod((x+.05+q*.1,-.75,G+.86),(x+.14+q*.1,-.75,G+.86),.075,mat('#b79a62' if q%7 else '#8f7444',.8),6)
    board(x+.05,x+5.2,G-.45,G+.7,'#a8222e',-.5); put_text('MAJU TERANG ELEKTRIK',x+2.6,G+.34,.42,'#f6f0ee',4.8,LATIN,-.52); put_text('光明電器',x+2.6,G-.14,.42,'#e6cdd6',2.4,HAN,-.52)
    inside(x+.2,x+4.9,'#4a4f55','#8a8a84','#eef4ff'); goods(x+.5,x+4.6,4.8,.3,2.4,['#e6e8e8','#9aa0a4','#e6e8e8','#5f7f92','#c0392b'],4)
    for q in range(5): a=x+.4+q*.78; k=mat('#8f9498' if q%2 else '#e4e6e6',.3,.3); box(a,a+.66,.6,1.2,.16,1.12,k,.02); box(a,a+.66,.6,1.2,1.12,1.16,DARK); disc(a+.33,.62,.2,'#5f7f92',.59) if q%2==0 else poster(a+.12,.45,.42,.45,'#2f8fb0','','#fff',.585)
    for q in (1.3,3.7): disc(x+q,2.25,.22,'#c8262a',.3,.34); box(x+q-.02,x+q+.02,.28,.32,1.75,2.05,mat('#e8b030'))
    boxes(x+4.7,-.95,5); boxes(x+.1,-.8,2); stairs(x+5.0,x+5.8,'#2b2b29'); board(x+5.25,x+5.95,G-.42,G+.68,'#1f2c30',-.4); put_text('belon',x+5.6,G+.3,.2,'#8fd0dc',.6,FAT,-.42)
    # 7  pale green: hair studio over a 24-hour shop, with the flag out
    x=36; shell(x,6,'#c4d6a0',.8,'#474c4e'); row(x,6,2,'open',2,.95,.95)
    board(x+.1,x+5.6,G+2.4,G+4.3,'#86c878',-.6); put_text('SALUN DANDANAN RAMBUT',x+1.75,G+4.08,.18,'#4f6f4a',3,LATIN,-.62); put_text('serena',x+2.8,G+3.5,.98,'#3c4246',3.8,SERIF,-.62); put_text('hair studio',x+3.7,G+2.78,.42,'#3c4246',2.2,SERIF,-.62)
    windows(x+.6,x+5.2,G+.95,1.1,'plain'); poster(x+.9,G+1,1.5,1.0,'#e8e4de','50% OFF','#b5303c',-.06); poster(x+3.7,G+1,1.2,1.0,'#46a046','rawatan','#ffffff',-.06); aircon(x+4.9,G+1.55,-.5); blade(x+5.72,G+1.5,G+4.3,'#4fae48','#ffffff','rambut',FAT)
    board(x+.1,x+4.5,G-.42,G+.62,'#f3f1ec',-.5); box(x+.12,x+4.48,-.53,-.5,G+.42,G+.6,mat('#d8303a',.4,emit=.15)); box(x+.12,x+4.48,-.53,-.5,G-.4,G-.22,mat('#f2c21c',.4,emit=.15)); box(x+1.1,x+3.5,-.54,-.5,G-.14,G+.34,mat('#d8303a',.4,emit=.15),.02); put_text('runcit',x+1.95,G+.1,.36,'#ffffff',1.2,SOFT,-.57); put_text('24',x+2.95,G+.1,.4,'#ffffff',.6,BLACK,-.57)
    inside(x+.2,x+4.4,'#eceae4','#c9c6bc','#f2f6ff'); goods(x+.5,x+4.2,3.4,.3,2.3,['#d8303a','#f2c21c','#2f6fb0','#3f8f5a','#f2efe6','#e07a2c'],5); glassfront(x+.3,x+4.4,'#d5d5d0'); poster(x+.4,.35,1.1,1.55,'#b8242e','jimat!'); poster(x+3.1,.35,1.2,1.2,'#4a2f28','aiskrim'); flag(x+.15,G-1.12); stairs(x+4.65,x+5.75,'#6fa89a'); board(x+4.6,x+5.8,G-.45,G+.66,'#3f9a3c',-.5); put_text('serena',x+5.2,G+.22,.3,'#f4f4e8',1.05,SERIF,-.52); put_text('tingkat 1',x+5.2,G-.15,.18,'#f4f4e8',.9,LATIN,-.52)
    for q,cc in ((4.75,'#2f7a3f'),(5.3,'#4a9a86')): box(x+q,x+q+.46,-1.0,-.55,.14,1.05,mat(cc,.6,dirt=.2),.03); box(x+q-.03,x+q+.49,-1.04,-.5,1.05,1.12,mat(cc,.6),.02)
    # 8  grey: steamboat groceries, coffee upstairs, dentist's neighbour with a corner cafe sign
    x=42; shell(x,6,'#b9bab8',1.2); row(x,6,2,'plain',2,.9,1.05)
    for q in range(4): box(x+.1+q*1.45,x+1.52+q*1.45,-.62,-.5,G+3.35,G+4.75,mat('#6b5f58',.5,emit=.05),.01)
    text('KOPI',x+3,G+4.05,-.66,1.15,mat('#eef0f4',.4,emit=.25),5.0,LATIN); windows(x+.4,x+5.6,G+1.9,.95,'open'); 
    board(x+.05,x+5.95,G-.42,G+1.7,'#c4283a',-.55); box(x+1.5,x+5.93,-.58,-.55,G+.52,G+.86,mat('#1e1c1c',.5,emit=.05)); put_text('MENJUAL MAKANAN TIDAK HALAL',x+2.7,G+1.56,.14,'#ffe9c0',2.3,LATIN,-.57); put_text('KUALI EMAS MART',x+3.75,G+1.2,.44,'#f0d06a',4.2,BLACK,-.57); put_text('火鍋料 · 冷藏海產 · 各類雜貨',x+3.7,G+.69,.26,'#ffffff',4.1,HAN,-.6); put_text('FROZEN SEAFOOD · GROCERIES',x+3.7,G+.38,.17,'#ffe9c0',3.8,LATIN,-.57)
    disc(x+.8,G+1.05,.52,'#f0d06a',-.58); disc(x+.8,G+1.05,.45,'#8f1a26',-.6); put_text('金',x+.8,G+1.05,.55,'#f0d06a',.7,HAN,-.63)
    for q,cc in enumerate(('#d98a80','#e6d0b0','#c86a50','#a9bfcf','#9fb86a')): box(x+.4+q*1.1,x+1.25+q*1.1,-.58,-.55,G-.32,G+.24,mat('#f6efe4',.5,emit=.1)); [disc(x+.65+q*1.1+k*.18,G-.08+.08*(k%2),.13,cc,-.6,.02) for k in range(3)]
    inside(x+.2,x+5.8,'#d9d4c6'); goods(x+.5,x+5.4,3.2,.3,2.4,['#c0392b','#f2c21c','#e07a2c','#3f8f5a','#7fb0d0'],5); glassfront(x+.25,x+5.75,'#b9bcbc')
    for q,s_ in ((.35,'冷凍海產'),(3.95,'火鍋料')): poster(x+q,.2,1.75,1.05,'#d6467a',s_,'#fff3f6',.5,HAN); [disc(x+q+.35+k*.36,.5,.14,('#f3b9a0','#e6806a','#f6e0c8')[k%3],.48,.02) for k in range(4)]
    [poster(x+4.1+(k%4)*.38,1.45+(k//4)*.36,.33,.3,'#f2f1ec') for k in range(8)]
    # cables looped across everything
    for z,sag,y in ((G+3.9,.35,-1.25),(TOP-.2,.5,-1.3),(G+1.0,.25,-1.28)):
        for k in range(4):
            p=[(k*12+12*t/10,y,z-sag*4*(t/10)*(1-t/10)+.12*(k%2)) for t in range(11)]; [rod(p[t],p[t+1],.013,DARK,4) for t in range(10)]
    for x_,c_ in ((8,'#40515c'),(27,'#c9c6ba'),(44,'#40515c')): cyl((x_,2.4,TOP+1.2),.62,1.2,mat(c_,.5),v=28)
CLEAR=D.materials.new('clear'); CLEAR.use_nodes=True; _n=CLEAR.node_tree.nodes; _l=CLEAR.node_tree.links; _t=_n.new('ShaderNodeBsdfTransparent'); _g=_n.new('ShaderNodeBsdfGlossy'); _g.inputs['Roughness'].default_value=.03; _m=_n.new('ShaderNodeMixShader'); _m.inputs[0].default_value=.1; _l.new(_t.outputs[0],_m.inputs[1]); _l.new(_g.outputs[0],_m.inputs[2]); _l.new(_m.outputs[0],_n['Material Output'].inputs[0])

# ---------- cars, seen from the side. everyday shapes, no badges
def car(x,y,kind,color,flip=False):
    L,body,house,glass,wb=dict(
      hatch=(3.85,[(0,.28),(-.0,.62),(.08,.9),(.95,1.0),(1.45,1.02),(3.72,1.0),(3.83,.8),(3.85,.3)],[(.88,.96),(1.42,1.42),(1.75,1.5),(3.1,1.5),(3.45,1.42),(3.78,.98)],[[(1.12,1.0),(1.5,1.38),(2.2,1.43),(2.2,1.0)],[(2.28,1.0),(2.28,1.43),(3.05,1.42),(3.25,1.02)],[(3.33,1.04),(3.15,1.4),(3.35,1.36),(3.55,1.06)]],(.72,3.2)),
      sedan=(4.45,[(0,.28),(0,.6),(.1,.82),(1.15,.93),(1.6,.95),(3.7,.96),(4.36,.92),(4.44,.7),(4.45,.3)],[(1.1,.9),(1.75,1.36),(2.1,1.43),(2.95,1.43),(3.3,1.36),(3.95,.93)],[[(1.36,.95),(1.82,1.32),(2.4,1.37),(2.4,.95)],[(2.48,.95),(2.48,1.37),(2.98,1.36),(3.32,.98)],[(3.38,.99),(3.08,1.34),(3.25,1.31),(3.62,1.0)]],(.82,3.5)),
      suv=(4.4,[(0,.36),(0,.78),(.1,1.02),(1.0,1.12),(1.4,1.14),(4.22,1.12),(4.38,.9),(4.4,.38)],[(.95,1.08),(1.5,1.58),(1.85,1.67),(3.6,1.67),(3.95,1.58),(4.3,1.1)],[[(1.2,1.13),(1.58,1.54),(2.35,1.6),(2.35,1.13)],[(2.43,1.13),(2.43,1.6),(3.25,1.59),(3.4,1.15)],[(3.48,1.17),(3.33,1.57),(3.75,1.53),(3.98,1.18)]],(.82,3.52)))[kind]
    fx=(lambda p:x+L-p) if flip else (lambda p:x+p); paint=mat(color,.32,.25,coat=1); W=1.68; P=lambda pts:[(fx(a),z) for a,z in pts]
    slab(P(body),y,y+W,paint,.07); slab(P(house),y+.13,y+W-.13,paint,.09)
    for g in glass: slab(P(g),y+.1,y+.14,GLASS,.01,1); slab(P(g),y+W-.14,y+W-.1,GLASS,.01,1)
    for a,b in ((fx(.06),fx(L-.06)),): box(min(a,b),max(a,b),y+.05,y+W-.05,.2,.34,DARK,.02)
    r=.31 if kind!='suv' else .36
    for c in wb:
        cyl((fx(c),y+.1,r),r+.07,.3,DARK,'y',28); cyl((fx(c),y+.08,r),r,.24,mat('#151515',.8),'y',30); cyl((fx(c),y-.045,r),r*.66,.02,mat('#5a5d5f',.35,.8),'y',28)
        for k in range(5): t=k*2*math.pi/5+x; rod((fx(c),y-.06,r),(fx(c)+r*.6*math.cos(t),y-.06,r+r*.6*math.sin(t)),.03,STEEL,6)
        cyl((fx(c),y-.07,r),.05,.03,STEEL,'y',12)
    z=body[3][1]
    for d in (glass[0][0][0]-.02,2.24 if kind=='hatch' else 2.44 if kind=='sedan' else 2.39,glass[1][-1][0]+.02): rod((fx(d),y-.003,.4),(fx(d),y-.003,z-.03),.006,DARK,4)
    for d in (2.02,2.86) if kind!='sedan' else (2.2,3.0): box(min(fx(d),fx(d+.16)),max(fx(d),fx(d+.16)),y-.03,y+.01,z-.14,z-.11,paint,.008)
    m=fx(glass[0][0][0]+.12); box(m-.09,m+.09,y-.14,y+.06,z+.02,z+.15,paint,.03)
    a,b=fx(.02),fx(.32); box(min(a,b),max(a,b),y-.012,y+.25,z-.33,z-.19,mat('#e8edf0',.1),.02); a,b=fx(L-.03),fx(L-.2); box(min(a,b),max(a,b),y-.012,y+.25,z-.28,z-.05,mat('#a51f1c',.15),.02)

def bike(x,y,color):                                         # a kapcai
    c=mat(color,.3,coat=.6)
    for a in (0,1.2): cyl((x+a,y,.28),.28,.08,DARK,'y',26); cyl((x+a,y-.045,.28),.2,.01,STEEL,'y',20); cyl((x+a,y-.05,.28),.16,.01,DARK,'y',20)
    slab([(x+.3,.45),(x+.95,.5),(x+1.35,.62),(x+1.38,.72),(x+.75,.68),(x+.42,.72),(x+.16,1.0),(x+.1,.92)],y-.09,y+.09,c,.03); slab([(x+.6,.7),(x+1.3,.76),(x+1.32,.83),(x+.62,.8)],y-.11,y+.11,DARK,.03)
    rod((x,y,.28),(x+.18,y,1.0),.025,STEEL); rod((x+.18,y-.28,1.06),(x+.18,y+.28,1.06),.015,DARK); cyl((x+.12,y,.95),.08,.1,WHITE,'x',14); rod((x+.6,y-.1,.25),(x+1.35,y-.1,.34),.035,STEEL); box(x+1.25,x+1.6,y-.16,y+.16,.86,1.16,mat('#2c2e30',.5),.03)

# ---------- rain trees
import numpy as np; rng=np.random.default_rng(5)
def tree(x,y,h,s):
    bark=mat('#5d5145',.9,dirt=.5); base=V((x,y,0)); fork=V((x+.15*s,y,h*.36)); pts=[(base,fork,.26*s)]; ends=[]
    for k in range(6):
        a=k*1.05+x; e=fork+V((math.cos(a)*2.3*s,math.sin(a)*1.2*s,h*.27+.3*math.sin(k*2.))); pts.append((fork-V((0,0,.1)),e,.11*s)); ends.append(e)
        for q in (-.6,.6): e2=e+V((math.cos(a+q)*1.6*s,math.sin(a+q)*.8*s,h*(.04+.16*((k*7+int(q*5))%5)/5))); pts.append((e,e2,.05*s)); ends.append(e2)
    for a,b,r in pts: rod(a,b,r,bark,10)
    v=[];f=[];                                              # thousands of small leaves in loose clouds
    for e in ends:
        n=900; c=np.array(e)+np.array([0,0,.35*s]); d=rng.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1)[:,None]; p=c+d*(rng.random((n,1))**.42)*np.array([1.5,1.0,.8])*s*rng.uniform(.75,1.15)
        u=rng.normal(size=(n,3)); u/=np.linalg.norm(u,axis=1)[:,None]; w=np.cross(u,rng.normal(size=(n,3))); w/=np.linalg.norm(w,axis=1)[:,None]; z=rng.uniform(.045,.1,(n,1))
        b=len(v); q=np.stack([p-u*z,p+w*z*.55,p+u*z,p-w*z*.55],1).reshape(-1,3); v+=q.tolist(); f+=[(b+4*i,b+4*i+1,b+4*i+2,b+4*i+3) for i in range(n)]
    o=put(mesh(v,f),LEAF[int(x)%2])
LEAF=[]
for h in ('#3d5f26','#486c2b'):
    m=D.materials.new('leaf'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Base Color'].default_value=srgb(h); b.inputs['Roughness'].default_value=.5; t=n.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value=srgb('#7a9a3c'); x=n.new('ShaderNodeMixShader'); x.inputs[0].default_value=.35; l.new(b.outputs[0],x.inputs[1]); l.new(t.outputs[0],x.inputs[2]); l.new(x.outputs[0],n['Material Output'].inputs[0]); LEAF.append(m)

GROUP='shops'; box(-.2,48.2,6.5,6.6,0,3.4,mat('#2b2a28')); street()
for x,k,c,fl in ((.6,'sedan','#7d8286',0),(5.6,'hatch','#b3262a',1),(10.2,'suv','#e7e7e3',0),(15.4,'hatch','#e8772c',0),(20.2,'sedan','#1f2123',1),(28.6,'suv','#6d2020',0),(33.8,'hatch','#d9d9d4',1),(38.4,'sedan','#a7abad',0),(43.4,'hatch','#d9a62a',0)): car(x,-3.3,k,c,fl)
for x,c in ((25.2,'#b3262a'),(26.9,'#2b4f8a')): bike(x,-2.6,c)
GROUP='cars'                                                 # parked on the gallery's side
for r in (0,24):
    for x,k,c,fl in ((.7,'hatch','#dfe0dc',0),(5.4,'sedan','#8f1f22',1),(13.0,'suv','#3c4246',0),(18.4,'hatch','#7fa3b8',1)): car(x+r,-11.5,k,c,fl)
    bike(x+r-7.4 if 0 else 10.8+r,-10.9,'#1f6b4a')
GROUP='trees'
for r in (-24,0,24,48):
    tree(5+r,-4.6,8.6,1.05); tree(17.5+r,-4.4,7.6,.92)
    x=11.6+r; rod((x,-4.4,0),(x,-4.4,7.6),.06,STEEL,10); rod((x,-4.4,7.5),(x+1.5,-4.4,7.9),.035,STEEL,8); box(x+1.3,x+2,-4.5,-4.3,7.85,7.95,mat('#c9ccca',.4),.02)
GROUP='road'
tar=mat('#57585a',.8,dirt=.35); box(-30,80,-10.0-1.9,-.9,-.3,0,tar); box(-30,80,-14.3,-11.9,-.3,.13,mat('#a39d92',.85,dirt=.45)); box(-30,80,-1.0,-.1,-.3,.12,mat('#97938a',.85,dirt=.5))
for k in range(-30,80): box(k,k+.012,-14.3,-11.9,.125,.131,DARK)
for y in (-9.35,-4.0): box(-30,80,y,y+.1,0,.004,mat('#d9b13a',.7,dirt=.3))
for k in range(-30,80,3): box(k,k+1.5,-6.75,-6.65,0,.004,mat('#dedcd2',.7,dirt=.3))
cyl((9.4,-7.6,.0),.33,.012,mat('#4a4a48',.6,.4)); cyl((37,-5.8,.0),.33,.012,mat('#4a4a48',.6,.4))

# ---------- a bright KL late morning
w=D.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links; bg=n['Background']; g=n.new('ShaderNodeTexCoord'); sp=n.new('ShaderNodeSeparateXYZ'); ra=n.new('ShaderNodeValToRGB'); l.new(g.outputs['Generated'],sp.inputs[0]); l.new(sp.outputs[2],ra.inputs[0]); l.new(ra.outputs[0],bg.inputs[0])
e=ra.color_ramp.elements; e[0].position=.0; e[0].color=(.42,.40,.37,1); e[1].position=1; e[1].color=(.30,.50,.86,1); q=e.new(.5); q.color=(.42,.40,.37,1); q=e.new(.53); q.color=(.86,.90,.95,1); q=e.new(.7); q.color=(.62,.76,.95,1); bg.inputs[1].default_value=1.05
S=D.lights.new('s','SUN'); S.energy=3.0; S.angle=.05; S.color=(1,.95,.86); so=D.objects.new('s',S); sc.collection.objects.link(so); so.rotation_euler=V((.42,.62,-1.0)).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES'; cy=sc.cycles; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='METAL'; p.get_devices()
for d in p.devices: d.use=d.type=='METAL'
cy.device='GPU'; cy.samples=samples; cy.use_denoising=True; cy.max_bounces=6; cy.transparent_max_bounces=12; sc.render.film_transparent=True; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.45
def show(only):
    for g,obs in groups.items():
        for o in obs: o.visible_camera=g==only
def shoot(name,wide,high,loc,rot,ppm):
    c=D.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=max(wide,high); c.clip_end=100; o=D.objects.new('c',c); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; sc.camera=o
    sc.render.resolution_x,sc.render.resolution_y=round(wide*ppm),round(high*ppm); sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=OUT+'street-'+name+'.png'; bpy.ops.render.render(write_still=True); print('SAVED',name,sc.render.resolution_x,sc.render.resolution_y)
up=(math.pi/2,0,0); show(part)
if part=='road':                                               # car shadows come with the cars instead (outside.js)
    for o in groups['cars']: o.visible_shadow=False
    for o in groups['shops']: o.visible_shadow=max((o.matrix_world@V(c)).y for c in o.bound_box)>-1.4
if part=='shops': shoot('shops',48,13,(24,-30,6.5),up,ppm)
if part=='cars': shoot('cars',24,2,(12+0,-30,1),up,ppm)
if part=='trees': shoot('trees',24,9.6,(12,-30,4.8),up,ppm)
if part=='road': shoot('road',48,13.2,(24,-7.4,30),(0,0,0),ppm)
