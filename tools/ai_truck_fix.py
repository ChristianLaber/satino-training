import bpy, bmesh, ast
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
bpy.ops.import_scene.gltf(filepath='truck_ai.glb')
o = [x for x in S.objects if x.type == 'MESH'][0]; o.name = 'AI_truck'
bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
D = ast.literal_eval(open('dims.txt').read())
for img in bpy.data.images:  # web size
    if img.size[0] > 2048: img.scale(2048, 2048)
def mat(name, img=None, col=(1, 1, 1)):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.62
    b.inputs['Base Color'].default_value = (*col, 1)
    if img:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img); m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m
def quad(name, corners, uvs, m):
    bm = bmesh.new(); vs = [bm.verts.new(c) for c in corners]; f = bm.faces.new(vs); uv = bm.loops.layers.uv.new('UVMap')
    for l, t in zip(f.loops, uvs): l[uv].uv = t
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); S.collection.objects.link(ob); me.materials.append(m); return ob
y0, y1, zb, zt, xL, xR, ct = D['y0'], D['y1'], D['zb'], D['zt'], D['xL'], D['xR'], D['cabTop']
e = 0.0025
import numpy as np
P = np.array([v.co[:] for v in o.data.vertices]); bx = (P[:,2] > zb + 0.01) & (P[:,1] > y0 + 0.02) & (P[:,1] < y1 - 0.02)
xR, xL = P[bx,0].max(), P[bx,0].min(); yr = P[(P[:,2] > zb + 0.01) & (P[:,2] < zt - 0.01), 1].max(); print('ext', xL, xR, yr); y1 = max(y1, yr)
e = 0.006
# +X side: seen from +X, +Y is to the right; the cab (at -Y) is on the left -> the sheet's left view
quad('DEC_side_px', [(xR + e, y0, zb), (xR + e, y1, zb), (xR + e, y1, zt), (xR + e, y0, zt)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat('DEC_left', 'dec_left.png'))
# -X side: seen from -X, -Y is to the right; the cab is on the right -> the sheet's right view
quad('DEC_side_nx', [(xL - e, y1, zb), (xL - e, y0, zb), (xL - e, y0, zt), (xL - e, y1, zt)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat('DEC_right', 'dec_right.png'))
# rear (+Y end): seen from behind, +X is on the left? camera at +Y looking -Y: right = (-1,0,0)... so -X is to the right
quad('DEC_rear', [(xR, y1 + e, zb), (xL, y1 + e, zb), (xL, y1 + e, zt), (xR, y1 + e, zt)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat('DEC_back', 'dec_back.png'))
# box front wall above the cab: white as in the sheet's front view
quad('DEC_front', [(xL, y0 - e, ct), (xR, y0 - e, ct), (xR, y0 - e, zt), (xL, y0 - e, zt)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat('DEC_white', None, (0.86, 0.87, 0.86)))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='truck_ai_fixed.glb', export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=88, export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath='truck_ai_fixed.blend')
print('ok')
