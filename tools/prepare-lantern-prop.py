import bpy,sys,json,mathutils
from mathutils import Vector,Matrix
inp,out,*opts=sys.argv[sys.argv.index('--')+1:]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=inp)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
if not meshes: raise RuntimeError('No mesh')
points=[o.matrix_world @ Vector(v) for o in meshes for v in o.bound_box]
lo=Vector([min(v[i] for v in points) for i in range(3)]);hi=Vector([max(v[i] for v in points) for i in range(3)])
size=hi-lo
center=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))
# Preserve the source mesh, UVs and normals. Set the exported origin on its grounded base.
mat=Matrix.Scale(1/size.z,4) @ Matrix.Translation(-center)
for o in meshes:
    old=o.matrix_world.copy();o.parent=None;o.matrix_world=mat @ old
    for p in o.data.polygons: p.use_smooth=True
for o in list(bpy.context.scene.objects):
    if o not in meshes: bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active=meshes[0]
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
tris=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
if opts:
    ratio=float(opts[0]);assert 0<ratio<1
    for idx,o in enumerate(meshes):
        o.name=f'Detail-{idx}'
        low=o.copy();low.data=o.data.copy();bpy.context.collection.objects.link(low);low.name=f'Far-{idx}'
        bpy.context.view_layer.objects.active=low;low.select_set(True)
        modifier=low.modifiers.new('Far geometry budget','DECIMATE');modifier.ratio=ratio
        bpy.ops.object.modifier_apply(modifier=modifier.name)
        print('LOD_MEASURE',low.name,sum(len(p.vertices)-2 for p in low.data.polygons))
    bpy.ops.object.select_all(action='SELECT')
print('PROP_MEASURE',json.dumps({'original_extents_blender':list(size),'normalised_height':1,'triangles':tris,'materials':sum(len(o.material_slots) for o in meshes)}))
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_yup=True,export_image_format='AUTO',export_texcoords=True,export_normals=True,export_materials='EXPORT')
