import bpy, bmesh, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
bpy.ops.import_scene.gltf(filepath='bin_ai.glb'); o=[x for x in S.objects if x.type=='MESH'][0]; o.name='AI_satino_bin'
bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
P=np.array([v.co[:] for v in o.data.vertices]); print('bbox', P.min(0), P.max(0))
img=[n.image for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image and 'base' in (n.image.name+n.label+n.name).lower()] or [n.image for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE']
img=img[0]; W,H=img.size; px=np.array(img.pixels[:]).reshape(H,W,img.channels); print('img', img.name, W, H)
bm=bmesh.new(); bm.from_mesh(o.data); uv=bm.loops.layers.uv.active
ymid=(P[:,1].min()+P[:,1].max())/2
dead=[]
for f in bm.faces:
    u=sum(l[uv].uv.x for l in f.loops)/len(f.loops); v=sum(l[uv].uv.y for l in f.loops)/len(f.loops)
    c=px[min(H-1,max(0,int(v*H))), min(W-1,max(0,int(u*W)))][:3]; lum=0.3*c[0]+0.6*c[1]+0.1*c[2]
    cy=f.calc_center_median().y
    if (lum>0.25 and cy>ymid-0.05) or cy>0.138: dead.append(f)
print('light faces', len(dead), 'of', len(bm.faces))
bmesh.ops.delete(bm, geom=dead, context='FACES'); bm.to_mesh(o.data); bm.free()
# close the back with a flat black panel in the outline of the body (convex hull of the remaining vertices seen from behind)
import mathutils
Q=np.array([v.co[:] for v in o.data.vertices]); yb=0.138
pts=[mathutils.Vector((x,z)) for x,z in Q[(Q[:,1]>0.115)&(Q[:,1]<=0.14)][:,[0,2]]]; hi=mathutils.geometry.convex_hull_2d(pts); ring=np.array([pts[i][:] for i in hi])
c=ring.mean(0); ring=c+(ring-c)*0.99
me=bpy.data.meshes.new('back'); me.from_pydata([(x,yb,z) for x,z in ring],[],[list(range(len(ring)))]); me.update()
bo=bpy.data.objects.new('AI_satino_bin_back',me); S.collection.objects.link(bo)
m=bpy.data.materials.new('BIN_back'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(0.03,0.03,0.035,1); b.inputs['Roughness'].default_value=0.5; me.materials.append(m)
print('back at y', yb, len(ring))
for im in bpy.data.images:
    if im.size[0]>1024: im.scale(1024,1024)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath='bin_fixed.glb', export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=88, export_yup=True)
print('ok')
