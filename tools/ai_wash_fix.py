import bpy, bmesh, numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
bpy.ops.import_scene.gltf(filepath='wash_ai.glb'); o=[x for x in S.objects if x.type=='MESH'][0]; o.name='AI_wash'
bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for img in bpy.data.images:
    if img.size[0] > 2048: img.scale(2048, 2048)
def mat(name, col, rough, metal=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; return m
bm=bmesh.new(); bm.from_mesh(o.data)
# 1 the mirror reflection was rebuilt as real dispensers on the back wall: remove them
dead=[v for v in bm.verts if (0.03 < v.co.y < 0.1496 and -0.05 < v.co.x < 0.152 and v.co.z > 0.445) or (0.08 < v.co.y < 0.1496 and -0.045 < v.co.x < 0.03 and 0.425 < v.co.z <= 0.445)]
# 2 the generic dispenser, soap dispenser and bin on the left wall: replaced in three.js by the Satino products (HYGINITY, soap, Satino bin)
inb=lambda v,bx,by,bz: bx[0]<v.co.x<bx[1] and by[0]<v.co.y<by[1] and bz[0]<v.co.z<bz[1]
dead+=[v for v in bm.verts if v not in set(dead) and (inb(v,(-0.168,-0.06),(-0.34,-0.05),(0.385,0.65)) or inb(v,(-0.168,-0.02),(-0.35,-0.12),(0.05,0.31)))]
print('removed verts', len(dead)); bmesh.ops.delete(bm, geom=dead, context='VERTS')
# 3 flatten what is left of their back plates onto the wall and floor, and give those faces the plain wall / floor colour
fl=set()
for v in bm.verts:
    if -0.1722 < v.co.x < -0.1655 and (-0.35 < v.co.y < -0.04) and (0.04 < v.co.z < 0.66): v.co.x = -0.1727; fl.add(v)
    elif inb(v,(-0.172,-0.015),(-0.355,-0.115),(0.0469,0.0525)): v.co.z = 0.0467; fl.add(v)
FLAT=[f for f in bm.faces if all(v in fl for v in f.verts)]; print('flattened faces', len(FLAT))
nm=len(o.data.materials)
o.data.materials.append(mat('PATCH_wall',(0.86,0.86,0.85),0.35)); o.data.materials.append(mat('PATCH_floor',(0.62,0.62,0.61),0.7))
for f in FLAT: f.material_index = nm if f.calc_center_median().z > 0.06 else nm + 1
bm.to_mesh(o.data); bm.free()
def quad(name, cs, m):
    me=bpy.data.meshes.new(name); me.from_pydata(cs, [], [(0,1,2,3)]); me.update(); ob=bpy.data.objects.new(name, me); S.collection.objects.link(ob); me.materials.append(m); return ob
X0,X1,Y0,Y1,Z1 = -0.2137, 0.4204, -0.3748, 0.2015, 0.848
pl=mat('BACK_plaster',(0.78,0.78,0.77),0.9)
quad('BACK_wall_y', [(X1,Y1+0.002,0.012),(X0-0.002,Y1+0.002,0.012),(X0-0.002,Y1+0.002,Z1),(X1,Y1+0.002,Z1)], pl)   # seen from +Y
quad('BACK_wall_x', [(X0-0.002,Y1+0.002,0.012),(X0-0.002,Y0,0.012),(X0-0.002,Y0,Z1),(X0-0.002,Y1+0.002,Z1)], pl)   # seen from -X
import sys
MX0,MX1,MZ0,MZ1=[float(a) for a in sys.argv[sys.argv.index('--')+1:]] if '--' in sys.argv else (-0.104,0.394,0.438,0.815)
quad('MIRROR', [(MX0,0.1485,MZ0),(MX1,0.1485,MZ0),(MX1,0.1485,MZ1),(MX0,0.1485,MZ1)], mat('MIRROR_glass',(0.9,0.92,0.93),0.03,1.0))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='wash_fixed.glb', export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=88, export_yup=True)
# check renders with light
S.render.engine='BLENDER_EEVEE'; S.render.resolution_x=S.render.resolution_y=700
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.7,0.7,0.72,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.2
sl=bpy.data.lights.new('s','SUN'); sl.energy=3; so=bpy.data.objects.new('s',sl); so.rotation_euler=(0.7,0.2,-0.6); S.collection.objects.link(so)
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=0.98; cam=bpy.data.objects.new('cam',c); S.collection.objects.link(cam); S.camera=cam
ctr=Vector(((X0+X1)/2,(Y0+Y1)/2,0.42))
for name,d in [('q1',Vector((1,-1.2,0.8)))]:
    d.normalize(); cam.location=ctr+d*5; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    S.render.filepath=f'/tmp/wf_{name}.png'; bpy.ops.render.render(write_still=True)
