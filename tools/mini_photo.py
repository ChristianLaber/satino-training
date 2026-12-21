"""Photoreal turntable of a miniature with Cycles.
usage: python mini_photo.py -- in.blend outdir frames(e.g. 0-71 or map) [res] [spp]
Frames: turntable at 25 deg elevation, 72 steps of 5 deg; 'map' = one frame at the map view elevation (43.5 deg)."""
import sys, math, os
import bpy
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
blend, outdir, frames = a[:3]; RES = int(a[3]) if len(a) > 3 else 800; SPP = int(a[4]) if len(a) > 4 else 64
bpy.ops.wm.open_mainfile(filepath=blend); S = bpy.context.scene
import addon_utils; addon_utils.enable('cycles', default_set=True)
cfg = {}; exec(open(blend.replace('.blend', '_photo.cfg')).read(), cfg)  # CENTER, TARGET_Z, ORTHO, setup(S) for materials/interior
cfg['setup'](S)
# everything under one pivot that turns
piv = bpy.data.objects.new('PIVOT', None); S.collection.objects.link(piv); piv.location = (cfg['CENTER'][0], cfg['CENTER'][1], 0); bpy.context.view_layer.update()
for o in list(S.objects):
    if o.type in ('MESH', 'CURVE') and o.parent is None and o is not piv:
        mw = o.matrix_world.copy(); o.parent = piv; o.matrix_world = mw
# shadow catcher below the plinth
bpy.ops.mesh.primitive_plane_add(size=60, location=(cfg['CENTER'][0], cfg['CENTER'][1], cfg.get('FLOOR_Z', -1.12)))
sc = bpy.context.active_object; sc.is_shadow_catcher = True; sc.name = 'SHADOW_CATCHER'
# studio light: big soft key from the upper left front, fill from the right, rim from behind; HDRI for reflections
def area(name, loc, size, energy, col=(1, 1, 1)):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'DISK'; l.size = size; l.energy = energy; l.color = col
    o = bpy.data.objects.new(name, l); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(cfg['CENTER'] + (1.5,)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
C = cfg['CENTER']
area('KEY', (C[0] - 9, C[1] - 9, 14), 7, 11000, (1.0, 0.96, 0.9))
area('FILL', (C[0] + 12, C[1] - 6, 6), 10, 2200, (0.9, 0.94, 1.0))
area('RIM', (C[0] + 2, C[1] + 12, 9), 7, 4500)
w = bpy.data.worlds.new('W'); S.world = w; w.use_nodes = True; nt = w.node_tree
env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load('/tmp/hdr/pedestrian_overpass_1k.hdr')
nt.links.new(env.outputs['Color'], nt.nodes['Background'].inputs['Color']); nt.nodes['Background'].inputs['Strength'].default_value = 0.3
S.render.film_transparent = True
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = 0.02
S.cycles.max_bounces = 8; S.cycles.transmission_bounces = 8; S.cycles.glossy_bounces = 4; S.cycles.diffuse_bounces = 3
S.render.resolution_x = S.render.resolution_y = RES; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
vt = [x.identifier for x in S.view_settings.bl_rna.properties['view_transform'].enum_items]
S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = -0.35
cam = bpy.data.objects.new('CAM', bpy.data.cameras.new('CAM')); S.collection.objects.link(cam); S.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = cfg['ORTHO']; cam.data.clip_end = 200
tgt = Vector((C[0], C[1], cfg['TARGET_Z']))
def place_cam(elev):
    d = Vector((0, -math.cos(math.radians(elev)), math.sin(math.radians(elev))))  # looking from the front (-Y) as the game camera
    cam.location = tgt + d * 60; cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
if frames == 'map':
    place_cam(43.5); piv.rotation_euler = (0, 0, 0); S.render.filepath = f'{outdir}/map.png'; bpy.ops.render.render(write_still=True)
else:
    f0, f1 = map(int, frames.split('-')); place_cam(25)
    for f in range(f0, f1 + 1):
        piv.rotation_euler = (0, 0, math.radians(f * 5)); S.render.filepath = f'{outdir}/t{f:02d}.png'
        if not os.path.exists(S.render.filepath): bpy.ops.render.render(write_still=True); print('frame', f, flush=True)
