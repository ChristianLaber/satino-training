"""Room 5 'The Story of Hygiene': static parts in Blender. x right, y back (0 front .. 6 back wall), z up, metres."""
import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix
random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/r5/show.glb')
D=bpy.data; S=bpy.context.scene
def kids(o):
    r=[o]
    for c in o.children: r+=kids(c)
    return r
for n in ['OBJ_chapter4','OBJ_counter','OBJ_lounge','OBJ_maptable','OBJ_services']:
    for o in kids(D.objects[n]): D.objects.remove(o)
for o in D.objects:
    if o.type=='MESH':
        while len(o.data.uv_layers)>1: o.data.uv_layers.remove(o.data.uv_layers[-1])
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

# ---------- 1 cinema niche: left wall, front half (y .12 .. 3.42) ----------
C=root('OBJ_cinema'); Y0,Y1=.12,3.42; YC=(Y0+Y1)/2
for i in range(3): # fabric covered acoustic panels with joints
    w=(Y1-Y0)/3; box(f'CIN_panel_{i}',.045,w-.006,2.93,.0225,Y0+w*(i+.5),1.475,WPAN,C,.012,4)
box('CIN_frame',.05,2.46,1.42,.075,YC,1.70,BLK,C,.008)
plane('CIN_display',2.36,1.3275,.1015,YC,1.70,PRINT,C,(0,0,math.pi/2))
box('CIN_led',.012,2.30,.008,.052,YC,.985,PINK,C,.002)
def curtain(n,ya,yb,ph):
    N=150; Z=26; vs=[]; fs=[]
    for j in range(Z+1):
        t=j/Z; z=.012+2.83*t
        for i in range(N+1):
            s=i/N; f=2*math.pi*(s*6.5+ph)
            amp=.046*(1-.28*t)+.006*math.sin(j*.35+i*.05)
            d=math.sin(f+.22*math.sin(t*3+ph)); d=math.copysign(abs(d)**.8,d)
            y=ya+(yb-ya)*s+.016*math.cos(f)*(1-.5*t)+.008*math.sin(t*5+s*9+ph)
            vs.append((.128+amp*d,y,z))
    for j in range(Z):
        for i in range(N): a=j*(N+1)+i; fs.append((a,a+1,a+N+2,a+N+1))
    me=D.meshes.new(n); me.from_pydata(vs,[],fs); o=D.objects.new(n,me); fin(o,CURT,C)
    u=me.uv_layers[0].data; q=[(i/N*1.35,j/Z*2.83) for j in range(Z+1) for i in range(N+1)]
    for l in me.loops: u[l.index].uv=(q[l.vertex_index][0]/.12,q[l.vertex_index][1]/.12)
    return o
curtain('CIN_curtain_l',Y0+.02,.60,.1); curtain('CIN_curtain_r',2.94,Y1-.02,.63)
tube('CIN_rail',[(.128,Y0-.03,2.865),(.128,YC,2.865),(.128,Y1+.03,2.865)],.012,STEEL,C)
for y in (Y0-.04,Y1+.04): lathe(f'CIN_knob_{y:.1f}',[(0,-.022),(.016,-.016),(.022,0),(.016,.016),(0,.022)],.128,y,2.865,STEEL,C,20)
CX=3.45
box('CIN_carpet',CX-.02,Y1-Y0,.014,(CX+.02)/2,YC,.007,CARP,C,.005)
box('CIN_edge_x',CX-.02,.022,.016,(CX+.02)/2,Y1+.011,.008,PINK,C,.004); box('CIN_edge_y',.022,Y1-Y0+.022,.016,CX+.011,YC+.011,.008,PINK,C,.004)
# side table with popcorn between the two seats
lathe('CIN_table_foot',[(0,.014),(.13,.014),(.135,.02),(.12,.028),(.014,.034),(.014,.45),(0,.45)],2.36,YC,0,DARK,C)
lathe('CIN_table_top',[(0,.45),(.165,.45),(.172,.457),(.172,.468),(.165,.475),(0,.475)],2.36,YC,0,WAL,C,56)
def bucket():
    x,y,z=2.345,YC+.02,.476
    lathe('CIN_bucket',[(0,0),(.047,0),(.05,.002),(.068,.15),(.071,.153),(.068,.156),(.064,.152),(.05,.02),(0,.02)],x,y,z,PAPW,C,48)
    bm=bmesh.new()
    for i in range(70):
        a=random.random()*6.283; r=.055*math.sqrt(random.random()); h=.150+.03*(1-(r/.06)**2)+random.uniform(-.008,.01)
        for k in range(4):
            t=bmesh.ops.create_icosphere(bm,subdivisions=1,radius=random.uniform(.006,.0095)); o=Vector((x+r*math.cos(a)+random.uniform(-.007,.007),y+r*math.sin(a)+random.uniform(-.007,.007),z+h+random.uniform(-.005,.006)))
            bmesh.ops.translate(bm,verts=t['verts'],vec=o)
    me=D.meshes.new('CIN_popcorn'); bm.to_mesh(me); bm.free(); fin(D.objects.new('CIN_popcorn',me),POP,C)
bucket()

# ---------- 2 sound studio: back wall left ----------
T=root('OBJ_studio'); SX,SY=1.72,5.24
for i in range(7): # pyramid-wedge foam tiles, turned alternately
    for j in range(3):
        x=.62+i*.37; z=1.42+j*.37; w=.36; vert=(i+j)%2
        bm=bmesh.new(); N=5
        for k in range(N):
            a=-w/2+w*k/N; b=a+w/N; c=(a+b)/2
            P=[(a,0,-w/2),(b,0,-w/2),(c,-.052,-w/2),(a,0,w/2),(b,0,w/2),(c,-.052,w/2)]
            P=[(p[0],p[1]-.012,p[2]) for p in P]
            if vert: P=[(p[2],p[1],-p[0]) for p in P]
            v=[bm.verts.new(p) for p in P]
            for f in [(0,2,5,3),(2,1,4,5),(0,1,2),(3,5,4)]: bm.faces.new([v[q] for q in f])
        t=bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,.014,w),verts=t['verts']); bmesh.ops.translate(bm,vec=(0,-.007,0),verts=t['verts'])
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=D.meshes.new('STU_foam'); bm.to_mesh(me); bm.free(); o=D.objects.new(f'STU_foam_{i}_{j}',me); fin(o,FOAM if vert else FOAM2,T,smooth=False); o.location=(x,5.999,z)
box('STU_top',2.35,.92,.045,SX,SY,.74,WAL,T,.008,4)
for s in (-1,1): box(f'STU_side_{s}',.045,.82,.717,SX+s*1.12,SY,.3585,WAL,T,.006)
box('STU_modesty',2.19,.02,.42,SX,SY+.33,.5,BLK,T,.003)
box('STU_shelf',.62,.26,.018,SX,SY+.29,.90,WAL,T,.004) # monitor riser
for s in (-1,1): box(f'STU_riser_{s}',.018,.24,.13,SX+s*.29,SY+.29,.828,WAL,T,.003)
box('STU_mon_foot',.26,.18,.012,SX,SY+.29,.915,BLK,T,.005); box('STU_mon_neck',.05,.02,.20,SX,SY+.33,1.0,BLK,T,.006)
box('STU_mon_body',1.12,.035,.665,SX,SY+.30,1.375,BLK,T,.01,4); plane('STU_display',1.09,.613,SX,SY+.2815,1.378,PRINT,T,(0,0,0))
for s in (-1,1): # studio monitors on foam wedges, turned in
    g=root(f'STU_spk_{s}',SX+s*.86,SY+.24,.7625); g.parent=T; g.rotation_euler=(0,0,-s*.28)
    box(f'STU_spkfoam_{s}',.25,.27,.035,0,0,.0175,FOAM,g,.004); box(f'STU_spkbox_{s}',.245,.28,.40,0,0,.236,BLK,g,.014,5)
    rr=(math.pi/2,0,0)
    lathe(f'STU_woof_ring_{s}',[(.082,0),(.096,0),(.099,.004),(.096,.009),(.084,.009),(.082,0)],0,-.14,.165,DARK,g,48,rr)
    lathe(f'STU_woof_{s}',[(.083,.004),(.078,.0085),(.070,.006),(.030,-.022),(.026,-.02),(.018,-.013),(0,-.010)],0,-.14,.165,CONE,g,48,rr)
    lathe(f'STU_tweet_{s}',[(.052,0),(.054,.004),(.047,.004),(.020,-.012),(.017,-.006),(.009,-.001),(0,.0005)],0,-.14,.335,CONE,g,40,rr)
    box(f'STU_spkled_{s}',.022,.004,.004,0,-.141,.063,PINK,g,.001)
# console body: wedge with walnut cheeks; the controls on it are live
g=root('STU_console',SX,SY-.13,.7625); g.parent=T; W,DD=1.34,.56
def wedge(n,w,m,x,h0=.055,h1=.150,d=DD,r=.006):
    bm=bmesh.new(); y0,y1=-d/2,d/2; P=[(y0,0),(y1,0),(y1,h1),(y1-.03,h1+.004),(y0+.012,h0+.004),(y0,h0-.004)]
    a=[bm.verts.new((-w/2,p[0],p[1])) for p in P]; b=[bm.verts.new((w/2,p[0],p[1])) for p in P]; bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(len(P)): j=(i+1)%len(P); bm.faces.new((a[i],b[i],b[j],a[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=3,affect='EDGES'); me=D.meshes.new(n); bm.to_mesh(me); bm.free(); o=D.objects.new(n,me); fin(o,m,g); o.location=(x,0,0); o.modifiers.new('wn','WEIGHTED_NORMAL'); return o
wedge('STU_console_body',W-.05,DARK,0); 
for s in (-1,1): wedge(f'STU_cheek_{s}',.028,WAL,s*(W/2-.012),.068,.166,DD+.02,.007)
# microphone on a boom arm, right of the console
mb=root('STU_mic',SX+1.02,SY-.18,.7625); mb.parent=T
lathe('STU_mic_clamp',[(0,0),(.034,0),(.036,.006),(.034,.03),(.016,.036),(.014,.10),(0,.10)],0,0,0,DARK,mb,32)
P0,P1,P2=(0,0,.09),(.10,.10,.50),(-.24,-.08,.63)
for off in (-.011,.011):
    tube(f'STU_arm1_{off}',[(P0[0]+off,P0[1],P0[2]),(P1[0]+off,P1[1],P1[2])],.0065,BLK,mb,2); tube(f'STU_arm2_{off}',[(P1[0],P1[1]+off,P1[2]),(P2[0],P2[1]+off,P2[2])],.0065,BLK,mb,2)
for k,p in enumerate((P0,P1,P2)): cyl(f'STU_joint_{k}',.017,.017,.04,*p,DARK,mb,28,(0,math.pi/2,0))
mm=(-.27,-.095,.545)
lathe('STU_mic_body',[(0,-.085),(.021,-.083),(.024,-.078),(.024,.0),(.022,.004),(0,.004)],*mm,STEEL,mb,40); lathe('STU_mic_grille',[(.0225,.004),(.0265,.010),(.0265,.055),(.022,.068),(.012,.076),(0,.078)],*mm,CONE,mb,40)
lathe('STU_mic_ring',[(.043,-.012),(.046,-.010),(.046,.006),(.043,.008),(.041,-.002),(.043,-.012)],mm[0],mm[1],mm[2]-.03,BLK,mb,48)
for a in range(4): tube(f'STU_mic_band_{a}',[(mm[0]+.043*math.cos(a*1.571),mm[1]+.043*math.sin(a*1.571),mm[2]-.03),(mm[0]+.024*math.cos(a*1.571+.4),mm[1]+.024*math.sin(a*1.571+.4),mm[2]-.045)],.0016,BLK,mb,2)
tube('STU_mic_hang',[(mm[0]+.0,mm[1]+.045,mm[2]-.03),(mm[0]+.005,mm[1]+.05,mm[2]+.04),(P2[0],P2[1],P2[2])],.004,BLK,mb,6)
tube('STU_cable',[(mm[0],mm[1],mm[2]-.085),(mm[0]+.06,mm[1]+.06,mm[2]-.12),(P1[0]+.03,P1[1]+.02,P1[2]-.12),(.03,.03,.12),(.05,.10,.004)],.0032,BLK,mb,10)
# headphones lying on the desk, notebook, mug
hp=root('STU_phones',SX-.92,SY-.23,.7625); hp.parent=T; hp.rotation_euler=(0,0,.5)
for s in (-1,1): lathe(f'STU_cup_{s}',[(0,0),(.036,0),(.042,.006),(.042,.022),(.037,.030),(.02,.031),(0,.026)],s*.075,0,.044,BLK,hp,40,(0,s*1.25,0))
tube('STU_band',[(-.088,0,.055),(-.092,.09,.06),(0,.165,.05),(.092,.09,.06),(.088,0,.055)],.0075,BLK,hp,16)
box('STU_onair_box',.82,.085,.29,SX,5.93,1.985,BLK,T,.012,4); plane('STU_onair_face',.785,.255,SX,5.8865,1.985,PRINT,T,(0,0,0))

# chapter panel on the left wall behind the studio corner
H=root('OBJ_chapter5'); box('CH5_frame',.028,1.50,.86,.016,4.72,1.72,PINK,H,.006); plane('CH5_print',1.42,.78,.0315,4.72,1.72,PRINT,H,(0,0,math.pi/2))

# ---------- 3 light table, centre ----------
L=root('OBJ_lighttable',4.80,3.10,0); LW,LD=2.30,1.06
box('LT_body',LW-.10,LD-.10,.68,0,0,.44,WHITE,L,.012,4); box('LT_plinth',LW-.22,LD-.22,.10,0,0,.05,DARK,L,.004)
for i in range(4): # flat file drawers for the originals
    for k in range(2):
        x=(-.5+k)*(LW-.16)/2; box(f'LT_drawer_{i}_{k}',(LW-.16)/2-.016,.016,.128,x,-(LD-.10)/2-.004,.200+i*.146,WHITE,L,.004); box(f'LT_grip_{i}_{k}',.16,.022,.012,x,-(LD-.10)/2-.018,.243+i*.146,STEEL,L,.004)
box('LT_stripe',LW-.095,LD-.095,.014,0,0,.785,PINK,L,.003); box('LT_top',LW,LD,.035,0,0,.812,WHITE,L,.010,4)
box('LT_frame',1.30,.90,.010,0,0,.832,BLK,L,.003)
plane('LT_glass',1.26,.86,0,0,.8375,PRINT,L,(-math.pi/2,0,0))

# ---------- 4 sign wall ----------
G=root('OBJ_signs'); GX=4.86
box('SGN_panel',3.0,.04,2.06,GX,5.978,1.74,GREY,G,.008)
SGN=[(GX-.72+1.44*(i%2),2.42-.655*(i//2)) for i in range(6)]
for i,(x,z) in enumerate(SGN): box(f'SGN_box_{i+1}',1.34,.115,.54,x,5.90,z,BLK,G,.014,4); plane(f'SGN_face_{i+1}',1.285,.485,x,5.8415,z,PRINT,G,(0,0,0))
PX,PY=GX,5.02
box('SGN_desk',.98,.40,.90,PX,PY,.47,WHITE,G,.014,4); box('SGN_desk_plinth',.92,.34,.04,PX,PY,.02,DARK,G,.004); box('SGN_desk_stripe',.984,.404,.03,PX,PY,.80,PINK,G,.004); box('SGN_desk_top',1.04,.46,.035,PX,PY,.937,OAK,G,.010,4)
for s in (-1,1): lathe(f'SGN_btn_base_{s}',[(0,0),(.105,0),(.112,.006),(.108,.020),(.094,.026),(.090,.020),(0,.020)],PX+s*.24,PY-.01,.9545,DARK,G,56)
# light track above sign wall and studio
box('TRK_track',5.6,.035,.03,3.75,5.42,2.90,DARK,None,.004)
for k,(x,tx,tz) in enumerate([(1.35,1.4,.8),(2.35,2.1,.8),(3.7,4.1,1.9),(4.86,4.86,1.8),(6.0,5.6,1.9)]):
    box(f'TRK_arm_{k}',.014,.014,.07,x,5.42,2.85,DARK,None,.003); d=Vector((tx-x,.55 if k>1 else -.1,tz-2.8)).normalized(); q=d.to_track_quat('Z','Y')
    o=lathe(f'TRK_spot_{k}',[(0,-.06),(.030,-.058),(.034,-.05),(.034,.055),(.031,.06),(.028,.045),(0,.04)],x,5.42,2.79,DARK,None,32); o.rotation_euler=q.to_euler()

# ---------- 5 proof desk, front right ----------
P=root('OBJ_proof',6.62,1.12,0); PW,PD=1.72,.92
box('PRF_top',PW,PD,.04,0,0,.755,OAK,P,.010,4)
for sx in(-1,1):
    for sy in(-1,1): cyl(f'PRF_leg_{sx}_{sy}',.018,.027,.735,sx*(PW/2-.09),sy*(PD/2-.09),.3675,WHITE,P,28,(math.radians(-5)*sy*-1,math.radians(5)*sx*-1,0))
for sy in(-1,1): box(f'PRF_apron_{sy}',PW-.24,.022,.07,0,sy*(PD/2-.10),.70,OAK,P,.003)
box('PRF_mat',.92,.66,.004,-.08,-.02,.777,mat('M_blotter','#5a5257',.8),P,.0015)
lp=root('PRF_lamp',-.60,.30,.775); lp.parent=P
lathe('PRF_lamp_base',[(0,0),(.082,0),(.086,.004),(.084,.014),(.02,.020),(.012,.026),(0,.026)],0,0,0,DARK,lp,48)
A0,A1,A2=(0,0,.02),(-.10,.03,.36),(.20,-.10,.53)
tube('PRF_lamp_a1',[A0,A1],.0065,STEEL,lp,2); tube('PRF_lamp_a2',[A1,A2],.0065,STEEL,lp,2)
for k,p in enumerate((A1,A2)): cyl(f'PRF_lamp_j{k}',.013,.013,.03,*p,DARK,lp,24,(math.pi/2,0,.3))
o=lathe('PRF_lamp_shade',[(.018,.07),(.026,.066),(.034,.045),(.085,-.055),(.0835,-.056),(.030,.043),(.018,.06)],A2[0]+.03,A2[1]-.012,A2[2]-.055,PINK,lp,48,(.12,-.22,0))
o=lathe('PRF_lamp_bulb',[(0,-.03),(.018,-.024),(.026,-.006),(.022,.014),(.012,.03),(0,.03)],A2[0]+.033,A2[1]-.014,A2[2]-.075,mat('M_bulb','#fff3df',.5),lp,24)
bk=root('PRF_books',.60,.20,.775); bk.parent=P; z=0
for i,(w,d,h,m,a) in enumerate([(.30,.225,.030,PAPP,.05),(.285,.21,.022,PAPW,-.08),(.26,.19,.026,KRAFT,.12)]):
    box(f'PRF_book_{i}',w,d,h,0,0,z+h/2,m,bk,.003,2,(0,0,a)); z+=h+.0005
sh=root('PRF_sheets',.60,-.17,.775); sh.parent=P
for i in range(7): box(f'PRF_sheet_{i}',.21,.297,.0011,random.uniform(-.006,.006),random.uniform(-.006,.006),.0007+i*.0013,PAPW,sh,0,1,(0,0,random.uniform(-.06,.06)))
cu=root('PRF_cup',-.68,-.18,.775); cu.parent=P
lathe('PRF_cup_body',[(0,0),(.036,0),(.039,.004),(.039,.098),(.0365,.10),(.034,.096),(.034,.008),(0,.008)],0,0,0,WHITE,cu,40)
for i,(a,c) in enumerate([(.3,PINK),(2.0,OAK),(3.6,DARK),(5.0,OAK)]):
    o=cyl(f'PRF_pencil_{i}',.0036,.0036,.165,.018*math.cos(a),.018*math.sin(a),.09,c,cu,8,(math.sin(a)*-.13,math.cos(a)*.13,0),0)
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/r5/room.blend')
print('objects',len([o for o in D.objects if o.type=='MESH']),'verts',sum(len(o.data.vertices) for o in D.objects if o.type=='MESH'))
