# THE FURNITURE AND THE ART, in metres. bake.py reads this file; positions come from the Figma floor plan.
random.seed(7); ART=[]; _before=set(o.name for o in D.objects)
def box(c,s,m,bevel=0,rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=(0,0,rz)); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return fin(o,m)
def cyl(c,r,h,m,bevel=0,r2=None,v=None):
    bpy.ops.mesh.primitive_cone_add(vertices=v or (12 if r<.06 else 24 if r<.3 else 48),radius1=r,radius2=r if r2 is None else r2,depth=h,location=c); return fin(bpy.context.object,m,smooth=True)
def rod(a,b,r,m):
    a,b=V(a),V(b); o=cyl((a+b)/2,r,(b-a).length,m,v=5 if r<.008 else 8); o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler(); return o
def ball(c,r,m,s=(1,1,1)):
    k=(20,12) if r>.15 and s==(1,1,.9) else (10,6) if r>.03 else (6,4)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=c,segments=k[0],ring_count=k[1]); o=bpy.context.object; o.scale=s; return fin(o,m,smooth=True)
def soft(c,s,m,rz=0,rx=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=(rx,0,rz)); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    x=o.modifiers.new('b','BEVEL'); x.width=min(s)*.42; x.segments=2; x=o.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=1; return fin(o,m,smooth=True)
def torus(loc,R_,r,m,rot=(0,0,0)): bpy.ops.mesh.primitive_torus_add(location=loc,rotation=rot,major_radius=R_,minor_radius=r,major_segments=20,minor_segments=5); fin(bpy.context.object,m,smooth=True)
def picsize(img):
    for d in ('torn','art'):
        p=R+'../'+d+'/'+img.replace('.png','.webp')
        if os.path.exists(p): return d,D.images.load(p,check_existing=True).size
    raise SystemExit('missing picture '+img)
def pic(img,c,w,h,face,tilt=0,alpha=False,rough=.8,name=None,show=None):
    """a flat picture. show: what 'look closer' opens"""
    bpy.ops.mesh.primitive_plane_add(size=1,location=c); o=bpy.context.object; o.scale=(w,h,1)
    f=V(face).normalized(); x=V((0,0,1)).cross(f).normalized(); u=f.cross(x)
    o.rotation_euler=(Matrix((x,u,f)).transposed()@Matrix.Rotation(tilt,3,'Z')).to_euler(); o.data.materials.append(sheet)
    ART.append((o,dict(img=picsize(img)[0]+'/'+img.replace('.png',''),alpha=alpha,show=show))); return o
def mug(x,y,z,m=ceramic,full=True):
    cyl((x,y,z+.047),.036,.094,m,.004,r2=.042); 
    if full: cyl((x,y,z+.0935),.036,.003,coffee)
    torus((x+.047,y,z+.05),.025,.006,m,(math.pi/2,0,0))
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
# framed doodles on the partition
def frame(img,y,z,w,h,ar):
    x=PX+.09; box((x+.015,y,z),(.03,w,h),dk,.003); box((x+.028,y,z),(.01,w-.04,h-.04),sheet,0); iw=w-.2; ih=iw/ar
    if ih>h-.2: ih=h-.2; iw=ih*ar
    pic(img,(x+.036,y,z),iw,ih,(1,0,0),show=img[:-4])
for a in [('big-eye2.png',1.9,1.58,1.0,.82,679/490),('rainbow-house.png',.75,1.58,1.0,.84,585/422),('firework2.png',-.32,1.58,.8,.8,380/350),('ink-eye.png',-1.38,1.58,.94,.73,490/295)]: frame(*a)
# the two long papers, each in 4 pieces so phones can hold them
PH=1.15
for n,cx_,ar in ((1,5.35,10089/1064),(2,-7.25,9056/1064)):
    L_=PH*ar
    for i in range(4): pic(f'paper-{n}-{i}.png',(cx_-L_/2+L_*(i+.5)/4,Y-.03,1.5),L_/4,PH,(0,-1,0),show=f'paper-{n}')
    for k in (-1,1): box((cx_,Y-.035,1.5+k*PH/2),(L_+.06,.03,.03),dk)
_lay=[0]
def tp(n,side,u,z,w,tilt=0):
    '''torn paper on a wall. side: back, left, right, front, partR (drawing side), partL (art side)'''
    q=picsize(n+'.png')[1]; _lay[0]+=1; e=.006+.0035*(_lay[0]%9)
    c,f={'back':((u,Y-e,z),(0,-1,0)),'front':((u,-Y+e,z),(0,1,0)),'left':((-X+e,u,z),(1,0,0)),'right':((X-e,u,z),(-1,0,0)),'partR':((PX+.09+e*.5,u,z),(1,0,0)),'partL':((PX-.09-e,u,z),(-1,0,0))}[side]
    pic(n+'.png',c,w,w*q[1]/q[0],f,tilt=tilt,alpha=True,rough=.9)
tp('t-blue','back',4.25,2.55,1.15,.05); tp('t-pink2','back',6.5,2.5,1.5,-.04); tp('t-long','back',5.3,2.62,2.9,.012); tp('laidoodle-wordmark','back',5.3,2.62,1.75,.012)
tp('t-scrap','partR',.42,1.5,2.9,.02); tp('t-pink','partR',1.95,2.2,.62,-.06); tp('t-blue2','partR',-1.5,.72,.72,.05); tp('t-scrap2','partR',-.95,.55,.6,-.08)
tp('t-blue','left',-2.2,1.95,1.05,-.05); tp('t-pink','left',-3.7,1.6,.85,.07); tp('t-mark','left',-2.95,1.9,1.2,.03)
tp('t-pink2','back',-10.8,2.6,1.3,.05); tp('t-scrap','back',-9.9,2.6,1.2,-.03); tp('t-blue2','back',-3.1,2.55,.5,.08); tp('t-tang','back',-2.65,2.4,.3,-.1)
_lay[0]+=2; tp('t-scrap','right',1.5,1.5,2.7,.02); tp('t-blue','right',-2.6,.7,1.15,-.05); tp('t-pink','right',3.6,.6,.8,.06)
# scribble table
TX,TY,TL,TW,TH=4.0,.45,5.6,1.1,.74
box((TX,TY,TH-.02),(TL,TW,.04),ply,.006)
for sx in (-1,0,1):
    for sy in (-1,1): box((TX+sx*(TL/2-.25),TY+sy*(TW/2-.12),(TH-.04)/2),(.07,.07,TH-.04),dk,.004)
    box((TX+sx*(TL/2-.25),TY,TH-.1),(.05,TW-.2,.08),dk,.004)
box((TX,TY,TH+.002),(5.2,.8,.003),sheet,0)
mug(2.4,.82,TH,stone); mug(6.2,.05,TH,stone)
def stool(x,y,h=.45):
    cyl((x,y,h),.17,.04,dk,.012)
    for a in (.785,2.356,3.927,5.498): rod((x+.11*math.cos(a),y+.11*math.sin(a),h),(x+.17*math.cos(a),y+.17*math.sin(a),0),.017,dk)
    torus((x,y,.17),.15,.011,dk)
for x in (1.9,3.3,4.7,6.1): stool(x,1.27); stool(x,-.37)
leg=dk
def chair(x,y,rz):
    M=Matrix.Translation((x,y,0))@Matrix.Rotation(rz,4,'Z'); w=lambda *p:tuple(M@V(p)); box(w(0,0,.45),(.43,.42,.03),dk,.012,rz)
    for sx in (-1,1): rod(w(sx*.17,.17,.44),w(sx*.19,.2,0),.016,dk); rod(w(sx*.19,-.24,0),w(sx*.18,-.18,.45),.016,dk); rod(w(sx*.18,-.18,.45),w(sx*.19,-.27,.86),.016,dk)
    for z,yy in ((.8,-.255),(.66,-.23)): box(w(0,yy,z),(.38,.018,.085),dk,.008,rz)
chair(.92,.45,-math.pi/2); chair(7.08,.45,math.pi/2)
def light(kind,at,e,col,**k):
    L=D.lights.new('l',kind); L.energy=e; L.color=col; [setattr(L,a,v) for a,v in k.items() if a!='to']; o=D.objects.new('l',L); sc.collection.objects.link(o); o.location=at
    if 'to' in k: o.rotation_euler=(V(k['to'])-V(at)).to_track_quat('-Z','Y').to_euler()
WARM=(1,.74,.50)
def lampat(x,y,h=1.35):                     # a paper globe on a stand. it really lights what is around it
    cyl((x,y,.012),.12,.024,black); rod((x,y,0),(x,y,h-.1),.01,black); o=ball((x,y,h),.17,lampm,(1,1,.9)); o.visible_shadow=False; light('POINT',(x,y,h),68,WARM,shadow_soft_size=.16)
lampat(.35,-1.1); lampat(.35,2.0); lampat(8.4,2.0); lampat(-11.9,-1.5,1.2)
def pendant(x,y,h=2.2):                     # a small black shade over the bar
    rod((x,y,h+.1),(x,y,H),.005,black); cyl((x,y,h),.13,.16,black,r2=.035,v=24); cyl((x,y,h-.083),.105,.006,lampm); light('SPOT',(x,y,h-.1),70,WARM,shadow_soft_size=.08,spot_size=2.2,spot_blend=.7,to=(x,y,0))
for x in (1.9,3.1,4.3): pendant(x,-3.15)
def spot(x,y,to,e=95):                      # a gallery spotlight on the ceiling
    a=V((x,y,3.06)); d=(V(to)-a).normalized(); rod(a+V((0,0,.06)),(x,y,H),.012,black); rod(a-d*.07,a+d*.07,.042,black); o=cyl(a+d*.073,.034,.004,lampm,v=12); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); light('SPOT',tuple(a+d*.09),e,(1,.82,.62),shadow_soft_size=.04,spot_size=1.05,spot_blend=.8,to=to)
for x in (-11.2,-8.6,-6.2,-3.4,1.0,3.6,6.6,9.6): spot(x,Y-1.25,(x,Y,1.45))
for y in (3.3,1.65,.1,-1.5,-3.3): spot(X-1.6,y,(X,y,1.7),78)
# window seat, shelf, floor corner
box((-X+.28,1.6,.2),(.56,3.4,.4),lime,.004); box((-X+.29,1.6,.42),(.58,3.4,.04),ply,.006); soft((-X+.29,1.6,.48),(.52,3.2,.08),linen); soft((-X+.17,2.95,.71),(.15,.42,.4),blue_f,rz=.15); 
RX,RY=-10.3,-3.2; cyl((RX,RY,.008),1.2,.016,linen,.004,v=64); cyl((RX,RY,.29),.45,.04,dk,.012,v=64)
for a in (.5,2.6,4.7): rod((RX+.28*math.cos(a),RY+.28*math.sin(a),.28),(RX+.32*math.cos(a),RY+.32*math.sin(a),.02),.02,dk)
CU=[(.55,blue_f),(2.0,linen),(5.5,pink_f)]
for a,m in CU: soft((RX+.84*math.cos(a),RY+.84*math.sin(a),.09),(.5,.5,.15),m,rz=a)
mug(RX+.15,RY+.1,.312,stone); cyl((RX-.12,RY-.05,.4),.05,.18,stone,.02,r2=.03)
for i,(dx,dy,dz) in enumerate([(.12,.05,.5),(-.1,.08,.62),(.02,-.1,.42)]): rod((RX-.12,RY-.05,.46),(RX-.12+dx,RY-.05+dy,.4+dz),.004,dk); [ball((RX-.12+dx*t,RY-.05+dy*t+.012,.42+dz*t),.02,leaf,(1,.5,1)) for t in (.55,.7,.85,1)]
box((-X+.17,-3.45,.02),(.3,1.3,.04),dk)
for z in (.45,.88): box((-X+.17,-3.45,z),(.3,1.3,.03),dk,.004)
for y in (-4.09,-2.81): box((-X+.17,y,.45),(.3,.03,.9),dk,.004)
for z in (.04,.465):
    y=-4.03
    while y<-3.15:
        w=random.uniform(.018,.045); h=random.uniform(.2,.31); box((-X+.19,y+w/2,z+h/2),(.2,w*.94,h),random.choice([linen,sheet,stone,moss,clay,sheet]),.002); y+=w
plant(-8.1,-4.3,0,1.0,11,stone)

pine=mat('pine','#cfae80',.55,bump=14)
def easel(x,y,ang,zl,top,img,h):
    """wooden H easel. ang: where it faces, zl: ledge height, top: mast height, h: picture height"""
    q=picsize(img)[1]; f=V((math.cos(ang),math.sin(ang),0)); r_=V((-f.y,f.x,0)); w=lambda a,b,z,z0=0:V((x,y,z0+z))+r_*a+f*b
    k=top/1.6
    def bar(p,q_,ww=.045,tt=.022):
        o=box((0,0,0),(ww,tt,(q_-p).length),pine,.006); o.location=(p+q_)/2; d=(q_-p).normalized(); b_=r_ if abs(r_.dot(d))<.9 else V((0,0,1)); sx_=b_-d*b_.dot(d); sx_.normalize(); o.rotation_euler=Matrix((sx_,d.cross(sx_),d)).transposed().to_euler()
    B=lambda z:-.16*z/top                                     # leans back a little
    bz=y0[0]
    for s_ in (-1,1): bar(w(s_*.34*k,0,0,bz),w(s_*.17*k,B(top*.86),top*.86,bz))
    bar(w(0,B(.12*top)-.012,.1*top,bz),w(0,B(top)-.012,top,bz)); bar(w(0,B(top*.8)-.03,top*.8,bz),w(0,-.5*k,0,bz),.035); bar(w(-.24*k,B(top*.62)-.012,top*.62,bz),w(.24*k,B(top*.62)-.012,top*.62,bz))
    W_=h*q[0]/q[1]; L=max(.62*k,W_*.8); bar(w(-L/2,B(zl)+.045,zl,bz),w(L/2,B(zl)+.045,zl,bz),.05,.08)
    n=(f+V((0,0,.1))).normalized(); c=w(0,B(zl+h/2)+.055,zl+.025+h/2,bz); o=box((0,0,0),(W_+.03,h+.03,.014),sheet,.002); o.location=c-n*.009
    xa=V((0,0,1)).cross(n).normalized(); o.rotation_euler=Matrix((xa,n.cross(xa),n)).transposed().to_euler(); pic(img,tuple(c),W_,h,tuple(n),show=img[:-4])
y0=[0]
EASELS=[(235,150,-40,.95,1.75,'garden.png',.5),(330,235,-55,.6,1.3,'yours.png',.55),(225,330,-30,.8,1.5,'teak-table.png',.42),(330,420,-15,.5,1.15,'hopscotch.png',.45),
 (560,205,-75,.85,1.65,'brown-house2.png',.5),(715,235,-100,.6,1.35,'yours.png',.55),(590,365,-60,.5,1.1,'purple-flower.png',.48),(735,430,-110,.75,1.45,'yours.png',.5)]
for fx,fy,a,zl,tpz,im,h in EASELS: easel(*F(fx,fy),math.radians(a),zl,tpz,im,h)
box((-4.9,-Y+.24,.2),(5.0,.46,.4),ply,.006); y0[0]=.4
for x_,im,h in ((-6.6,'sleepy-eyes.png',.34),(-4.9,'yours.png',.38),(-3.3,'sunflower.png',.36)): easel(x_,-Y+.36,math.pi/2,.16,.66,im,h)
y0[0]=0
# memories: prints pegged on one steel rail hung from the ceiling, blank until chosen
RZ=2.5; rod((X-.25,-4.3,RZ),(X-.25,4.3,RZ),.012,steel)
for y in (-3.6,0,3.6): rod((X-.25,y,RZ),(X-.25,y,H),.006,steel)
_y=4.12
for i,(img,w_,h) in enumerate((('m1',1.63,1.2225),('m15',1.17,1.56),('m2',1.17,1.56),('m3',1.63,1.2225),('mv1',1.63,1.2225))):
    y=_y-w_/2; _y-=w_+.25
    box((X-.25,y,RZ-.05-h/2),(.006,w_+.08,h+.08),sheet,0); pic(img+'.png',(X-.2545,y,RZ-.05-h/2),w_,h,(-1,0,0),show=img)
    for k in (-.35,.35): box((X-.25,y+k*w_,RZ-.02),(.016,.014,.06),dk,0)
    pic('c-'+img+'.png',(X-.26-.002*i,y,RZ-.05-h-.2),1.0,340/950,(-1,0,0),tilt=(.03,-.04,.025,-.03,.04)[i],alpha=True,rough=.9)
# the long drinks bar, and a work bench behind it against the window. machines are drawn live (bar.js); here they only cast shadows
BX=3.1; box((BX,-3.19,.49),(4.3,.5,.98),dk,0); box((BX,-3.17,1.02),(4.5,.62,.05),stone,.008); box((BX,-3.19,.03),(4.32,.52,.06),black,0)
for i in range(53): box((BX-2.14+i*4.28/52,-2.93,.53),(.056,.024,.92),oakw,0)
for i in range(6):
    for k in (-1,1): box((BX+k*2.158,-2.97-i*.085,.53),(.02,.056,.92),oakw,0)
box((BX,-4.41,.44),(4.3,.48,.84),oakd,0); box((BX,-4.41,.89),(4.36,.52,.05),stone,.006)
for i in range(1,5): box((BX-2.15+i*.86,-4.168,.46),(.008,.006,.8),black,0)
for i in range(3): mug(1.15+i*.125,-3.25,1.045,[stone,pink,stone][i],False)
cyl((4.95,-3.2,1.052),.13,.014,oakw,.003); 
for a in (0,1.6,3.1,4.6): ball((4.95+.055*math.cos(a),-3.2+.055*math.sin(a),1.085),.045,mat('bun','#b0733a',.6),(1.35,.85,.55))
THINGS=[o for o in D.objects if o.name not in _before and o.type=='MESH' and o not in [a for a,_ in ART]]
# shadow stand-ins for the machines: x, y, z, size
for x,y,z,a,b,c in ((4.35,-4.41,.915,.8,.4,.46),(3.62,-4.41,.915,.17,.22,.42),(1.62,-4.45,.915,.5,.12,.42)): box((x,y,z+c/2),(a,b,c),mat('ghost-m','#8e8f90',.6),0)
