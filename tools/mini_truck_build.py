"""WEPA truck miniature (Room 4, Module 4 Screen 3 'The cycle', figure 4), real scale in metres, after Chris's photo.
Mercedes-Atego-like cab, curtain body with the WEPA print, steel wheels; asphalt ground on a dark plinth.
usage: python mini_truck_build.py -- out.blend"""
import sys, math
import bpy, bmesh
from mathutils import Vector, Matrix

out = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
TX = '/home/claude/satino-training/models/'
OM = '/home/claude/jutsu/out_mini/'


def mat(name, col=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, img=None, emit=None, estr=1.0, coat=0.0, alpha=None, nrm=None, rimg=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if rimg:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(rimg); t.image.colorspace_settings.name = 'Non-Color'; nt.links.new(t.outputs['Color'], b.inputs['Roughness'])
    if nrm:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(nrm); t.image.colorspace_settings.name = 'Non-Color'
        n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs['Color'], n.inputs['Color']); nt.links.new(n.outputs['Normal'], b.inputs['Normal'])
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = estr
    if alpha is not None:
        b.inputs['Alpha'].default_value = alpha
    return m


def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


M = {
    'paint': mat('T_cab_paint', srgb('#f1f2f0'), 0.22, 0, coat=0.6),
    'black': mat('T_black_plastic', srgb('#1c1d1f'), 0.55),
    'dgrey': mat('T_dark_grey', srgb('#3a3d41'), 0.45),
    'chassis': mat('T_chassis', srgb('#232427'), 0.5, 0.3),
    'alu': mat('T_aluminium', srgb('#c9cdd1'), 0.28, 1.0),
    'chrome': mat('T_chrome', srgb('#e4e7ea'), 0.08, 1.0),
    'glass': mat('T_glass', srgb('#1b232b'), 0.04, 0.0, coat=1.0),
    'rubber': mat('T_rubber', srgb('#0e0f10'), 0.7),
    'tyre': mat('T_tyre', srgb('#1a1b1c'), 0.82),
    'rim': mat('T_rim', srgb('#cfd3d6'), 0.32, 0.85),
    'hub': mat('T_hub', srgb('#8e9398'), 0.3, 0.9),
    'lamp': mat('T_headlamp', srgb('#e8eef3'), 0.05, 0.0, emit=srgb('#fff6e2'), estr=0.6, coat=1.0),
    'reflector': mat('T_reflector', srgb('#cfd5da'), 0.12, 1.0),
    'orange': mat('T_orange', srgb('#ff8c16'), 0.25, 0.0, emit=srgb('#ff7a00'), estr=0.8),
    'red': mat('T_red', srgb('#b3140e'), 0.25, 0.0, emit=srgb('#8a0a05'), estr=0.6),
    'box_white': mat('T_box_white', srgb('#eef0ee'), 0.45),
    'roof': mat('T_box_roof', srgb('#d7dadc'), 0.55),
    'side_a': mat('T_curtain_a', rough=0.68, img=OM + 'truck_side_a.png'),
    'side_b': mat('T_curtain_b', rough=0.68, img=OM + 'truck_side_b.png'),
    'strap': mat('T_strap', srgb('#2b2c2e'), 0.7),
    'asphalt': mat('T_asphalt', rough=1.0, img=TX + 'tx_asph_d.jpg', rimg=TX + 'tx_asph_r.jpg'),
    'yellow': mat('T_line_yellow', srgb('#e2c04a'), 0.6),
    'plinth': mat('T_plinth', srgb('#202226'), 0.45),
    'tank': mat('T_tank', srgb('#c3c8cc'), 0.3, 1.0),
}

COL = bpy.data.collections.new('TRUCK'); S.collection.children.link(COL)


def link(o):
    for c in o.users_collection: c.objects.unlink(o)
    COL.objects.link(o); return o


def smooth(o, angle=35):
    for p in o.data.polygons: p.use_smooth = True
    m = o.modifiers.new('ws', 'WEIGHTED_NORMAL'); m.keep_sharp = True
    return o


def bevel(o, w, seg=3, angle=40):
    m = o.modifiers.new('bv', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(angle); m.harden_normals = False
    return o


def obj_from_bm(name, bm, material):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); COL.objects.link(o); o.data.materials.append(material); return o


def box(name, size, loc, material, bv=0.0, seg=3, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = obj_from_bm(name, bm, material); o.location = loc; o.rotation_euler = rot
    if bv: bevel(o, bv, seg); smooth(o)
    return o


def cyl(name, r, depth, loc, material, axis='Y', seg=32, bv=0.0, r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    o = obj_from_bm(name, bm, material); o.location = loc
    if axis == 'Y': o.rotation_euler = (math.pi / 2, 0, 0)
    elif axis == 'X': o.rotation_euler = (0, math.pi / 2, 0)
    if bv: bevel(o, bv, 2)
    smooth(o); return o


def prism(name, prof, width, material, y0=None):
    """side profile [(x,z)...] extruded across y (centered)"""
    bm = bmesh.new(); vs = [bm.verts.new((x, -width / 2, z)) for x, z in prof]
    f = bm.faces.new(vs); r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co.y += width
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj_from_bm(name, bm, material)
    if y0 is not None: o.location.y = y0
    return o


def plate(name, prof, y, thick, material, out=-1):
    """flat polygon [(x,z)] lying in a plane y=const, thickened outwards"""
    bm = bmesh.new(); vs = [bm.verts.new((x, 0, z)) for x, z in prof]; f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co.y += thick * out
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj_from_bm(name, bm, material); o.location.y = y; return o


def boolean(o, cutter, op='DIFFERENCE'):
    m = o.modifiers.new('bool', 'BOOLEAN'); m.object = cutter; m.operation = op; m.solver = 'EXACT'
    bpy.context.view_layer.objects.active = o
    with bpy.context.temp_override(object=o, active_object=o): bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def apply_mods(o):
    for m in list(o.modifiers):
        with bpy.context.temp_override(object=o, active_object=o): bpy.ops.object.modifier_apply(modifier=m.name)


# ---------------- ground: asphalt on a dark plinth (mini plinth 0.15 m at scale 0.017 -> 8.82 m) ----------------
G = 8.82; GC = 4.05
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=G / 2)
uv = bm.loops.layers.uv.new('UVMap')
for f in bm.faces:
    for l in f.loops: l[uv].uv = ((l.vert.co.x / G + 0.5) * 3.4, (l.vert.co.y / G + 0.5) * 3.4)
ground = obj_from_bm('MT_ground', bm, M['asphalt']); ground.location = (GC, 0, 0)
plinth = box('MT_plinth', (G + 0.04, G + 0.04, 0.7), (GC, 0, -0.411), M['plinth'], bv=0.2, seg=3)
box('MT_line', (G - 0.3, 0.14, 0.004), (GC, -3.2, 0.002), M['yellow'])
box('MT_line2', (G - 0.3, 0.1, 0.004), (GC, 3.6, 0.002), M['box_white'])

# ---------------- cab ----------------
CW = 2.3
prof = [(0.06, 0.55), (0.0, 1.35), (0.035, 1.62), (0.29, 2.70), (0.47, 2.93), (2.05, 2.93), (2.05, 0.55)]
cab = prism('MT_cab', prof, CW, M['paint'])
arch = cyl('MT_cut_arch', 0.6, 3.0, (1.3, 0, 0.43), M['black'], 'Y', 48)
boolean(cab, arch); bpy.data.objects.remove(arch)
bevel(cab, 0.085, 4, 30); smooth(cab); apply_mods(cab)
# wheel arch trim
bm = bmesh.new(); bmesh.ops.create_circle(bm, segments=40, radius=0.62)
for s in (-1, 1):
    tr = cyl(f'MT_arch_trim_{s}', 0.64, 0.06, (1.3, s * (CW / 2 - 0.02), 0.43), M['black'], 'Y', 48)
    inner = cyl('tmp', 0.585, 0.3, (1.3, s * (CW / 2 - 0.02), 0.43), M['black'], 'Y', 48); boolean(tr, inner); bpy.data.objects.remove(inner)
    cutb = box('tmp2', (2, 0.4, 1.0), (1.3, s * (CW / 2 - 0.02), 0.43 - 0.5 + 0.06), M['black']); boolean(tr, cutb); bpy.data.objects.remove(cutb)
bm.free()
# windscreen (raked) with rubber frame
sl = Vector((0.29 - 0.035, 0, 2.70 - 1.62)); L = sl.length; sl.normalize(); nrm = Vector((-sl.z, 0, sl.x))
def wind(name, inset_y, z_from, z_to, offs, material):
    p0 = Vector((0.035, 0, 1.62)) + sl * (z_from) + nrm * offs; p1 = Vector((0.035, 0, 1.62)) + sl * (z_to) + nrm * offs
    bm = bmesh.new(); vs = [bm.verts.new((p0.x, -inset_y, p0.z)), bm.verts.new((p0.x, inset_y, p0.z)), bm.verts.new((p1.x, inset_y, p1.z)), bm.verts.new((p1.x, -inset_y, p1.z))]
    bm.faces.new(vs); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj_from_bm(name, bm, material)
    so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = 0.02; so.offset = 1; apply_mods(o); smooth(o); return o
wind('MT_windscreen_seal', 1.07, 0.03, L - 0.03, 0.004, M['rubber'])
wind('MT_windscreen', 1.03, 0.07, L - 0.07, 0.012, M['glass'])
box('MT_visor', (0.22, 2.1, 0.05), (0.36, 0, 2.86), M['black'], bv=0.015, rot=(0, math.radians(-12), 0))
# side windows, seals, door seams, handle, steps, lights, mirrors
for s in (-1, 1):
    yo = s * (CW / 2)
    win = [(0.56, 1.78), (1.80, 1.78), (1.80, 2.62), (0.78, 2.62)]
    seal = [(0.50, 1.72), (1.86, 1.72), (1.86, 2.68), (0.75, 2.68)]
    plate(f'MT_side_seal_{s}', seal, yo, 0.012, M['rubber'], s)
    plate(f'MT_side_window_{s}', win, yo + s * 0.006, 0.012, M['glass'], s)
    box(f'MT_seam_front_{s}', (0.014, 0.012, 0.75), (0.47, yo + s * 0.003, 1.37), M['dgrey'], rot=(0, math.radians(-12), 0))
    box(f'MT_seam_rear_{s}', (0.014, 0.012, 1.75), (1.92, yo + s * 0.003, 1.78), M['dgrey'])
    box(f'MT_handle_{s}', (0.2, 0.04, 0.05), (1.7, yo + s * 0.02, 1.55), M['black'], bv=0.012)
    box(f'MT_lower_panel_{s}', (0.15, 0.04, 0.5), (1.98, yo + s * 0.005, 0.85), M['black'], bv=0.01)
    for k, z in enumerate((0.72, 1.02)):
        box(f'MT_step_{s}_{k}', (0.2, 0.32, 0.05), (2.0, yo - s * 0.1, z), M['dgrey'], bv=0.01)
    box(f'MT_marker_{s}', (0.08, 0.14, 0.05), (0.62, s * (CW / 2 - 0.15), 2.95), M['orange'], bv=0.015)
    box(f'MT_indicator_{s}', (0.16, 0.03, 0.06), (0.25, yo + s * 0.01, 1.1), M['orange'], bv=0.01)
    # mirror: arm and two heads
    arm = bpy.data.curves.new(f'arm{s}', 'CURVE'); arm.dimensions = '3D'; arm.bevel_depth = 0.018; arm.bevel_resolution = 3
    sp = arm.splines.new('BEZIER'); sp.bezier_points.add(2)
    for bp, co in zip(sp.bezier_points, [(0.42, yo, 2.45), (0.3, s * 1.38, 2.5), (0.2, s * 1.48, 2.2)]):
        bp.co = co; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    ao = bpy.data.objects.new(f'MT_mirror_arm_{s}', arm); COL.objects.link(ao); ao.data.materials.append(M['black'])
    box(f'MT_mirror_{s}', (0.09, 0.24, 0.42), (0.16, s * 1.5, 2.2), M['black'], bv=0.035)
    box(f'MT_mirror_glass_{s}', (0.01, 0.2, 0.36), (0.205, s * 1.5, 2.2), M['chrome'])
    box(f'MT_mirror2_{s}', (0.08, 0.22, 0.17), (0.16, s * 1.47, 1.88), M['black'], bv=0.03)
# front: grille, headlights, bumper, fog lights
box('MT_grille', (0.08, 1.62, 0.5), (0.03, 0, 1.18), M['black'], bv=0.03)
for k in range(5):
    box(f'MT_grille_slat_{k}', (0.03, 1.5, 0.035), (-0.02, 0, 1.0 + k * 0.085), M['dgrey'], bv=0.008)
for s in (-1, 1):
    box(f'MT_headlamp_{s}', (0.07, 0.42, 0.2), (0.02, s * 0.86, 0.98), M['lamp'], bv=0.04)
    box(f'MT_headlamp_in_{s}', (0.04, 0.36, 0.14), (0.04, s * 0.86, 0.98), M['reflector'], bv=0.02)
box('MT_bumper', (0.3, 2.36, 0.34), (0.1, 0, 0.72), M['dgrey'], bv=0.06)
for s in (-1, 1):
    cyl(f'MT_fog_{s}', 0.06, 0.04, (-0.05, s * 0.85, 0.72), M['lamp'], 'X', 24)
box('MT_plate', (0.02, 0.52, 0.11), (-0.06, 0, 0.62), M['box_white'], bv=0.01)
box('MT_cab_rear_gap', (0.12, 2.0, 2.2), (2.12, 0, 1.9), M['black'])

# ---------------- chassis ----------------
for s in (-1, 1):
    box(f'MT_rail_{s}', (7.7, 0.09, 0.28), (4.25, s * 0.42, 0.92), M['chassis'], bv=0.01)
for x in (2.6, 4.4, 6.4, 7.8):
    box(f'MT_cross_{x}', (0.1, 0.84, 0.18), (x, 0, 0.92), M['chassis'])
t = cyl('MT_tank', 0.29, 1.05, (2.85, -0.98, 0.76), M['tank'], 'X', 40, bv=0.03)
for x in (2.5, 3.2):
    cyl(f'MT_tank_strap_{x}', 0.3, 0.05, (x, -0.98, 0.76), M['black'], 'X', 40)
cyl('MT_airtank', 0.13, 0.8, (3.9, -0.86, 0.72), M['chassis'], 'X', 24, bv=0.02)
box('MT_battery', (0.7, 0.5, 0.45), (2.9, 0.95, 0.8), M['black'], bv=0.03)
# side underrun guards
for s in (-1, 1):
    for z in (0.55, 0.88):
        box(f'MT_guard_{s}_{z}', (1.6, 0.04, 0.11), (4.25, s * 1.19, z), M['alu'], bv=0.012)
    for x in (3.55, 4.95):
        box(f'MT_guard_bracket_{s}_{x}', (0.06, 0.5, 0.42), (x, s * 0.95, 0.72), M['chassis'])
box('MT_rear_bar', (0.1, 2.2, 0.14), (7.95, 0, 0.55), M['dgrey'], bv=0.02)
for s in (-1, 1):
    box(f'MT_bar_post_{s}', (0.08, 0.08, 0.5), (7.9, s * 0.42, 0.8), M['chassis'])
    box(f'MT_taillight_{s}', (0.06, 0.4, 0.14), (8.0, s * 0.95, 0.85), M['red'], bv=0.02)

# ---------------- wheels ----------------
R, RW = 0.43, 0.26
def tyre(name, x, y, flip):
    """lathe with lug shoulders and three circumferential grooves; axis = Y"""
    prof = [(0.255, -0.12), (0.33, -0.135), (0.39, -0.13), (0.418, -0.118), (0.43, -0.1), (0.43, -0.07), (0.418, -0.065), (0.418, -0.055), (0.43, -0.05),
            (0.43, -0.012), (0.418, -0.008), (0.418, 0.008), (0.43, 0.012), (0.43, 0.05), (0.418, 0.055), (0.418, 0.065), (0.43, 0.07), (0.43, 0.1), (0.418, 0.118), (0.39, 0.13), (0.33, 0.135), (0.255, 0.12)]
    N = 96; bm = bmesh.new(); rings = []
    for i in range(N):
        a = i / N * 2 * math.pi; lug = 0.0 if i % 2 else -0.008
        ring = []
        for r, w in prof:
            rr = r + (lug if (abs(w) > 0.068 and r > 0.415) else 0)
            ring.append(bm.verts.new((x + rr * math.cos(a), y + w, 0.43 + rr * math.sin(a))))
        rings.append(ring)
    for i in range(N):
        a, b = rings[i], rings[(i + 1) % N]
        for k in range(len(prof) - 1):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj_from_bm(name, bm, M['tyre']); smooth(o); return o


def rim(name, x, y, face):
    d = cyl(name, 0.262, 0.03, (x, y + face * 0.11, R), M['rim'], 'Y', 64, bv=0.008)
    for k in range(8):
        a = k / 8 * 2 * math.pi
        h = cyl('h', 0.034, 0.2, (x + 0.175 * math.cos(a), y + face * 0.11, R + 0.175 * math.sin(a)), M['rim'], 'Y', 20)
        boolean(d, h); bpy.data.objects.remove(h)
    cyl(name + '_dish', 0.25, 0.2, (x, y, R), M['dgrey'], 'Y', 48)
    cyl(name + '_hub', 0.1, 0.07, (x, y + face * 0.14, R), M['hub'], 'Y', 32, bv=0.01, r2=0.08)
    for k in range(10):
        a = k / 10 * 2 * math.pi
        cyl(name + f'_nut{k}', 0.016, 0.03, (x + 0.125 * math.cos(a), y + face * 0.135, R + 0.125 * math.sin(a)), M['chrome'], 'Y', 6)
    return d


for s in (-1, 1):
    tyre(f'MT_tyre_f_{s}', 1.3, s * 1.0, s); rim(f'MT_rim_f_{s}', 1.3, s * 1.0, s)
    tyre(f'MT_tyre_ro_{s}', 5.5, s * 1.06, s); rim(f'MT_rim_ro_{s}', 5.5, s * 1.06, s)
    tyre(f'MT_tyre_ri_{s}', 5.5, s * 0.78, s)
    # rear mudguard: half shell with a flap
    bm = bmesh.new(); N = 24
    for side_y in (s * 0.62, s * 1.22): pass
    g = cyl(f'MT_mudguard_{s}', 0.56, 0.64, (5.5, s * 0.93, R), M['black'], 'Y', 48)
    inner = cyl('in', 0.52, 0.8, (5.5, s * 0.93, R), M['black'], 'Y', 48); boolean(g, inner); bpy.data.objects.remove(inner)
    lower = box('lo', (1.4, 1.0, 0.6), (5.5, s * 0.93, R - 0.25), M['black']); boolean(g, lower); bpy.data.objects.remove(lower)
    box(f'MT_flap_{s}', (0.02, 0.62, 0.42), (6.08, s * 0.93, 0.42), M['rubber'])

# ---------------- curtain body ----------------
BX0, BX1, BZ0, BZ1, BW = 2.22, 8.06, 1.18, 3.72, 2.48
L = BX1 - BX0
box('MT_body_base', (L, BW, 0.16), ((BX0 + BX1) / 2, 0, BZ0 + 0.04), M['dgrey'], bv=0.01)
box('MT_front_wall', (0.06, BW - 0.02, BZ1 - BZ0), (BX0 + 0.03, 0, (BZ0 + BZ1) / 2), M['box_white'], bv=0.012)
box('MT_roof', (L, BW, 0.07), ((BX0 + BX1) / 2, 0, BZ1 - 0.035), M['roof'], bv=0.02)
for s in (-1, 1):
    box(f'MT_top_rail_{s}', (L, 0.06, 0.12), ((BX0 + BX1) / 2, s * (BW / 2), BZ1 - 0.09), M['alu'], bv=0.012)
    box(f'MT_bottom_rail_{s}', (L, 0.05, 0.14), ((BX0 + BX1) / 2, s * (BW / 2), BZ0 + 0.05), M['dgrey'], bv=0.012)
    for x in (BX0 + 0.04, BX1 - 0.04):
        box(f'MT_post_{s}_{x:.2f}', (0.08, 0.08, BZ1 - BZ0), (x, s * (BW / 2 - 0.02), (BZ0 + BZ1) / 2), M['alu'], bv=0.012)
    # the curtain: a grid with soft vertical folds, bulging a little, the print mapped over its full area
    NX, NZ = 160, 40; cz0, cz1, cx0, cx1 = BZ0 + 0.12, BZ1 - 0.15, BX0 + 0.08, BX1 - 0.08
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); grid = []
    for j in range(NZ + 1):
        row = []
        for i in range(NX + 1):
            u, v = i / NX, j / NZ; x = cx0 + (cx1 - cx0) * u; z = cz0 + (cz1 - cz0) * v
            fold = 0.012 * math.sin(u * 2 * math.pi * 9.5) * (0.55 + 0.45 * math.sin(v * math.pi)) + 0.02 * math.sin(v * math.pi) * math.sin(u * math.pi) ** 0.3
            row.append(bm.verts.new((x, s * (BW / 2 + 0.005 + fold), z)))
        grid.append(row)
    for j in range(NZ):
        for i in range(NX):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            for l, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                u = ii / NX; l[uv].uv = ((u if s < 0 else 1 - u), 1 - (1 - jj / NZ))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    cur = obj_from_bm(f'MT_curtain_{s}', bm, M['side_a' if s < 0 else 'side_b'])
    for p in cur.data.polygons: p.use_smooth = True
    if s < 0:  # normals must face outwards (-Y)
        pass
    # straps with buckles along the bottom
    n = 10
    for k in range(n):
        x = cx0 + 0.25 + k * (cx1 - cx0 - 0.5) / (n - 1)
        box(f'MT_strap_{s}_{k}', (0.045, 0.012, 0.32), (x, s * (BW / 2 + 0.03), BZ0 + 0.2), M['strap'])
        box(f'MT_buckle_{s}_{k}', (0.06, 0.025, 0.07), (x, s * (BW / 2 + 0.04), BZ0 + 0.13), M['alu'], bv=0.006)
# rear doors with locking bars
box('MT_rear_doors', (0.05, BW - 0.04, BZ1 - BZ0 - 0.04), (BX1 - 0.02, 0, (BZ0 + BZ1) / 2), M['box_white'], bv=0.01)
for y in (-0.85, -0.3, 0.3, 0.85):
    cyl(f'MT_lockbar_{y}', 0.022, BZ1 - BZ0 - 0.1, (BX1 + 0.03, y, (BZ0 + BZ1) / 2), M['alu'], 'Z', 16)
    box(f'MT_lockhandle_{y}', (0.04, 0.22, 0.05), (BX1 + 0.06, y + 0.1, 2.0), M['alu'], bv=0.01)

# curve objects to meshes (for baking)
for o in list(COL.objects):
    if o.type == 'CURVE':
        bpy.context.view_layer.objects.active = o
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
            bpy.ops.object.convert(target='MESH')
for o in list(COL.objects):
    if o.type == 'MESH': apply_mods(o)
print('objects', len(COL.objects))
bpy.ops.wm.save_as_mainfile(filepath=out)
