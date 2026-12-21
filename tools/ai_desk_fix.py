import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='desk_rodin.glb'); o=[x for x in bpy.context.scene.objects if x.type=='MESH'][0]; o.name='AI_desk'
bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for im in bpy.data.images:
    if im.size[0]>2048: im.scale(2048,2048)
bpy.ops.export_scene.gltf(filepath='desk_fixed.glb', export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=88, export_yup=True)
print('ok')
