import bpy,sys,math,time,os
import numpy as np
from mathutils import Vector
RES=int(sys.argv[1]); SPP=int(sys.argv[2]); OUT='/home/claude/r5/'
bpy.ops.wm.open_mainfile(filepath=OUT+'room.blend'); S=bpy.context.scene; D=bpy.data
import addon_utils; addon_utils.enable('cycles',default_set=True)
LIVE=('CIN_display','STU_display','STU_onair_face','SGN_face_','LT_glass')
occ=[]
for f,pos,rot,h in [('chair.glb',(2.42,1.05),0,1.12),('chair.glb',(2.42,2.49),0,1.12),('stool.glb',(1.72,4.22),1,.98),('plant.glb',(.42,3.85),0,1.25)]: # live models: only their shadows go into the bake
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
meshes=[o for o in S.objects if o.type=='MESH' and o not in occ and not o.name.startswith(LIVE)]
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    if o.data.users>1: o.data=o.data.copy()
    u=o.data.uv_layers; u[0].active_render=True; n=u.new(name='lightmap'); u.active=n
W={'ENV_floor':1.45,'ENV_wall':1.0,'CIN_curtain':.55,'CIN_panel':.7,'CIN_carpet':.95,'CIN_popcorn':.35,'STU_foam':.55,'STU_top':1.4,'STU_mic':.5,'STU_arm':.5,'STU_joint':.5,'STU_cable':.4,'STU_side':.8,'STU_spk':1.0,'STU_woof':1.0,'STU_tweet':1.0,'SGN_panel':.8,'SGN_box':.55,'LT_top':1.2,'PRF_top':1.5,'PRF_mat':1.3,'PRF':1.1,'DOR':.6,'TRK':.4,'ENV_base':.6,'ENV_line':.6,'CIN_edge':.4,'CIN_led':.4,'CIN_rail':.4}
def wt(n):
    k=[q for q in W if n.startswith(q)]; return W[max(k,key=len)] if k else .8
KEEPX=('STU_','CIN_','PRF_')
# faces nobody can see (backs, undersides, left sides) get no room on the map and are removed on export
for o in meshes:
    me=o.data; nm=o.matrix_world.to_3x3().normalized(); hid=me.attributes.new('hid','BOOLEAN','FACE')
    for p in me.polygons:
        n=nm@p.normal; h=(n.y>.8 or n.z<-.8 or (n.x<-.8 and not o.name.startswith(KEEPX)))
        if o.name.startswith(('PRF_lamp','STU_mic','STU_arm','STU_band','STU_cup','CIN_curtain','CIN_popcorn','STU_cable','PRF_pencil','PRF_cup','CIN_bucket')): h=False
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
f=D.objects['ENV_floor']; u=[d.uv[:] for d in f.data.uv_layers['lightmap'].data if d.uv[0]>=0]; print('floor uv',max(x[0] for x in u)-min(x[0] for x in u),max(x[1] for x in u)-min(x[1] for x in u))
print('packed',flush=True)
if RES<100: sys.exit()
def L(name,kind,loc,tgt,e,col,**k):
    l=D.lights.new(name,kind); l.energy=e; l.color=col
    for a,v in k.items(): setattr(l,a,v)
    o=D.objects.new(name,l); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); return o
WARM=(1,.80,.60); NEU=(1,.90,.79)
L('sun','SUN',(0,0,9),(7.5,1.5,0),5.0,(1,.80,.58),angle=math.radians(1.1))
L('fill','AREA',(4,2.6,4.6),(4,3,0),150,NEU,shape='RECTANGLE',size=8,size_y=6)
for x,tx,tz in [(1.35,1.4,.8),(2.35,2.1,.8)]: L('s','SPOT',(x,5.35,2.72),(tx,5.0,tz),32,WARM,spot_size=1.0,spot_blend=.8,shadow_soft_size=.05)
for x in (3.7,4.86,6.0): L('s','SPOT',(x,5.0,2.75),(x,5.95,1.75),16,WARM,spot_size=1.35,spot_blend=.9,shadow_soft_size=.05)
L('lamp','POINT',(6.62-.60+.24,1.12+.30-.13,1.19),(0,0,0),3.2,(1,.78,.5),shadow_soft_size=.03)
L('table','AREA',(4.80,3.10,.87),(4.80,3.10,3),5,(1,.96,.9),shape='RECTANGLE',size=1.26,size_y=.86)
L('screen','AREA',(.14,1.77,1.7),(3,1.77,1.2),7,(1,.86,.93),shape='RECTANGLE',size=2.3,size_y=1.3)
# window bars high above the room: the sun draws them onto the floor, as in the other rooms
bar=D.materials.new('bar')
for k in range(6):
    me=D.meshes.new('b'); x0=-2.6+k*1.35; me.from_pydata([(x0,-3,4.2),(x0+.09,-3,4.2),(x0+1.2,9,4.2),(x0+1.11,9,4.2)],[],[(0,1,2,3)]); o=D.objects.new('bar',me); me.materials.append(bar); S.collection.objects.link(o); o.visible_diffuse=False; o.visible_glossy=False
m=D.materials['M_satino_pink'].copy(); m.name='M_led_glow'; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(1,.0,.22,1); b.inputs['Emission Strength'].default_value=22
for n in ('CIN_led','CIN_edge_x','CIN_edge_y'): D.objects[n].data.materials[0]=m
w=D.worlds.new('W'); S.world=w; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(1,.90,.80,1); bg.inputs[1].default_value=.22
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SPP; S.cycles.max_bounces=6; S.cycles.diffuse_bounces=4; S.cycles.glossy_bounces=1; S.cycles.sample_clamp_indirect=4
img=D.images.new('LM',RES,RES,alpha=False,float_buffer=True)
for m in {m for o in meshes for m in o.data.materials if m}:
    n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=img; m.node_tree.nodes.active=n
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active=meshes[0]
t=time.time(); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=10,use_clear=True); print('baked %.0f s'%(time.time()-t),flush=True)
np.save(OUT+'lm.npy',np.array(img.pixels[:],dtype=np.float32).reshape(RES,RES,4)[::-1,:,:3])
for n in ('CIN_led','CIN_edge_x','CIN_edge_y'): D.objects[n].data.materials[0]=D.materials['M_satino_pink']
D.objects['CIN_led'].data.materials[0]=D.materials['M_satino_pink']
for o in list(S.objects):
    if o in occ or o.name.startswith(('OCC','bar')) or o.type=='LIGHT': 
        D.objects.remove(o)
for m in D.materials:
    if m.node_tree:
        for n in [n for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image==img]: m.node_tree.nodes.remove(n)
import bmesh
for o in meshes:
    bm=bmesh.new(); bm.from_mesh(o.data); L_=bm.faces.layers.bool.get('hid'); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f[L_]],context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.attributes.remove(o.data.attributes['hid'])
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT+'story_raw.glb',export_format='GLB',use_selection=True,export_apply=True,export_cameras=False,export_lights=False,export_yup=True,export_image_format='NONE')
print('DONE')
