"""usage: python mini_preview.py -- file.blend out.png cx cy cz tx ty tz [lens] [samples] [w h]"""
import sys, math, bpy
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.open_mainfile(filepath=a[0]); S = bpy.context.scene
import addon_utils; addon_utils.enable('cycles', default_set=True)
cam = bpy.data.objects.new('CAM', bpy.data.cameras.new('CAM')); S.collection.objects.link(cam); S.camera = cam
cam.location = Vector(map(float, a[2:5])); tgt = Vector(map(float, a[5:8]))
cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens = float(a[8]) if len(a) > 8 else 50
if not any(o.type == 'LIGHT' for o in S.objects):
    sun = bpy.data.objects.new('SUN', bpy.data.lights.new('SUN', 'SUN')); S.collection.objects.link(sun)
    sun.data.energy = 3.2; sun.data.angle = math.radians(9)
    d = Vector((7.5, 1.5, -9)).normalized(); sun.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('W'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.78, 0.82, 0.88, 1); bg.inputs[1].default_value = 0.7
S.render.engine = 'CYCLES'; S.cycles.samples = int(a[9]) if len(a) > 9 else 48; S.cycles.use_denoising = True
S.render.resolution_x = int(a[10]) if len(a) > 10 else 1200; S.render.resolution_y = int(a[11]) if len(a) > 11 else 700
S.view_settings.view_transform = 'AgX' if 'AgX' in [x.identifier for x in S.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
S.render.filepath = a[1]; bpy.ops.render.render(write_still=True)
