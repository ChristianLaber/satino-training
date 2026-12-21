import bpy, bmesh, ast
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
bpy.ops.import_scene.gltf(filepath='truck_ai.glb')
o = [x for x in S.objects if x.type == 'MESH'][0]; o.name = 'AI_truck'
bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
D = ast.literal_eval(open('dims.txt').read()); y0, cabTop = D['y0'], D['cabTop']
for img in bpy.data.images:
    if img.size[0] > 2048: img.scale(2048, 2048)
def mat(name, img=None, col=(1, 1, 1)):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.75
    b.inputs['Base Color'].default_value = (*col, 1)
    if img:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img); t.extension = 'EXTEND'; m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    o.data.materials.append(m); return len(o.data.materials) - 1
iL, iR, iB, iW = mat('DEC_left', 'dec_left.png'), mat('DEC_right', 'dec_right.png'), mat('DEC_back', 'dec_back.png'), mat('DEC_white', None, (0.86, 0.87, 0.86))
bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); uv = bm.loops.layers.uv.active
C = np.array([f.calc_center_median()[:] for f in bm.faces]); N = np.array([f.normal[:] for f in bm.faces])
box = (C[:, 1] > y0 + 0.004) & (C[:, 2] > 0.12)
sp = box & (N[:, 0] > 0.55); sn = box & (N[:, 0] < -0.55)
rear = (N[:, 1] > 0.6) & (C[:, 1] > 0.45) & (C[:, 2] > 0.12)
front = (N[:, 1] < -0.35) & (C[:, 1] < -0.2) & (C[:, 1] > y0 - 0.01) & (C[:, 2] > cabTop - 0.07) & (np.abs(N[:, 0]) < 0.6)
def bounds(sel, a, b):
    V = np.array([v.co[:] for i in np.where(sel)[0] for v in bm.faces[i].verts]); return np.percentile(V[:, a], [0.3, 99.7]), np.percentile(V[:, b], [0.3, 99.7])
def assign(sel, mi, a, b, flipu):
    (u0, u1), (v0, v1) = bounds(sel, a, b); print(bpy.data.materials[o.data.materials[mi].name].name, 'u', u0, u1, 'v', v0, v1, 'faces', sel.sum())
    for i in np.where(sel)[0]:
        f = bm.faces[i]; f.material_index = mi
        for l in f.loops:
            u = (l.vert.co[a] - u0) / (u1 - u0); u = 1 - u if flipu else u
            l[uv].uv = (min(max(u, 0), 1), min(max((l.vert.co[b] - v0) / (v1 - v0), 0), 1))
# +X side: viewed from +X, +Y is right (cab at -Y on the left) -> sheet left view; -X side mirrored -> right view; rear viewed from +Y: +X on the left
assign(sp, iL, 1, 2, False); assign(sn, iR, 1, 2, True); assign(rear, iB, 0, 2, True)
for i in np.where(front)[0]: bm.faces[i].material_index = iW
print('front faces', front.sum())
bm.to_mesh(o.data); bm.free()
bpy.ops.export_scene.gltf(filepath='truck_ai_fixed.glb', export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=88, export_yup=True)
print('ok')
