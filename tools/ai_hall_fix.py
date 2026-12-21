import bpy, bmesh, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
bpy.ops.import_scene.gltf(filepath='hall_b.glb'); o=[x for x in S.objects if x.type=='MESH'][0]; o.name='AI_hall'
bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
P=np.array([v.co[:] for v in o.data.vertices]); print('bbox',P.min(0),P.max(0))
nt=o.data.materials[0].node_tree; bsdf=nt.nodes['Principled BSDF']
img=bsdf.inputs['Base Color'].links[0].from_node.image; W,H=img.size; print('base', img.name, W, H)
px=np.array(img.pixels[:],dtype=np.float32).reshape(H,W,img.channels)
bm=bmesh.new(); bm.from_mesh(o.data); uv=bm.loops.layers.uv.active
blue=[]
for f in bm.faces:
    u=sum(l[uv].uv.x for l in f.loops)/len(f.loops); v=sum(l[uv].uv.y for l in f.loops)/len(f.loops)
    c=px[min(H-1,int(v*H)),min(W-1,int(u*W))][:3]
    if c[2]>c[0]+0.08 and c[2]>c[1]+0.03: blue.append(f)
cx=np.array([f.calc_center_median().x for f in blue]); hh,ee=np.histogram(cx,bins=40); print([(round(ee[i],3),hh[i]) for i in range(40)]); xm=0.0; print('blue faces',len(blue),'split x',xm)
right=[f for f,x in zip(blue,cx) if x>xm+0.01]
# raster the right lid's UV triangles into a mask and turn its blue pixels into black plastic (keeping the shading)
m=np.zeros((H,W),bool)
def tri(a,b,c):
    x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int)-1; x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+1
    x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,W-1),min(y1,H-1)
    X,Y=np.meshgrid(np.arange(x0,x1+1)+0.5,np.arange(y0,y1+1)+0.5)
    d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(d)<1e-9: return
    l1=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d; l2=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; l3=1-l1-l2
    e=-0.6; m[y0:y1+1,x0:x1+1]|=(l1>=e)&(l2>=e)&(l3>=e)
for f in right:
    q=[np.array((l[uv].uv.x*W, l[uv].uv.y*H)) for l in f.loops]
    for i in range(1,len(q)-1): tri(q[0],q[i],q[i+1])
rgb=px[:,:,:3]; isb=(rgb[:,:,2]>rgb[:,:,0]+0.05)&(rgb[:,:,2]>rgb[:,:,1]+0.02)&m
lum=(0.3*rgb[:,:,0]+0.6*rgb[:,:,1]+0.1*rgb[:,:,2])
dark=np.clip(lum*0.32,0,1)
for k in range(3): rgb[:,:,k]=np.where(isb,dark,rgb[:,:,k])
px[:,:,:3]=rgb; img.pixels=px.ravel().tolist(); print('recoloured px', int(isb.sum()))
bm.free()
for im in bpy.data.images:
    if im.size[0]>2048: im.scale(2048,2048)
bpy.ops.export_scene.gltf(filepath='hall_fixed.glb', export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=88, export_yup=True)
print('ok')
