# THE ROOM, modelled in metres, and its light painted into pictures.
# usage (python with bpy 5): bake.py <samples> <size> floor|walls|things|art|outside     then: pack.py
import bpy, sys, math, random
from mathutils import Vector as V, Matrix
R=__file__.rsplit('/',1)[0]+'/'; T=R+'tex/'
samples,size,part=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; D=bpy.data
W,DP,H=20,7.5,3.4   # room size
def srgb(h): 
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
PAPER,SCRAP,RIM,BLUE,PINK,TANG='#F7EFDF','#ECE0C8','#FFFBF2','#1F35B3','#E4566A','#E8792B'
mats={}
def mat(name,color=None,rough=.6,img=None,scale=None,emit=0,alpha=False,bump=0,metal=0):
    if name in mats: return mats[name]
    m=D.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if color: b.inputs['Base Color'].default_value=srgb(color)
    if img:
        t=n.new('ShaderNodeTexImage'); t.image=D.images.load(T+img); l.new(t.outputs['Color'],b.inputs['Base Color'])
        if alpha: l.new(t.outputs['Alpha'],b.inputs['Alpha'])
        if scale:
            t.projection='BOX'; t.projection_blend=.1; c=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3
            l.new(c.outputs['Object'],mp.inputs['Vector']); l.new(mp.outputs['Vector'],t.inputs['Vector'])
    if bump:
        x=n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=bump; x.inputs['Detail'].default_value=6; bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.12
        l.new(x.outputs[0],bp.inputs['Height']); l.new(bp.outputs['Normal'],b.inputs['Normal'])
    if emit: b.inputs['Emission Color'].default_value=srgb(color); b.inputs['Emission Strength'].default_value=emit
    mats[name]=m; return m
_f=mat('floor','#8a857d',.42); oak=mat('oak','#cfa878',.45); leg=mat('leg','#cfa878',.45)
plaster=mat('plaster',PAPER,.9,bump=30); bluewall=mat('bluewall',BLUE,.85,bump=30); white=mat('white',RIM,.6)
marker=mat('marker',BLUE,.5); pink=mat('pink',PINK,.55); tang=mat('tang',TANG,.5); blue_f=mat('bluefab',BLUE,.95,bump=250); pink_f=mat('pinkfab',PINK,.95,bump=250); cream_f=mat('creamfab',SCRAP,.95,bump=250); tang_f=mat('tangfab',TANG,.95,bump=250)
ceramic=mat('ceramic',RIM,.2); dark=mat('dark','#2b2622',.5); leaf=mat('leaf','#4f7a45',.55); terra=mat('terra','#c9794f',.8); coffee=mat('coffee','#4a2c1a',.15)
def fin(o,m,bevel=0,smooth=False):
    o.data.materials.append(m)
    if bevel: x=o.modifiers.new('b','BEVEL'); x.width=bevel; x.segments=3
    if smooth or bevel: 
        for p in o.data.polygons: p.use_smooth=True
        if bevel: o.modifiers.new('n','WEIGHTED_NORMAL')
    return o
def box(c,s,m,bevel=.006,rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=(0,0,rz)); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return fin(o,m,bevel)
def cyl(c,r,h,m,bevel=0,r2=None,v=40):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h,location=c); return fin(bpy.context.object,m,bevel or .002)
def rod(a,b,r,m):
    a,b=V(a),V(b); o=cyl((a+b)/2,r,(b-a).length,m,v=16); o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler(); return o
def ball(c,r,m,s=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=c,segments=32,ring_count=20); o=bpy.context.object; o.scale=s; return fin(o,m,smooth=True)
def soft(c,s,m,rz=0,rx=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=(rx,0,rz)); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    x=o.modifiers.new('b','BEVEL'); x.width=min(s)*.42; x.segments=4; x=o.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=2; return fin(o,m,smooth=True)
def pic(img,c,w,h,face,tilt=0,alpha=False,rough=.8,name=None):
    """a flat picture. face: direction its front looks at"""
    bpy.ops.mesh.primitive_plane_add(size=1,location=c); o=bpy.context.object; o.scale=(w,h,1)
    f=V(face).normalized(); up=V((0,0,1)) if abs(f.z)<.9 else V((0,1,0)); x=up.cross(f).normalized(); u=f.cross(x)
    o.rotation_euler=(Matrix((x,u,f)).transposed()@Matrix.Rotation(tilt,3,'Z')).to_euler()
    o.data.materials.append(mat(name or 'p-'+img,rough=rough,img=img,alpha=alpha)); return o

def mug(x,y,z,m=ceramic,full=True):
    cyl((x,y,z+.047),.036,.094,m,.004,r2=.042); 
    if full: cyl((x,y,z+.0935),.036,.003,coffee)
    bpy.ops.mesh.primitive_torus_add(location=(x+.047,y,z+.05),rotation=(math.pi/2,0,0),major_radius=.025,minor_radius=.006); fin(bpy.context.object,m,smooth=True)
def pen(x,y,z,a,m):
    d=V((math.cos(a),math.sin(a),0)); p=V((x,y,z+.007)); rod(p,p+d*.105,.0065,white); rod(p+d*.105,p+d*.145,.0072,m)
def cup(x,y,z):
    cyl((x,y,z+.05),.04,.1,ceramic,.004)
    for i in range(8):
        a=i*.8; r=.02; rod((x+r*math.cos(a),y+r*math.sin(a),z+.06),(x+2.1*r*math.cos(a),y+2.1*r*math.sin(a),z+.165+.01*(i%3)),.0062,[marker,pink,tang,leaf,dark,pink,marker,tang][i])
def plant(x,y,z,s,n=13,pot=terra):
    cyl((x,y,z+.14*s),.11*s,.28*s,pot,.01,r2=.15*s); cyl((x,y,z+.275*s),.135*s,.01,coffee)
    for i in range(n):
        a=i*2.4; ln=s*random.uniform(.55,1.0); lean=random.uniform(.25,.8); b=V((x,y,z+.28*s)); d=V((math.cos(a)*lean,math.sin(a)*lean,1)).normalized(); e=b+d*ln*.75
        rod(b,e,.006*s,leaf); o=ball(e+d*.13*s,.17*s,leaf,(.52,1,.05)); o.rotation_euler=(V((d.x,d.y,.35)).to_track_quat('Y','Z')).to_euler()
def line(pts,r,m,closed=False):
    c=D.curves.new('l','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; c.use_fill_caps=True; s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for b,p in zip(s.bezier_points,pts): b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
    c.materials.append(m); o=D.objects.new('l',c); sc.collection.objects.link(o)
    for p in (pts[0],pts[-1]): ball(p,r*.995,m)
def person(x,y,rz,pose,m=marker,s=1.0,extra=None,z=0):
    """pose joints in the figure's own plane: (forward, up), metres. head is a ring that doesn't quite close"""
    M=Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(s,4); w=lambda p,side=0:M@V((p[0],-side,p[1])); r=.0215*s
    hx,hz=pose['head']; ring=[w((hx+.152*math.cos(a)*(1+.05*math.sin(2*a)),hz+.14*math.sin(a))) for a in [1.9+i*(5.86/11) for i in range(12)]]
    line(ring,r,m); line([w(p) for p in pose['body']],r,m)
    for k,side in (('armL',.05),('armR',-.05),('legL',.045),('legR',-.045)): 
        P=pose[k]; line([w(P[0])]+[w(p,side) for p in P[1:]],r*.95,m)
    if extra: extra(w)
walk=dict(head=(.05,1.42),body=[(.04,1.27),(.0,1.05),(-.02,.74)],armL=[(.02,1.13),(.17,.97),(.31,.99)],armR=[(.02,1.13),(-.13,.96),(-.21,.78)],legL=[(-.02,.74),(.17,.44),(.27,.04),(.35,.04)],legR=[(-.02,.74),(-.09,.4),(-.32,.1),(-.27,.04)])
wave=dict(head=(0,1.42),body=[(0,1.27),(.01,1.0),(0,.74)],armL=[(0,1.13),(.2,1.2),(.33,1.45)],armR=[(0,1.13),(-.16,.98),(-.2,.78)],legL=[(0,.74),(.09,.4),(.13,.035),(.2,.035)],legR=[(0,.74),(-.08,.4),(-.13,.035),(-.06,.035)])
look=dict(head=(-.02,1.42),body=[(0,1.27),(.0,1.0),(0,.74)],armL=[(0,1.12),(.13,.95),(.2,1.12),(.13,1.22)],armR=[(0,1.12),(-.12,.95),(-.03,.8)],legL=[(0,.74),(.07,.4),(.08,.035),(.15,.035)],legR=[(0,.74),(-.06,.4),(-.08,.035),(-.01,.035)])
def sit(h=.5,arm=((.2,.86),(.42,.8))): return dict(head=(.12,h+.72),body=[(.09,h+.57),(.0,h+.33),(0,h)],armL=[(.06,h+.43),*arm],armR=[(.06,h+.43),(.16,h+.22),(.36,h+.29)],legL=[(0,h),(.36,h+.03),(.4,.25),(.4,.035),(.47,.035)],legR=[(0,h),(.32,h+.03),(.31,.25),(.27,.035),(.34,.035)])
def pencil(p,m=tang): return lambda w:(rod(w(p,.05),w((p[0]+.05,p[1]+.17),.05),.013,m))
def holdmug(p): return lambda w:mug(*(w((p[0]+.05,p[1]-.05),.05)),ceramic)

# ===== laidoodle room v2: 20 x 7.5 m, art space | drawing space. figma px -> metres: x=fx/100-10, y=3.75-fy/100
F=lambda fx,fy:(fx/100-10,3.75-fy/100)
def noisy(name,cols,scale,rough,bump=.05):
    m=D.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    c=n.new('ShaderNodeTexCoord'); x=n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=scale; x.inputs['Detail'].default_value=9; x.inputs['Roughness'].default_value=.62; l.new(c.outputs['Object'],x.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.72; r.color_ramp.elements[0].color=srgb(cols[0]); r.color_ramp.elements[1].color=srgb(cols[1]); l.new(x.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color'])
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; l.new(x.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal']); mats[name]=m; return m
conc=noisy('conc',('#96918a','#aca69c'),.8,.27); lime=noisy('lime',('#e4ded2','#f1ece2'),.9,.92,.12); ceil=mat('ceil','#efebe3',.9)
ply=mat('ply','#cdb189',.5,bump=8); dk=mat('dk','#4a3223',.45,bump=20); steel=mat('steel','#a9a7a2',.3,metal=1); black=mat('black','#1d1c1b',.45)
linen=mat('linen','#ddd3c0',.95,bump=250); moss=mat('moss','#7b7d63',.95,bump=250); clay=mat('clay','#a9745a',.95,bump=250); sheet=mat('sheet','#f7f2e6',.85); stone=mat('stone','#8d887e',.7,bump=60)
glow=mat('glow','#f4f6f5',1,emit=2.6); lampm=mat('lampm','#ffe2b8',.8,emit=3)
X,Y=W/2,DP/2
box((0,0,-.05),(W,DP,.1),conc,0); box((0,Y+.1,H/2),(W+.4,.2,H),lime,0); box((X+.1,0,H/2),(.2,DP,H),lime,0); box((0,0,H+.05),(W+.4,DP+.4,.1),ceil,0)
def winwall(axis,at,lo,hi,z0,z1,a0,a1,panes):          # a wall with one black-framed window
    def b(a,b_,z,zz,m,t=.2):
        if b_-a<=0 or zz-z<=0: return
        c=((a+b_)/2,at,(z+zz)/2) if axis=='x' else (at,(a+b_)/2,(z+zz)/2); s=(b_-a,t,zz-z) if axis=='x' else (t,b_-a,zz-z); box(c,s,m,0)
    b(lo,a0,0,H,lime); b(a1,hi,0,H,lime); b(a0,a1,0,z0,lime); b(a0,a1,z1,H,lime)
    for i in range(panes+1): p=a0+(a1-a0)*i/panes; b(p-.028,p+.028,z0,z1,black,.07)
    for z in (z0,z1): b(a0,a1,z-.03,z+.03,black,.07)
winwall('x',-Y-.1,-X-.2,X+.2,1.35,2.55,-.5,6.5,9)
winwall('y',-X-.1,-Y,Y,.55,2.8,-.55,2.85,4)
for x in (-7,-3.6,-.2,3.2,6.6): box((x,0,H-.14),(.26,DP,.28),ceil,.004)      # painted concrete beams
box((3,-Y-.9,2),(9,.02,3.2),glow,0)
# the partition: stops short of the ceiling, gap at both ends
PX=-1.4; PY0,PY1=-1.65,2.05
box((PX,(PY0+PY1)/2,1.3),(.18,PY1-PY0,2.6),lime,.004)

box((8.45,-Y+.03,1.05),(1.0,.05,2.1),dk,0); box((8.05,-Y+.09,1.02),(.03,.08,.03),black,0)
SHELL=[o for o in D.objects if o.type=='MESH' and o.data.materials[0].name!='glow']
import os; exec(compile(open(R+'furniture.py').read(),'furniture.py','exec'))
g1,g2=mat('tree1','#7f9a70',.9),mat('tree2','#64805a',.9)
for i in range(40): ball((-14-random.random()*3,-4+random.random()*10,random.uniform(-.6,1.9)),random.uniform(.5,1.1),random.choice([g1,g2]))
for o in [o for o in D.objects if o.data and getattr(o.data,'materials',None) and o.data.materials[0] in (g1,g2)]:
    x=o.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=2; tx=D.textures.get('lf') or D.textures.new('lf','CLOUDS'); tx.noise_scale=.16; x=o.modifiers.new('d','DISPLACE'); x.texture=tx; x.strength=.75; x.texture_coords='GLOBAL'
# ---- soft overcast light through the windows
world=D.worlds.new('w'); sc.world=world; world.use_nodes=True; bg=world.node_tree.nodes['Background']; bg.inputs[0].default_value=(.9,.94,1,1); bg.inputs[1].default_value=1.6
def area(loc,d,sx,sy,e,col=(1,.97,.93)):
    L=D.lights.new('a','AREA'); L.energy=e; L.color=col; L.shape='RECTANGLE'; L.size=sx; L.size_y=sy; o=D.objects.new('a',L); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=V(d).to_track_quat('-Z','Z').to_euler(); o.visible_camera=False; o.visible_glossy=abs(d[2])<.9
area((3,-Y-.3,1.95),(0,1,-.25),7,1.2,330); area((-X-.3,1.15,1.7),(1,0,-.12),3.4,2.2,260); area((-5,0,H-.32),(0,0,-1),8,5,45); area((4.5,0,H-.32),(0,0,-1),9,5,55)
sc.render.engine='CYCLES'; cy=sc.cycles; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='METAL'; p.get_devices()
for d in p.devices: d.use=d.type=='METAL'
cy.device='GPU'; cy.samples=samples; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.02; cy.use_denoising=True; cy.max_bounces=7; cy.sample_clamp_indirect=4; sc.render.use_persistent_data=True
try: sc.view_settings.view_transform='Khronos PBR Neutral'
except Exception as e: print('view',e)
print('VIEW',sc.view_settings.view_transform)

sc.view_settings.exposure=.02
sc.view_settings.use_white_balance=True; sc.view_settings.white_balance_temperature=5650; sc.view_settings.white_balance_tint=6

import json,time
t0=time.time(); OUT=R+'bake/'
is_out=lambda o:o.data.materials[0].name in ('glow','tree1','tree2')
import os; os.makedirs(OUT,exist_ok=True)
def save(img,name):
    sc.render.image_settings.file_format='PNG'; img.save_render(OUT+name+'.png',scene=sc); print('SAVED',name,round(time.time()-t0,1),'s')
if part=='outside':                         # what you see through the big window: trees, painted onto one flat picture
    cam=D.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=9; co=D.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=(-10.5,1.15,1.7); co.rotation_euler=(math.pi/2,0,math.pi/2)
    sc.render.resolution_x,sc.render.resolution_y=size,size*5//9; sc.render.filepath=OUT+'outside.png'; bpy.ops.render.render(write_still=True); print('SAVED outside'); raise SystemExit
shell=SHELL
for o in shell:
    o.modifiers.clear(); o.data=o.data.copy()
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
boxes=[(o,[min(v.co[k] for v in o.data.vertices) for k in range(3)],[max(v.co[k] for v in o.data.vertices) for k in range(3)]) for o in shell]
import bmesh
def opening(p): return (p.y<-Y and -.5<=p.x<=6.5 and 1.34<p.z<2.56) or (p.x<-X and -.55<=p.y<=2.85 and .54<p.z<2.81)   # the depth of the window holes
for o in shell:                              # throw away faces nobody can ever see
    bm=bmesh.new(); bm.from_mesh(o.data); dead=[]; bar=o.data.materials[0].name=='black'
    for co,no in (((X,0,0),(1,0,0)),((-X,0,0),(1,0,0)),((0,Y,0),(0,1,0)),((0,-Y,0),(0,1,0))): bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no)
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        if bar: continue
        p=f.calc_center_median()+f.normal*.004
        if ((abs(p.x)>X or abs(p.y)>Y) and not opening(p)) or p.z<-.02 or p.z>H+.01 or any(q is not o and all(a[k]-1e-4<p[k]<b[k]+1e-4 for k in range(3)) for q,a,b in boxes): dead.append(f)
    bmesh.ops.delete(bm,geom=dead,context='FACES'); bm.to_mesh(o.data); bm.free()
floor=shell[0]; rest=[o for o in shell[1:] if len(o.data.polygons)]
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in rest]; bpy.context.view_layer.objects.active=rest[0]; bpy.ops.object.join(); room=bpy.context.object
def join(obs):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); return bpy.context.object
things=join(THINGS); bm=bmesh.new(); bm.from_mesh(things.data)                 # drop faces that touch the floor or a wall
bmesh.ops.delete(bm,geom=[f for f in bm.faces for p in [f.calc_center_median()] if (f.normal.z<-.9 and p.z<.03) or abs(p.x)>X-.004 or abs(p.y)>Y-.004],context='FACES'); bm.to_mesh(things.data); bm.free(); things.data.set_sharp_from_angle(angle=.75)
if part=='art':                                                              # only the light that falls on each picture, in an 8 x 8 grid
    out_=[]; white=D.materials.new('w8'); white.use_nodes=True; white.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.8,.8,.8,1); white.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1
    assert len(ART)<=64,len(ART)
    for k,(o,info) in enumerate(ART):
        bpy.context.view_layer.update(); me=o.data; me.materials.clear(); me.materials.append(white); u0=me.uv_layers[0]; L=me.uv_layers.new(name='bake'); u0=me.uv_layers[0]; cx0,cy0=k%8,k//8; P={}
        for l in me.loops:
            a=tuple(round(q) for q in u0.data[l.index].uv); L.data[l.index].uv=((cx0+.06+.88*a[0])/8,(cy0+.06+.88*a[1])/8); v=o.matrix_world@me.vertices[l.vertex_index].co; P[a]=[round(v.x,4),round(v.z,4),round(-v.y,4)]
        out_.append(dict(info,at=[P[(0,0)],P[(1,0)],P[(1,1)],P[(0,1)]],light=k)); me.uv_layers.remove(me.uv_layers[0])
    json.dump(out_,open(OUT+'hang.json','w'),separators=(',',':')); print('ART',len(out_)); tgt=join([o for o,_ in ART]); tgt.visible_shadow=tgt.visible_diffuse=tgt.visible_glossy=False
else:
    for o,_ in ART: D.objects.remove(o)
    tgt={'floor':floor,'walls':room,'things':things}[part]
bpy.ops.object.select_all(action='DESELECT'); tgt.select_set(True); bpy.context.view_layer.objects.active=tgt
if part!='art':
    while tgt.data.uv_layers: tgt.data.uv_layers.remove(tgt.data.uv_layers[0])
    tgt.data.uv_layers.new(name='bake')
uv=tgt.data.uv_layers['bake']
if part=='floor':
    for l in tgt.data.loops: v=tgt.data.vertices[l.vertex_index].co; uv.data[l.index].uv=((v.x+X)/W,(v.y+Y)/DP)
    w_,h_=size,size*3//8
elif part=='art': w_=h_=size
else:
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.0,island_margin=.003 if part=='walls' else .0012,area_weight=0,correct_aspect=True,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); w_=h_=size
# the shape is saved before baking, so the picture and the shape always match
m=tgt.data; m.calc_loop_triangles(); uv=m.uv_layers['bake']; pos=[];uvs=[]
for tr in m.loop_triangles:
    for li in tr.loops: v=m.vertices[m.loops[li].vertex_index].co; pos+=[round(v.x,3),round(v.z,3),round(-v.y,3)]; u=uv.data[li].uv; uvs+=[round(u[0],5),round(u[1],5)]
json.dump(dict(pos=pos,uv=uvs),open(OUT+part+'.json','w'),separators=(',',':')); print('TRIS',part,len(pos)//9)
img=D.images.new('bake',w_,h_,float_buffer=True,alpha=False)
for m in tgt.data.materials:
    n=m.node_tree.nodes; t=n.new('ShaderNodeTexImage'); t.image=img; n.active=t; t.select=True
b=sc.render.bake; b.margin=10 if part!='things' else 4; b.use_pass_glossy=False; b.use_pass_transmission=False
bpy.ops.object.bake(type='COMBINED'); save(img,part)
