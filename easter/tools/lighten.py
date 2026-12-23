# Tripoの重いGLBを 軽くする: Blender --background --python lighten.py -- <元.glb> <出力.glb> <三角の数> <絵の大きさ>
import bpy,sys
src,out,tris,tex=sys.argv[sys.argv.index('--')+1:];tris=int(tris);tex=int(tex)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ms=[o for o in bpy.data.objects if o.type=='MESH'];n=sum(len(o.data.polygons) for o in ms);print('SRC',n,[o.dimensions[:] for o in ms])
for o in ms:
    bpy.context.view_layer.objects.active=o
    m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,tris/n);bpy.ops.object.modifier_apply(modifier='d')
for mat in bpy.data.materials: # 色だけ のこす（でこぼこ・つやの絵は つかわない）
    if not mat.node_tree:continue
    b=next((x for x in mat.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
    if not b:continue
    for k in ('Normal','Roughness','Metallic'):
        for l in list(b.inputs[k].links):mat.node_tree.links.remove(l)
    b.inputs['Roughness'].default_value=.62;b.inputs['Metallic'].default_value=0
for i in bpy.data.images:
    if i.size[0]>tex:i.scale(tex,tex)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_apply=True)
print('OUT',sum(len(o.data.polygons) for o in ms))
