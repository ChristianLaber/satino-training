"""Room 6 'Design Studio': static parts in Blender. x right, y back (0 front .. 6 back wall), z up, metres."""
import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix
random.seed(6)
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


CORK=mat('M_cork','#d8b68c',.95); STEELD=mat('M_dark_steel','#3a3c40',.45,1); LAM=mat('M_laminate','#f3f1ec',.45); CLOTH=mat('M_seat_pink','#c2126f',.85); GLS=mat('M_smoke','#1b1c20',.12); CONC=mat('M_planter','#cfc8c0',.8)
SC.update({'M_cork':.6,'M_dark_steel':.2,'M_laminate':.6,'M_seat_pink':.18})
def extr(n,prof,w,x,y,z,m,par,r=.012,seg=4): # profile (y,z) pulled along x
    bm=bmesh.new(); a=[bm.verts.new((-w/2,p[0],p[1])) for p in prof]; c=[bm.verts.new((w/2,p[0],p[1])) for p in prof]; bm.faces.new(a); bm.faces.new(c[::-1])
    for i in range(len(prof)): j=(i+1)%len(prof); bm.faces.new((a[i],c[i],c[j],a[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if r: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=seg,affect='EDGES')
    me=D.meshes.new(n); bm.to_mesh(me); bm.free(); o=D.objects.new(n,me); fin(o,m,par); o.location=(x,y,z); o.modifiers.new('wn','WEIGHTED_NORMAL'); return o
def castor(n,x,y,par,z=0):
    cyl(n+'_w1',.032,.032,.018,x-.014,y,z+.032,BLK,par,28,(0,math.pi/2,0),.004); cyl(n+'_w2',.032,.032,.018,x+.014,y,z+.032,BLK,par,28,(0,math.pi/2,0),.004); cyl(n+'_s',.012,.012,.05,x,y,z+.07,STEELD,par,20); box(n+'_f',.05,.05,.012,x,y,z+.066,STEELD,par,.004)

# ---------- 1 briefing wall: pin board on the left wall ----------
B=root('OBJ_briefing'); BY,BZ,BW,BH=2.35,1.62,3.20,1.72
box('BRF_cork',.022,BW,BH,.016,BY,BZ,CORK,B,.002)
for s in(-1,1):
    box(f'BRF_frame_h{s}',.045,BW+.09,.045,.0225,BY,BZ+s*(BH/2+.0225),OAK,B,.005); box(f'BRF_frame_v{s}',.045,.045,BH,.0225,BY+s*(BW/2+.0225),BZ,OAK,B,.005)
box('BRF_tray',.09,1.2,.014,.045,BY,BZ-BH/2-.052,OAK,B,.004)
for i,(c,l) in enumerate([(PINK,.13),(DARK,.13),(WHITE,.12)]): cyl(f'BRF_pen_{i}',.008,.008,l,.055,BY-.3+i*.17,BZ-BH/2-.037,c,B,16,(math.pi/2,0,.1*i))

# ---------- 2 drafting table, centre ----------
K=root('OBJ_desk',3.75,2.95,0); A=.35
tp=root('DSK_tilt',0,0,.98); tp.parent=K; tp.rotation_euler=(A,0,0)
box('DSK_top',2.10,1.26,.030,0,0,0,LAM,tp,.006,4); box('DSK_core',2.08,1.24,.016,0,0,-.022,OAK,tp,.003)
box('DSK_ledge',2.10,.05,.018,0,-.655,.006,OAK,tp,.004); box('DSK_ledge_lip',2.10,.010,.030,0,-.676,.014,OAK,tp,.003)
for s in(-1,1):
    box(f'DSK_rail_{s}',.045,.80,.035,s*.80,0,-.05,STEELD,tp,.005)
    box(f'DSK_foot_{s}',.06,.96,.035,s*.80,0,.045,STEELD,K,.008); box(f'DSK_post_{s}',.055,.085,.62,s*.80,.03,.37,STEELD,K,.008); box(f'DSK_post2_{s}',.040,.060,.36,s*.80,.03,.77,STEEL,K,.006)
    cyl(f'DSK_hinge_{s}',.040,.040,.05,s*.80,.03,.925,STEELD,K,36,(0,math.pi/2,0),.004); cyl(f'DSK_knob_{s}',.026,.030,.03,s*.845,.03,.925,PINK,K,32,(0,math.pi/2,0),.004)
    for t in(-1,1): cyl(f'DSK_pad_{s}_{t}',.024,.028,.028,s*.80,t*.44,.014,BLK,K,24)
box('DSK_cross',1.56,.03,.07,0,.03,.24,STEELD,K,.006); box('DSK_footrest',1.56,.05,.02,0,-.30,.16,OAK,K,.006)
for s in(-1,1): box(f'DSK_fr_arm_{s}',.03,.36,.02,s*.78,-.13,.145,STEELD,K,.004)
# architect lamp clamped to the upper right corner
lp=root('DSK_lamp',1.02,.56,1.17); lp.parent=K
box('DSK_clamp',.05,.06,.07,0,0,-.02,DARK,lp,.006); cyl('DSK_lpost',.010,.010,.09,0,0,.055,STEEL,lp,24)
Q0,Q1,Q2=(0,0,.09),(.16,.10,.55),(-.40,-.16,.80)
for off in(-.013,.013):
    tube(f'DSK_la1_{off}',[(Q0[0],Q0[1]+off,Q0[2]),(Q1[0],Q1[1]+off,Q1[2])],.0055,STEEL,lp,2); tube(f'DSK_la2_{off}',[(Q1[0],Q1[1]+off,Q1[2]),(Q2[0],Q2[1]+off,Q2[2])],.0055,STEEL,lp,2)
for k,p in enumerate((Q0,Q1,Q2)): cyl(f'DSK_lj_{k}',.016,.016,.04,*p,DARK,lp,28,(math.pi/2,0,0))
lathe('DSK_lshade',[(.020,.085),(.034,.080),(.044,.060),(.052,.030),(.105,-.060),(.104,-.063),(.048,.026),(.036,.058),(.020,.074)],Q2[0]-.035,Q2[1]-.01,Q2[2]-.075,PINK,lp,56,(.10,.12,0))
lathe('DSK_lbulb',[(0,-.045),(.022,-.036),(.031,-.012),(.026,.012),(.014,.03),(0,.03)],Q2[0]-.040,Q2[1]-.013,Q2[2]-.095,mat('M_bulb','#fff3df',.5),lp,28)
tube('DSK_lcable',[(0,.02,.05),(.05,.05,.25),(.18,.13,.50),(.0,.03,.72),(Q2[0]+.02,Q2[1]+.02,Q2[2]-.02)],.003,BLK,lp,10)
# ruler, triangle and pencils on the ledge
box('DSK_ruler',.52,.032,.003,-.62,-.612,.018,STEEL,tp,.0008,1)
for i,c in enumerate([PINK,OAK,DARK]): cyl(f'DSK_pencil_{i}',.0042,.0042,.17,.45+i*.03,-.632+.004*i,.022,c,tp,8,(0,math.pi/2,.02*i),0)
# stool: turned foot, gas spring, ring, upholstered seat
Z=root('OBJ_stool',3.35,1.62,0)
lathe('STL_foot',[(0,.022),(.03,.022),(.18,.016),(.215,.010),(.218,.004),(.214,0),(0,0)],0,0,0,DARK,Z,64); lathe('STL_post',[(.026,.02),(.026,.34),(.017,.345),(.017,.60),(.045,.615),(0,.62)],0,0,0,STEEL,Z,40)
lathe('STL_ring',[(.150+.010*math.cos(t*math.pi/6),.24+.010*math.sin(t*math.pi/6)) for t in range(13)],0,0,0,STEEL,Z,56)
for a in range(3): tube(f'STL_spoke_{a}',[(.026*math.cos(a*2.094),.026*math.sin(a*2.094),.24),(.15*math.cos(a*2.094),.15*math.sin(a*2.094),.24)],.006,STEEL,Z,2)
lathe('STL_seat',[(0,.615),(.170,.615),(.186,.622),(.192,.640),(.190,.662),(.178,.682),(.150,.694),(.09,.699),(0,.700)],0,0,0,CLOTH,Z,72); lathe('STL_pipe',[(.189+.004*math.cos(t*math.pi/4),.640+.004*math.sin(t*math.pi/4)) for t in range(9)],0,0,0,PAPP,Z,72)
# drawer unit on castors, right of the table: the stack of question sheets lies on it
U=root('OBJ_unit',5.28,3.05,0); 
box('DSK_unit',.52,.50,.56,0,0,.375,WHITE,U,.008,4); box('DSK_unit_top',.54,.52,.022,0,0,.666,OAK,U,.006,3)
for i in range(3): box(f'DSK_drawer_{i}',.488,.014,.168,0,-.252,.190+i*.178,WHITE,U,.004); box(f'DSK_grip_{i}',.14,.018,.010,0,-.264,.252+i*.178,STEEL,U,.003)
for i,(a,b_) in enumerate([(-1,-1),(1,-1),(-1,1),(1,1)]): castor(f'DSK_castor_{i}',a*.21,b_*.20,U)

# ---------- 2b poster wall ----------
G=root('OBJ_poster'); PX,PZ,PW,PH=3.36,1.66,3.72,2.48
box('PST_panel',PW+.14,.030,PH+.14,PX,5.984,PZ,GREY,G,.006); 
for s in(-1,1): box(f'PST_rail_{s}',PW+.18,.034,.028,PX,5.975,PZ+s*(PH/2+.084),STEELD,G,.004)

# ---------- 3 large-format printer ----------
P=root('OBJ_printer',6.42,1.72,0); W=1.78
extr('PRT_body',[(-.30,.86),(.27,.86),(.30,.90),(.30,1.16),(.24,1.225),(.02,1.235),(-.12,1.20),(-.29,1.06),(-.315,1.00),(-.315,.90)],W-.30,0,0,0,WHITE,P,.012)
for s in(-1,1): extr(f'PRT_cheek_{s}',[(-.32,.85),(.28,.85),(.315,.90),(.315,1.18),(.25,1.250),(.02,1.262),(-.13,1.225),(-.31,1.075),(-.335,1.00),(-.335,.90)],.17,s*(W/2-.085),0,0,WHITE,P,.016)
extr('PRT_window',[(-.115,1.1995),(-.272,1.0745),(-.270,1.0840),(-.120,1.2085)],W-.42,0,0,0,GLS,P,.002,2)
box('PRT_stripe',W-.004,.655,.012,0,-.008,.868,PINK,P,.003); box('PRT_slot',W-.40,.022,.022,0,-.3165,.955,BLK,P,.003); box('PRT_lip',W-.38,.060,.010,0,-.335,.930,STEELD,P,.003)
lathe('PRT_roll',[(0,-.62),(.055,-.62),(.055,.62),(0,.62)],0,.12,1.295,PAPW,P,48,(0,math.pi/2,0))
for s in(-1,1): box(f'PRT_rollarm_{s}',.026,.13,.13,s*.665,.12,1.275,DARK,P,.010); lathe(f'PRT_rollcap_{s}',[(0,-.014),(.066,-.014),(.070,-.008),(.070,.008),(.066,.014),(0,.014)],s*.633,.12,1.295,DARK,P,48,(0,math.pi/2,0))
extr('PRT_panel',[(-.115,0),(.115,0),(.115,.012),(.095,.105),(.075,.112),(-.112,.026)],.26,W/2-.16,-.115,1.215,BLK,P,.006); 
plane('PRT_display',.205,.150,W/2-.16,-.1245,1.2885,PRINT,P,(-math.pi/2+math.atan2(.086,.187),0,0))
for i in range(4): cyl(f'PRT_btn_{i}',.009,.009,.006,-W/2+.05+i*.030,-.262,1.121,PINK if i==0 else DARK,P,24,(.70,0,0),.001)
for s in(-1,1):
    box(f'PRT_leg_{s}',.055,.14,.74,s*.70,.02,.485,STEELD,P,.008); box(f'PRT_foot_{s}',.06,.70,.045,s*.70,-.02,.115,STEELD,P,.010)
    for t in(-1,1): castor(f'PRT_cst_{s}_{t}',s*.70,-.02+t*.31,P,.0)
box('PRT_cross',1.38,.03,.10,0,.05,.30,STEELD,P,.006)
# ink cartridges in the left cheek, a spare roll below
for i,c in enumerate([PINK,mat('M_ink_c','#1c9ad6',.4),mat('M_ink_y','#f2c500',.4),DARK]): box(f'PRT_ink_{i}',.026,.008,.055,-W/2+.040+i*.031,-.3385,.955,c,P,.002)
for i in range(2): lathe(f'PRT_spare_{i}',[(.022,-.55),(.052,-.55),(.052,.55),(.022,.55),(.022,-.55)],0,.02+i*.12,.200 if i==0 else .200,[PAPW,PAPP][i],P,40,(0,math.pi/2,0))

# ---------- material corner, back left ----------
H=root('OBJ_shelf'); X0=.70
for k,z in enumerate((1.02,1.46,1.90)):
    box(f'SHF_board_{k}',1.20,.30,.030,X0,5.845,z,OAK,H,.004)
    for s in(-1,1): box(f'SHF_br_{k}_{s}',.018,.24,.05,X0+s*.42,5.87,z-.04,STEELD,H,.003)
x=X0-.55
for i,(w,h,m) in enumerate([(.045,.25,PAPP),(.03,.23,WHITE),(.055,.26,KRAFT),(.028,.22,PAPW),(.05,.25,DARK),(.035,.235,PAPP)]): box(f'SHF_book_{i}',w,.19,h,x+w/2,5.86,1.035+h/2,m,H,.003,2); x+=w+.002
box('SHF_box_a',.30,.22,.16,X0+.34,5.85,1.115,KRAFT,H,.004); box('SHF_box_lid',.312,.232,.045,X0+.34,5.85,1.180,KRAFT,H,.004); plane('SHF_box_tag',.10,.05,X0+.34,5.7395,1.10,PAPW,H,(0,0,0))
for i,c in enumerate(['#c6a977','#00762b','#fea400','#86003b','#00b5b5']): # colour samples of the product lines
    lathe(f'SHF_pot_{i}',[(0,0),(.042,0),(.045,.004),(.045,.092),(.048,.094),(.048,.104),(.043,.106),(0,.106)],X0-.46+i*.135,5.85,1.475,mat(f'M_pot{i}',c,.45),H,40)
for i,c in enumerate(['#e1007d','#f24996','#fa82b9','#ffb4d7','#ffd7eb']): box(f'SHF_card_{i}',.12,.006,.19,X0-.40+i*.135,5.83,2.008,mat(f'M_tint{i}',c,.7),H,.001,1,(-.16,0,0))
bn=root('SHF_bin',1.60,5.52,0); bn.parent=H
lathe('SHF_bin_body',[(0,.0),(.150,0),(.158,.006),(.172,.46),(.176,.465),(.172,.47),(.166,.462),(.152,.02),(0,.02)],0,0,0,CONC,bn,56)
for i,(a,t,l,m) in enumerate([(0,.10,.98,PAPW),(1.3,.12,.90,PAPP),(2.5,.09,1.04,PAPW),(3.8,.13,.86,KRAFT),(5.0,.10,.95,PAPW)]):
    o=lathe(f'SHF_roll_{i}',[(.020,0),(.036,0),(.036,l),(.020,l),(.020,l-.12)],.075*math.cos(a),.075*math.sin(a),.03,m,bn,32); o.rotation_euler=(-math.sin(a)*t,math.cos(a)*t,0)
# chapter panel, left wall
C=root('OBJ_chapter6'); box('CH6_frame',.028,1.26,.78,.016,4.92,1.72,PINK,C,.006); plane('CH6_print',1.19,.71,.0315,4.92,1.72,PRINT,C,(0,0,math.pi/2))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/r6/room.blend')
print('objects',len([o for o in D.objects if o.type=='MESH']),'verts',sum(len(o.data.vertices) for o in D.objects if o.type=='MESH'))
