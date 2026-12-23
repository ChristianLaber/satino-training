import bpy,sys,math,time,os
import numpy as np
from mathutils import Vector
RES=int(sys.argv[1]); SPP=int(sys.argv[2]); OUT='/home/claude/r7/'
bpy.ops.wm.open_mainfile(filepath=OUT+'room.blend'); S=bpy.context.scene; D=bpy.data
import addon_utils; addon_utils.enable('cycles',default_set=True)
LIVE=('GLS_','LTR_')
occ=[]
for f,pos,rot,h in [('plant.glb',(.62,3.95),0,1.30)]: # live models: only their shadows go into the bake
    if not os.path.exists(OUT+f): continue
    pre=set(D.objects); bpy.ops.import_scene.gltf(filepath=OUT+f); new=[o for o in D.objects if o not in pre]
    e=D.objects.new('OCC',None); S.collection.objects.link(e)
    for o in new:
        if o.parent is None: o.parent=e
    bpy.context.view_layer.update(); vs=[o.matrix_world@v.co for o in new if o.type=='MESH' for v in o.data.vertices]
    mn=Vector([min(v[i] for v in vs) for i in range(3)]); mx=Vector([max(v[i] for v in vs) for i in range(3)]); k=h/(mx.z-mn.z); c=(mn+mx)/2
    e.scale=(k,k,k); r={'chair.glb':-math.pi/2,'stool.glb':math.pi,'plant.glb':0}[f]
    e.rotation_euler=(0,0,r); off=Vector((c.x*k,c.y*k,0)); off.rotate(e.rotation_euler); e.location=(pos[0]-off.x,pos[1]-off.y,-mn.z*k)
    occ+=[o for o in new if o.type=='MESH']
BOARDS=[o for o in S.objects if o.type=='MESH' and o.name.startswith('TER_board')] # the boards share the light of one plane
for o in BOARDS: o.hide_render=True
meshes=[o for o in S.objects if o.type=='MESH' and o not in occ and o not in BOARDS and not o.name.startswith(LIVE)]
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    if o.data.users>1: o.data=o.data.copy()
    u=o.data.uv_layers; u[0].active_render=True; n=u.new(name='lightmap'); u.active=n
W={'TER_proxy':1.75,'TER_slab':.15,'TER_fascia':.45,'TER_edge':.4,'RAL_h':.8,'RAL_p':.45,'RAL_f':.4,'RAL_c':.3,'SIG_':.45,'LTS_':.55,'STR_':.4,'PUL_top':1.5,'PUL_mat':1.3,'PUL_leg':.5,'SOA_seat':1.35,'SOA_back':1.35,'SOB_seat':1.35,'SOB_back':1.35,'CUP':1.4,'SOA':.8,'SOB':.8,'RUG_body':1.0,'LOU_top':1.4,'PAR_cloth':.9,'PLA_grass':.22,'PLA_body':.9,'LAN':.45,'MBX':1.0,'MBX_body':1.3}
def wt(n):
    k=[q for q in W if n.startswith(q)]; return W[max(k,key=len)] if k else .8
KEEPX=('PUL_','SO','CUP','PAR_','MBX_','PLA_grass','LTS_')
# faces nobody can see (backs, undersides, left sides) get no room on the map and are removed on export
for o in meshes:
    me=o.data; nm=o.matrix_world.to_3x3().normalized(); hid=me.attributes.new('hid','BOOLEAN','FACE')
    for p in me.polygons:
        n=nm@p.normal; h=(n.y>.8 or n.z<-.8 or (n.x<-.8 and not o.name.startswith(KEEPX)))
        if o.name.startswith(('PLA_grass','CUP','SOA_back','SOB_back','SOA_seat','SOB_seat','PAR_','MBX_','LAN_h')): h=False
        hid.data[p.index].value=h
    lm=me.uv_layers['lightmap'].data
    if 'curtain' in o.name:
        a=me.uv_layers[0].data
        for i in range(len(a)): lm[i].uv=a[i].uv*.01
    p0=[p.index for p in me.polygons if hid.data[p.index].value]; o['nh']=len(p0)
bpy.context.tool_settings.use_uv_select_sync=False if hasattr(bpy.context.tool_settings,'use_uv_select_sync') else False
def sel(objs,vis=True):
    bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.mode!='OBJECT' else None
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True); h=o.data.attributes['hid']
        for v in o.data.vertices: v.select=False
        for e in o.data.edges: e.select=False
        for p in o.data.polygons: p.select=not h.data[p.index].value
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.context.tool_settings.mesh_select_mode=(False,False,True)
sel([o for o in meshes if 'curtain' not in o.name])
bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0,area_weight=0,correct_aspect=True,scale_to_bounds=False)
sel(meshes); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
for o in meshes:
    k=wt(o.name); u=o.data.uv_layers['lightmap'].data
    for d in u: d.uv=d.uv*k
sel(meshes); bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=.0020,shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
for o in meshes:
    h=o.data.attributes['hid']; u=o.data.uv_layers['lightmap'].data
    for p in o.data.polygons:
        if h.data[p.index].value:
            for l in p.loop_indices: u[l].uv=(-1,-1)
print('packed',flush=True)
if os.path.exists(OUT+'uv.npz') and len(sys.argv)>4: # second light: exactly the same layout
    Z=np.load(OUT+'uv.npz')
    for o in meshes: o.data.uv_layers['lightmap'].data.foreach_set('uv',Z[o.name])
else:
    Z={}
    for o in meshes: a_=np.zeros(len(o.data.loops)*2,np.float32); o.data.uv_layers['lightmap'].data.foreach_get('uv',a_); Z[o.name]=a_
    np.savez(OUT+'uv.npz',**Z)
P_=D.objects['TER_proxy'].data; pu=[P_.uv_layers['lightmap'].data[i].uv.copy() for i in range(4)]; ax=(pu[1]-pu[0])/8.1; ay=(pu[3]-pu[0])/6.0; print('deck uv',ax.length*8.1,ay.length*6)
for o in BOARDS:
    l=o.data.uv_layers.new(name='lightmap').data; mw=o.matrix_world
    for lp_ in o.data.loops:
        v=mw@o.data.vertices[lp_.vertex_index].co; l[lp_.index].uv=pu[0]+ax*min(8.09,max(.01,v.x))+ay*min(5.99,max(.01,v.y))
if RES<100: sys.exit()
def L(name,kind,loc,tgt,e,col,**k):
    l=D.lights.new(name,kind); l.energy=e; l.color=col
    for a,v in k.items(): setattr(l,a,v)
    o=D.objects.new(name,l); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); return o
WARM=(1,.80,.60); NEU=(1,.90,.79)

MODE=sys.argv[3]
w=D.worlds.new('W'); S.world=w; bg=w.node_tree.nodes['Background']
CAND=[(4.42,.86,.17),(4.70,1.10,.12)]
if MODE=='dusk':
    bg.inputs[0].default_value=(.74,.52,.72,1); bg.inputs[1].default_value=.62
    L('sun','SUN',(0,0,9),(9.5,1.6,2.6),2.7,(1,.56,.34),angle=math.radians(3.5))
    L('sky','AREA',(4,3,7),(4,3,0),260,(.80,.62,.95),shape='RECTANGLE',size=9,size_y=7)
    for x,y,z in CAND: L('c','POINT',(x,y,z+.05),(0,0,0),3.2,(1,.55,.22),shadow_soft_size=.02)
else:
    bg.inputs[0].default_value=(.16,.20,.46,1); bg.inputs[1].default_value=.16
    L('moon','SUN',(0,0,9),(3.0,5.0,0),.16,(.60,.72,1),angle=math.radians(2))
    for x,y,z in CAND: L('c','POINT',(x,y,z+.05),(0,0,0),7,(1,.55,.22),shadow_soft_size=.02)
    # bulbs of the two string lights (the same curve as in the game)
    def curve(p,q,sag,n): return [(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t-4*sag*t*(1-t)-.07) for t in [(i+.5)/n for i in range(n)]]
    for p in curve((.10,.14,2.93),(.10,5.90,2.93),.42,12)+curve((4.65,5.80,3.36),(7.96,5.92,2.93),.34,8)+curve((.10,5.90,2.93),(1.45,5.80,3.36),.14,4): L('b','POINT',p,(0,0,0),10,(1,.70,.38),shadow_soft_size=.03)
    for z,w_ in((2.68,2.55),(2.0,2.2)): L('sign','AREA',(3.05,5.60,z),(3.05,0,z-.9),34,(1,.10,.42),shape='RECTANGLE',size=w_,size_y=.42)
    L('house','AREA',(8.5,3.2,2.2),(4.6,3,.4),70,(1,.76,.50),shape='RECTANGLE',size=4,size_y=2)
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.max_bounces=6; S.cycles.diffuse_bounces=4; S.cycles.glossy_bounces=1; S.cycles.sample_clamp_indirect=4
img=D.images.new('LM',RES,RES,alpha=False,float_buffer=True)
for m in {m for o in meshes for m in o.data.materials if m}:
    n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=img; m.node_tree.nodes.active=n
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active=meshes[0]
t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=10,use_clear=True); print('baked %.0f s'%(time.time()-t),flush=True)
np.save(OUT+f'lm_{MODE}.npy',np.array(img.pixels[:],dtype=np.float32).reshape(RES,RES,4)[::-1,:,:3])
if MODE=='night': print('DONE'); sys.exit()
for o in list(S.objects):
    if o in occ or o.name.startswith(('OCC','bar')) or o.type=='LIGHT': 
        D.objects.remove(o)
for m in D.materials:
    if m.node_tree:
        for n in [n for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image==img]: m.node_tree.nodes.remove(n)
import bmesh
for o in meshes:
    bm=bmesh.new(); bm.from_mesh(o.data); L_=bm.faces.layers.bool.get('hid'); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f[L_]],context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.attributes.remove(o.data.attributes['hid'])
D.objects.remove(D.objects['TER_proxy'])
for o in BOARDS: o.hide_render=False
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT+'terrace_raw.glb',export_format='GLB',use_selection=True,export_apply=True,export_cameras=False,export_lights=False,export_yup=True,export_image_format='NONE')
print('DONE')
