"""Bake a lightmap for a miniature (all meshes share one atlas) and export the GLB.
usage: python mini_bake.py -- in.blend outdir name [res] [samples]"""
import sys, math, time
import bpy, bmesh
import numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
blend, outdir, name = a[:3]; RES = int(a[3]) if len(a) > 3 else 2048; SPP = int(a[4]) if len(a) > 4 else 64
bpy.ops.wm.open_mainfile(filepath=blend); S = bpy.context.scene
import addon_utils; addon_utils.enable('cycles', default_set=True)
meshes = [o for o in S.objects if o.type == 'MESH']
for o in meshes:
    if o.data.users > 1: o.data = o.data.copy()
    uvs = o.data.uv_layers
    if len(uvs) == 0: uvs.new(name='UVMap')
    uvs[0].active_render = True
    uvs.active = uvs.new(name='lightmap')
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=0.004, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT'); print('uv packed', len(meshes), flush=True)
# light: soft sun from the upper left (as the room's key light) and a bright sky
sun = bpy.data.objects.new('BAKE_SUN', bpy.data.lights.new('BAKE_SUN', 'SUN')); S.collection.objects.link(sun)
sun.data.energy = 3.2; sun.data.angle = math.radians(9)
sun.rotation_euler = Vector((7.5, 1.5, -9)).normalized().to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('W'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.78, 0.82, 0.88, 1); bg.inputs[1].default_value = 0.7
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP
S.cycles.max_bounces = 5; S.cycles.diffuse_bounces = 3; S.cycles.glossy_bounces = 1
img = bpy.data.images.new(f'LM_{name}', RES, RES, alpha=False, float_buffer=True)
mats = {m for o in meshes for m in o.data.materials if m}
added = []
for m in mats:
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n; added.append((m, n))
t0 = time.time()
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True)
print('baked in %.0f s' % (time.time() - t0), flush=True)
px = np.array(img.pixels[:], dtype=np.float32).reshape(RES, RES, 4)[::-1, :, :3]
np.save(f'{outdir}/{name}_lm.npy', px)
for m, n in added: m.node_tree.nodes.remove(n)
bpy.data.objects.remove(sun)
bpy.ops.object.select_all(action='DESELECT')
for o in S.objects:
    if o.type == 'MESH': o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{outdir}/{name}.glb', export_format='GLB', use_selection=True, export_apply=True, export_cameras=False, export_lights=False, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
print('DONE', flush=True)
