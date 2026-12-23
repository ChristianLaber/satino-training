"""Room 6 'Design Studio': static parts in Blender. x right, y back (0 front .. 6 back wall), z up, metres."""
import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix
random.seed(6)
bpy.ops.wm.read_factory_settings(use_empty=True)
D=bpy.data; S=bpy.context.scene
COL=S.collection
def lin(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
def mat(name,col,rough=.7,metal=0):
    m=D.materials.get(name)
    if m: return m
    m=D.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*lin(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; return m
WHITE=mat('M_counter_white','#f6f4f0',.5); PINK=mat('M_satino_pink','#e1007d',.3); DARK=mat('M_dark_metal','#2a2a2c',.5); BLK=mat('M_black_plastic','#17181a',.4)
OAK=mat('M_oak_light','#c9a57c',.6); WAL=mat('M_walnut','#6d4a33',.5); STEEL=mat('M_steel_brushed','#b9bcc0',.35,1); PRINT=mat('M_print_panel','#fbfaf7',.7)
CURT=mat('M_curtain','#8a0f4e',.95); WPAN=mat('M_acoustic_panel','#35272f',.95); CARP=mat('M_carpet_dark','#33282e',1); FOAM=mat('M_foam','#5b5157',1); FOAM2=mat('M_foam_light','#8d8086',1)
GREY=mat('M_signpanel','#e5dbd1',.8); PAPW=mat('M_paper_white','#f7f4ee',.85); PAPP=mat('M_paper_pink','#d9458f',.7); KRAFT=mat('M_kraft','#c39a6b',.85); CONE=mat('M_cone','#3a3a3d',.6); POP=mat('M_popcorn','#f6e2a8',.9)
SC={'M_oak_light':.42,'M_walnut':.8,'M_counter_white':.4,'M_curtain':.12,'M_acoustic_panel':.12,'M_carpet_dark':.5,'M_foam':.15,'M_foam_light':.15,'M_steel_brushed':.1,'M_dark_metal':.2,'M_signpanel':2.0}
roots={}
def root(n,x=0,y=0,z=0):
    e=D.objects.new(n,None); e.location=(x,y,z); COL.objects.link(e); roots[n]=e; return e
def fin(o,m,par=None,smooth=True,uv=True):
    COL.objects.link(o) if o.name not in COL.objects else None
    o.data.materials.clear(); o.data.materials.append(m)
    if par: o.parent=par
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    if uv: boxuv(o,SC.get(m.name,.3))
    return o
def boxuv(o,s):
    me=o.data
    if not me.uv_layers: me.uv_layers.new(name='UVMap')
    u=me.uv_layers[0].data
    for p in me.polygons:
        n=p.normal; a=max(range(3),key=lambda i:abs(n[i]))
        for li in p.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co
            u[li].uv=((v.y,v.z) if a==0 else (v.x,v.z) if a==1 else (v.x,v.y)); u[li].uv/=s
def box(n,sx,sy,sz,x,y,z,m,par=None,r=.004,seg=3,rot=None): # x,y,z = centre
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
    r=min(r,sx/2.2,sy/2.2,sz/2.2)
    if r>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=seg,profile=.5,affect='EDGES')
    me=D.meshes.new(n); bm.to_mesh(me); bm.free(); o=D.objects.new(n,me); fin(o,m,par); o.location=(x,y,z)
    if rot: o.rotation_euler=rot
    # flat big faces, soft edges
    md=o.modifiers.new('wn','WEIGHTED_NORMAL'); md.keep_sharp=False
    return o
def cyl(n,r1,r2,h,x,y,z,m,par=None,seg=40,rot=None,bev=.002):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r1,radius2=r2,depth=h)
    if bev: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if any(len(f.verts)>4 for f in e.link_faces)],offset=min(bev,h/3),segments=2,affect='EDGES')
    me=D.meshes.new(n); bm.to_mesh(me); bm.free(); o=D.objects.new(n,me); fin(o,m,par); o.location=(x,y,z)
    if rot: o.rotation_euler=rot
    md=o.modifiers.new('wn','WEIGHTED_NORMAL'); return o
def lathe(n,prof,x,y,z,m,par=None,seg=40,rot=None):
    bm=bmesh.new(); vs=[]
    for i in range(seg):
        a=2*math.pi*i/seg; vs.append([bm.verts.new((r*math.cos(a),r*math.sin(a),h)) for r,h in prof])
    for i in range(seg):
        for j in range(len(prof)-1):
            q=[vs[i][j],vs[(i+1)%seg][j],vs[(i+1)%seg][j+1],vs[i][j+1]]
            try: bm.faces.new(q)
            except: pass
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=D.meshes.new(n); bm.to_mesh(me); bm.free(); o=D.objects.new(n,me); fin(o,m,par); o.location=(x,y,z)
    if rot: o.rotation_euler=rot
    return o
def plane(n,w,h,x,y,z,m,par,rot): # print / screen: uv 0..1, normal -y before rotation (faces the room front)
    me=D.meshes.new(n); me.from_pydata([(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[],[(0,1,2,3)]); u=me.uv_layers.new(name='UVMap').data
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]): u[i].uv=c
    o=D.objects.new(n,me); fin(o,m,par,smooth=False,uv=False); o.location=(x,y,z); o.rotation_euler=rot; return o
def tube(n,pts,r,m,par=None,res=8):
    cu=D.curves.new(n,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=4; cu.use_fill_caps=True
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for b,p in zip(sp.bezier_points,pts): b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
    sp.resolution_u=res; o=D.objects.new(n,cu); COL.objects.link(o)
    dg=bpy.context.evaluated_depsgraph_get(); me=D.meshes.new_from_object(o.evaluated_get(dg)); D.objects.remove(o)
    o=D.objects.new(n,me); return fin(o,m,par)


def extr(n,prof,w,x,y,z,m,par,r=.012,seg=4): # profile (y,z) pulled along x
    bm=bmesh.new(); a=[bm.verts.new((-w/2,p[0],p[1])) for p in prof]; c=[bm.verts.new((w/2,p[0],p[1])) for p in prof]; bm.faces.new(a); bm.faces.new(c[::-1])
    for i in range(len(prof)): j=(i+1)%len(prof); bm.faces.new((a[i],c[i],c[j],a[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if r: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=seg,affect='EDGES')
    me=D.meshes.new(n); bm.to_mesh(me); bm.free(); o=D.objects.new(n,me); fin(o,m,par); o.location=(x,y,z); o.modifiers.new('wn','WEIGHTED_NORMAL'); return o

BTM=mat('M_deck','#e3d2c3',.75); BTM2=mat('M_deck_b','#d3bfae',.75); BTM3=mat('M_deck_c','#eeddcf',.75); STEELD=mat('M_dark_steel','#2d2c30',.45,1); CLO=mat('M_outdoor_cloth','#e6ded6',.95); CLOP=mat('M_cloth_pink','#cf1078',.9); RUG=mat('M_rug_terrace','#d9cfc6',1); RUGB=mat('M_rug_terrace_b','#d9458f',1); CONC=mat('M_planter','#cfc8c0',.85); LETS=mat('M_letter_side','#8e0f55',.5); SOIL=mat('M_soil','#3a2c22',1); GRAS=mat('M_grass','#6d7f4a',.9); PARA=mat('M_parasol','#d20f77',.9); MBP=mat('M_mbx_pink','#e1007d',.35); CONCF=mat('M_fascia','#d8cfc8',.85); LANT=mat('M_lantern','#26252a',.5,1); TILE=mat('M_teak','#cfa988',.6)
SC.update({'M_deck':.9,'M_deck_b':.9,'M_deck_c':.9,'M_dark_steel':.2,'M_outdoor_cloth':.16,'M_cloth_pink':.16,'M_rug_terrace':.35,'M_rug_terrace_b':.35,'M_planter':.9,'M_parasol':.18,'M_fascia':1.2,'M_teak':.7})
random.seed(7)
# ---------- deck: real boards with gaps, running along x, joints offset ----------
E=root('OBJ_deck'); 
box('TER_slab',8.2,6.2,.06,4,3.05,-.075,DARK,E,0)
for i in range(40):
    y=.075+i*.150; cut=[0]+([2.7+(i%3)*.9] if i%2 else [1.6+(i%4)*.6,5.6+(i%3)*.5])+[8.1]
    for a,b_ in zip(cut,cut[1:]):
        o=box(f'TER_board_{i}_{a:.1f}',b_-a-.008,.138,.028,(a+b_)/2,y,-.014,random.choice([BTM,BTM,BTM2,BTM3]),E,.0035,2)
        du=random.random()*7; dv=random.random()*7
        for l in o.data.uv_layers[0].data: l.uv.x+=du+(a+b_)/2/.9; l.uv.y+=dv
me=D.meshes.new('TER_proxy'); me.from_pydata([(0,0,.0004),(8.1,0,.0004),(8.1,6.0,.0004),(0,6.0,.0004)],[],[(0,1,2,3)]); fin(D.objects.new('TER_proxy',me),BTM,E,smooth=False)
box('TER_fascia_f',8.12,.05,.30,4.04,-.028,-.18,CONCF,E,.004); box('TER_fascia_r',.05,6.1,.30,8.10,3.03,-.18,CONCF,E,.004); box('TER_edge_f',8.12,.045,.018,4.04,-.026,-.022,PINK,E,.003)
# ---------- railing: posts, handrail, clamps (the glass is live) ----------
R_=root('OBJ_rail')
xs=[.06,2.05,4.03,6.02,8.00]; ys=[.10,2.05,4.00,5.95]
for x in xs: box(f'RAL_pb_{x}',.045,.045,1.03,x,5.95,.515,STEELD,R_,.004); box(f'RAL_fb_{x}',.11,.11,.012,x,5.95,.006,STEELD,R_,.003)
for y in ys[:-1]: box(f'RAL_pl_{y}',.045,.045,1.03,.06,y,.515,STEELD,R_,.004); box(f'RAL_fl_{y}',.11,.11,.012,.06,y,.006,STEELD,R_,.003)
box('RAL_hb',8.0,.075,.032,4.03,5.95,1.045,TILE,R_,.010,4); box('RAL_hl',.075,5.90,.032,.06,3.0,1.045,TILE,R_,.010,4)
for a,b_ in zip(xs,xs[1:]):
    for q in(.18,.86):
        for s,x in((1,a),(-1,b_)): box(f'RAL_cl_{x}_{q}_{s}',.045,.024,.05,x+s*.040,5.95,q,STEEL,R_,.004)
    box(f'GLS_b_{a}',b_-a-.13,.010,.86,(a+b_)/2,5.95,.53,PRINT,R_,.002)
for a,b_ in zip(ys,ys[1:]):
    for q in(.18,.86):
        for s,y in((1,a),(-1,b_)): box(f'RAL_cm_{y}_{q}_{s}',.024,.045,.05,.06,y+s*.040,q,STEEL,R_,.004)
    box(f'GLS_l_{a}',.010,b_-a-.13,.86,.06,(a+b_)/2,.53,PRINT,R_,.002)
# ---------- sign: steel frame with channel letters ----------
N=root('OBJ_sign'); NX=3.05; NY=5.70
for x in(1.45,3.05,4.65): box(f'SIG_post_{x}',.06,.06,3.42,x,NY+.10,1.71,STEELD,N,.004); box(f'SIG_foot_{x}',.16,.22,.014,x,NY+.10,.007,STEELD,N,.003); tube(f'SIG_brace_{x}',[(x,NY+.12,1.35),(x,NY+.22,1.05)],.011,STEELD,N,2)
for z in(1.72,2.16,2.52,2.96): box(f'SIG_rail_{z}',3.36,.03,.03,NX,NY+.055,z,STEELD,N,.003)
box('SIG_box',.30,.10,.20,4.40,NY+.03,1.42,DARK,N,.006); tube('SIG_cable',[(4.40,NY+.03,1.52),(4.42,NY+.05,1.62),(4.3,NY+.05,1.70)],.006,BLK,N)
fnt=D.fonts.load('/home/claude/r7/'+('rh.otf' if __import__('os').path.exists('/home/claude/r7/rh.otf') else 'rh.ttf'))
def word(n,t,size):
    cu=D.curves.new(n,'FONT'); cu.body=t; cu.font=fnt; cu.size=size; cu.resolution_u=5; cu.fill_mode='FRONT'; o=D.objects.new(n,cu); COL.objects.link(o); dg=bpy.context.evaluated_depsgraph_get(); me=D.meshes.new_from_object(o.evaluated_get(dg)); D.objects.remove(o); return me
def letters(n,t,x,z,size,depth=.075): # face looks to the front (-y)
    me=word(n,t,size); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004); bmesh.ops.dissolve_limit(bm,angle_limit=.01,verts=bm.verts,edges=bm.edges)
    bmesh.ops.triangulate(bm,faces=bm.faces); face=bm.copy()
    ex=bmesh.ops.extrude_face_region(bm,geom=bm.faces[:]); vs=[v for v in ex['geom'] if isinstance(v,bmesh.types.BMVert)]; bmesh.ops.translate(bm,verts=vs,vec=(0,0,-depth)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    for f in [f for f in bm.faces if f.normal.z>.9]: bm.faces.remove(f)
    rot=Matrix.Rotation(math.pi/2,4,'X'); mn=min(v.co.x for v in face.verts); mx=max(v.co.x for v in face.verts)
    for b2,nm,m,off in((bm,n.replace('LTR','LTS'),LETS,0),(face,n,PRINT,-.001)):
        bmesh.ops.transform(b2,matrix=rot,verts=b2.verts); mm=D.meshes.new(nm); b2.to_mesh(mm); b2.free(); o=D.objects.new(nm,mm); fin(o,m,N,smooth=False); o.location=(x,NY+off,z)
    return mn,mx
SZ=.60
def width(t): me=word('w',t,SZ); xs_=[v.co.x for v in me.vertices]; return min(xs_),max(xs_)
W1=width('Hygiene that'); W2=width('feels good.'); print('sign widths',W1,W2)
def line(words,t,z,n0):
    a,b_=width(t); x0=NX-(a+b_)/2; pre=''
    for k,w in enumerate(words):
        full=width(pre+w)[1]; me=word('q',w,SZ); wx=max(v.co.x for v in me.vertices); letters(f'LTR_{n0+k}',w,x0+full-wx,z,SZ); pre+=w+' '
line(['Hygiene','that'],'Hygiene that',2.46,0); line(['feels','good.'],'feels good.',1.78,2)
# ---------- string lights: posts and cables (bulbs are live) ----------
Q=root('OBJ_string'); 
for n,(x,y) in enumerate([(.10,.14),(.10,5.90),(7.96,5.92)]): cyl(f'STR_post_{n}',.022,.026,2.95,x,y,1.475,STEELD,Q,24); cyl(f'STR_foot_{n}',.07,.075,.02,x,y,.01,STEELD,Q,32); lathe(f'STR_cap_{n}',[(0,0),(.026,0),(.026,.012),(.012,.030),(0,.032)],x,y,2.95,STEELD,Q,24)
# ---------- mailbox from the lobby (appended below) and the standing desk ----------
W=root('OBJ_pult',3.02,1.50,0); W.rotation_euler=(0,0,.10)
box('PUL_top',.98,.60,.034,0,0,.985,TILE,W,.008,4); box('PUL_edge',.90,.012,.045,0,-.255,.945,TILE,W,.003)
for sx in(-1,1):
    for sy in(-1,1): cyl(f'PUL_leg_{sx}_{sy}',.014,.022,.97,sx*.42,sy*.24,.485,STEELD,W,24,(math.radians(-3)*sy*-1,math.radians(3)*sx*-1,0))
    box(f'PUL_str_{sx}',.018,.46,.022,sx*.435,0,.30,STEELD,W,.004)
box('PUL_shelf',.84,.40,.016,0,0,.315,TILE,W,.004)
for i,(m,h) in enumerate([(PAPW,.022),(PAPP,.030),(KRAFT,.026)]): box(f'PUL_book_{i}',.26,.19,h,-.18,.0,.323+.013+i*.028,m,W,.003,2,(0,0,.1-.12*i))
cyl('PUL_cup',.038,.034,.095,.40,.17,1.050,WHITE,W,40,None,.003); 
for i,(a,c) in enumerate([(.4,PINK),(2.4,OAK),(4.4,DARK)]): cyl(f'PUL_pen_{i}',.0040,.0040,.155,.40+.014*math.cos(a),.17+.014*math.sin(a),1.095,c,W,10,(math.sin(a)*-.12,math.cos(a)*.12,0),0)
box('PUL_mat',.56,.40,.004,-.08,-.02,1.004,mat('M_blotter','#5a5257',.8),W,.0015)
# ---------- lounge ----------
def pillow(n,sx,sy,sz,x,y,z,m,par,rot=None,p=3.2,puff=.16): # soft cushion: superellipsoid with a seam
    U,V_=48,28; vs=[]; fs=[]; sg=lambda a,e: math.copysign(abs(a)**e,a)
    for j in range(V_+1):
        t=-math.pi/2+math.pi*j/V_
        for i in range(U):
            u=2*math.pi*i/U; e=2/p; cx=sg(math.cos(t),.55)*sg(math.cos(u),e); cy=sg(math.cos(t),.55)*sg(math.sin(u),e); h=sg(math.sin(t),.75)*(1-puff*max(abs(cx),abs(cy))**3)
            w=1+.012*math.sin(u*5+t*3)*math.cos(t); vs.append((cx*sx/2*w,cy*sy/2*w,h*sz/2))
    for j in range(V_):
        for i in range(U): a=j*U+i; b_=j*U+(i+1)%U; fs.append((a,b_,b_+U,a+U))
    me=D.meshes.new(n); me.from_pydata(vs,[],fs); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=D.objects.new(n,me); fin(o,m,par); o.location=(x,y,z)
    if rot: o.rotation_euler=rot
    return o
def sofa(n,w,seats,par):
    d=.86; box(n+'_frame',w,d,.045,0,0,.165,TILE,par,.010,4)
    for sx in(-1,1):
        for sy in(-1,1): box(f'{n}_leg_{sx}_{sy}',.05,.05,.145,sx*(w/2-.07),sy*(d/2-.07),.0725,TILE,par,.006)
        box(f'{n}_arm_{sx}',.055,d,.34,sx*(w/2-.0275),0,.355,TILE,par,.012,4)
    for k in range(3): box(f'{n}_slat_{k}',w-.10,.022,.075,0,d/2-.02,.30+k*.115,TILE,par,.005)
    sw=(w-.13)/seats
    for i in range(seats):
        x=-(w-.13)/2+sw*(i+.5); pillow(f'{n}_seat_{i}',sw-.008,d-.10,.20,x,-.025,.285,CLO,par,None,7,.10); pillow(f'{n}_back_{i}',sw-.02,.50,.21,x,d/2-.165,.585,CLO,par,(math.radians(78),0,0),6,.22)
L1=root('OBJ_sofa_a',5.62,4.55,0); sofa('SOA',2.05,2,L1); L2=root('OBJ_sofa_b',7.28,2.95,0); L2.rotation_euler=(0,0,-math.pi/2); sofa('SOB',1.62,2,L2)
pillow('CUP_0',.44,.44,.17,-.66,.02,.60,CLOP,L1,(math.radians(64),.10,.12),4,.35); pillow('CUP_1',.40,.40,.16,.64,.05,.585,CLOP,L1,(math.radians(66),-.16,-.10),4,.35); pillow('CUP_2',.42,.42,.16,.45,.04,.59,CLOP,L2,(math.radians(65),-.12,-.05),4,.35)
box('RUG_body',3.0,2.3,.012,5.75,3.10,.006,RUG,None,.004); 
for s in(-1,1): box(f'RUG_b1_{s}',2.9,.05,.0135,5.75,3.10+s*1.06,.0068,RUGB,None,.002); box(f'RUG_b2_{s}',.05,2.068,.0135,5.75+s*1.42,3.10,.0068,RUGB,None,.002)
T_=root('OBJ_lounge',5.55,3.05,0); box('LOU_top',1.62,.84,.035,0,0,.415,TILE,T_,.012,4)
for sx in(-1,1):
    for sy in(-1,1): cyl(f'LOU_leg_{sx}_{sy}',.016,.024,.40,sx*.70,sy*.32,.20,STEELD,T_,24,(math.radians(-5)*sy*-1,math.radians(5)*sx*-1,0))
# ---------- closed parasol, planter, lanterns ----------
U=root('OBJ_parasol',7.42,5.28,0); lathe('PAR_base',[(0,0),(.27,0),(.28,.008),(.28,.055),(.26,.070),(.05,.080),(.035,.10),(.035,.26),(0,.26)],0,0,0,CONC,U,64); cyl('PAR_pole',.021,.021,2.62,0,0,1.36,STEELD,U,28)
def folds():
    N_=120; Z=40; vs=[]; fs=[]
    for j in range(Z+1):
        t=j/Z; z=1.02+1.52*t; r=.150*(1-t)**.62+.022; r*=1-.30*math.exp(-((t-.40)/.05)**2)
        for i in range(N_):
            a=2*math.pi*i/N_; f=1+.22*(1-t*.7)*abs(math.sin(a*4+.5*math.sin(t*4)))-.10; vs.append((r*f*math.cos(a+.25*t),r*f*math.sin(a+.25*t),z+(-.035*abs(math.sin(a*4)) if j==0 else 0)))
    for j in range(Z):
        for i in range(N_): a=j*N_+i; b_=j*N_+(i+1)%N_; fs.append((a,b_,b_+N_,a+N_))
    me=D.meshes.new('PAR_cloth'); me.from_pydata(vs,[],fs); o=D.objects.new('PAR_cloth',me); fin(o,PARA,U)
folds(); lathe('PAR_tie',[(.128,1.605),(.136,1.61),(.136,1.645),(.128,1.65)],0,0,0,PAPW,U,48); lathe('PAR_tip',[(0,2.54),(.022,2.54),(.026,2.56),(.018,2.62),(.010,2.70),(0,2.72)],0,0,0,TILE,U,24)
G=root('OBJ_planter',.92,5.42,0); box('PLA_body',1.36,.50,.52,0,0,.26,CONC,G,.012,4); box('PLA_soil',1.28,.42,.02,0,0,.512,SOIL,G,0)
def grass(n,x,y,num,h0,sp):
    vs=[]; fs=[]
    for k in range(num):
        a=random.random()*6.283; r=random.random()**.5*.05; h=h0*random.uniform(.65,1.05); lean=sp*random.uniform(.2,1); w=.0045; ca,sa=math.cos(a),math.sin(a); b0=len(vs); S_=7
        for q in range(S_+1):
            t=q/S_; d_=r+lean*t*t; z=.52+h*(t-.28*lean*t**3); ww=w*(1-t**2.2)+.0006; px,py=x+ca*d_,y+sa*d_; vs+= [(px-sa*ww,py+ca*ww,z),(px+sa*ww,py-ca*ww,z)]
        for q in range(S_): i=b0+q*2; fs.append((i,i+1,i+3,i+2))
    me=D.meshes.new(n); me.from_pydata(vs,[],fs); o=D.objects.new(n,me); fin(o,GRAS,G)
for k,(x,h,sp) in enumerate([(-.46,.62,.30),(-.06,.78,.34),(.38,.60,.30)]): grass(f'PLA_grass_{k}',x,random.uniform(-.05,.05),150,h,sp)
for k,(x,y,h) in enumerate([(4.42,.86,.34),(4.70,1.10,.25)]):
    g=root(f'OBJ_lantern_{k}',x,y,0); w=.17 if k==0 else .15
    box(f'LAN_base_{k}',w,w,.018,0,0,.009,LANT,g,.003); box(f'LAN_roof_{k}',w,w,.016,0,0,h-.008,LANT,g,.003); lathe(f'LAN_cap_{k}',[(.045,h),(.040,h+.016),(.012,h+.030),(0,h+.030)],0,0,0,LANT,g,24)
    for sx in(-1,1):
        for sy in(-1,1): box(f'LAN_p_{k}_{sx}_{sy}',.011,.011,h-.03,sx*(w/2-.0055),sy*(w/2-.0055),h/2,LANT,g,.002)
    tube(f'LAN_h_{k}',[(-.03,0,h+.026),(0,0,h+.085),(.03,0,h+.026)],.0032,LANT,g); cyl(f'LAN_candle_{k}',.030,.030,h*.42,0,0,.018+h*.21,PAPW,g,32,None,.003)
# ---------- the mailbox of the lobby ----------
pre=set(D.objects); bpy.ops.import_scene.gltf(filepath='/home/claude/r7/lobby_dq.glb'); new=[o for o in D.objects if o not in pre]
mb=next(o for o in new if o.name.startswith('OBJ_mailbox'))
def kids(o):
    r=[o]
    for c in o.children: r+=kids(c)
    return r
keep=set(kids(mb)); bpy.context.view_layer.update(); mw=mb.matrix_world.copy(); mb.parent=None; mb.matrix_world=mw
for o in new:
    if o not in keep: D.objects.remove(o)
bpy.context.view_layer.update(); vs=[o.matrix_world@v.co for o in keep if o.type=='MESH' for v in o.data.vertices]; mn=[min(v[i] for v in vs) for i in range(3)]; mx=[max(v[i] for v in vs) for i in range(3)]; print('mailbox',mn,mx)
MB=root('OBJ_post',1.72,1.72,0); MB.rotation_euler=(0,0,.22); mb.parent=MB; mb.location=mb.location-Vector(((mn[0]+mx[0])/2,(mn[1]+mx[1])/2,mn[2]))
for o in keep:
    if o.type=='MESH':
        print(o.name,[m.name for m in o.data.materials])
        while len(o.data.uv_layers)>1: o.data.uv_layers.remove(o.data.uv_layers[-1])
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/r7/room.blend')
print('objects',len([o for o in D.objects if o.type=='MESH']),'verts',sum(len(o.data.vertices) for o in D.objects if o.type=='MESH'))
