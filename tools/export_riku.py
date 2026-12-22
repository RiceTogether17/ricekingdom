"""Blender 4.3+ package for the offline original Riku sculpt."""
import bpy, bmesh, numpy as np, os, math
from pathlib import Path
out=Path(os.environ.get('RIKU_BAKE_DIR','/tmp/riku-bake'))
target=Path(os.environ.get('RIKU_ASSET','assets/riku-sculpt.glb')).resolve()
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def material(name,colour,normal,rough=None,r=.45):
 m=bpy.data.materials.new(name);m.use_nodes=True
 tree=m.node_tree; nodes=tree.nodes;links=tree.links
 p=nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=r;p.inputs['Metallic'].default_value=0
 def tex(fname,non=False):
  node=nodes.new('ShaderNodeTexImage');node.image=bpy.data.images.load(str(out/fname),check_existing=True);node.image.colorspace_settings.name='Non-Color' if non else 'sRGB';return node
 c=tex(colour);links.new(c.outputs['Color'],p.inputs['Base Color'])
 norm=tex(normal,True);n=nodes.new('ShaderNodeNormalMap');links.new(norm.outputs['Color'],n.inputs['Color']);links.new(n.outputs['Normal'],p.inputs['Normal'])
 if rough:
  t=tex(rough,True);sep=nodes.new('ShaderNodeSeparateColor');links.new(t.outputs['Color'],sep.inputs['Color']);links.new(sep.outputs['Green'],p.inputs['Roughness']);links.new(sep.outputs['Blue'],p.inputs['Metallic'])
 return m
rice=material('Pearl rice and soy glaze','rice-colour.jpg','rice-normal.jpg','rice-rough.jpg',.33)
cloth=material('Woven charcoal headband','cloth-colour.jpg','cloth-normal.jpg',None,.84)
plain=material('Tied charcoal cloth','cloth-plain.jpg','cloth-normal.jpg',None,.85)
# Game coordinates are X across, Y up, Z forward. Blender uses Z up, and
# glTF export converts it back; (x, -z, y) maintains handedness exactly.
def xyz(p):return (float(p[0]),float(-p[2]),float(p[1]))
def meshgrid(name,file,mat):
 data=np.load(out/file);P=data['pos'];UV=data['uv'];rows,cols,_=P.shape
 verts=[xyz(p) for p in P.reshape(-1,3)]
 faces=[]
 for j in range(rows-1):
  for i in range(cols-1):
   a=j*cols+i;faces.append((a,a+1,a+cols+1,a+cols))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 # Seam shares positions but preserves duplicate UVs.
 ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat)
 uv=mesh.uv_layers.new(name='Atlas').data;flat=UV.reshape(-1,2)
 for poly in mesh.polygons:
  poly.use_smooth=True
  for loop in poly.loop_indices:uv[loop].uv=flat[mesh.loops[loop].vertex_index]
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001);bm.to_mesh(mesh);bm.free();mesh.update()
 return ob
meshgrid('Riku sculpted rice shell high','rice-mesh.npz',rice)
meshgrid('Riku sculpted rice shell low','rice-mobile.npz',rice)
meshgrid('Riku woven headband','cloth-mesh.npz',cloth)
# Back cloth knot: compressed, asymmetrical volumes whose creases continue
# into the two independent animated tails in the runtime rig.
for k,(x,y,z,sx,sy,sz,rot) in enumerate([
 (-.303,1.29,-.642,.12,.111,.086,0),
 (-.47,1.31,-.629,.173,.112,.076,-.25),
 (-.145,1.31,-.643,.166,.107,.076,.27)]):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,location=xyz((x,y,z)))
 ob=bpy.context.object;ob.name='Back knot '+str(k);ob.scale=(sx,sz,sy);ob.rotation_euler[1]=rot
 for vert in ob.data.vertices:
  p=vert.co;f=1+.045*math.sin(p.z*9+p.x*4);p.y*=f;p.z*=1+.027*math.cos(p.x*12)
 for poly in ob.data.polygons:poly.use_smooth=True
 ob.data.materials.append(plain)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
def srgb(rgb):
 return tuple((v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for v in rgb)
armPaint=bpy.data.materials.new("Sculpted rice hand");armPaint.use_nodes=True
nodes=armPaint.node_tree.nodes;links=armPaint.node_tree.links
bsdf=nodes.get("Principled BSDF");bsdf.inputs["Roughness"].default_value=.32
col=nodes.new("ShaderNodeVertexColor");col.layer_name="Color";links.new(col.outputs["Color"],bsdf.inputs["Base Color"])
for s in (-1,1):
 bits=[]
 # Thumb/palm stays attached; three separate round finger ends are fused
 # into one genuine watertight mesh by a fine voxel remesh.
 for center,scale in [
   ((s*.021,-.065,.017),(.102,.136,.103)),
   ((s*.054,-.16,.046),(.113,.116,.098)),
   ((s*.004,-.24,.089),(.044,.083,.055)),
   ((s*.055,-.265,.079),(.042,.09,.051)),
   ((s*.107,-.245,.066),(.04,.079,.047)),
 ]:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=xyz(center))
  ob=bpy.context.object;ob.scale=(scale[0],scale[2],scale[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  bits.append(ob)
 bpy.ops.object.select_all(action="DESELECT")
 for ob in bits:ob.select_set(True)
 bpy.context.view_layer.objects.active=bits[0];bpy.ops.object.join()
 ob=bpy.context.object;ob.name="Riku arm left" if s<0 else "Riku arm right"
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 ob.data.remesh_voxel_size=.009;ob.data.use_remesh_preserve_volume=True
 bpy.ops.object.voxel_remesh()
 smooth=ob.modifiers.new("Rice finger blend","SMOOTH");smooth.factor=.62;smooth.iterations=4;bpy.ops.object.modifier_apply(modifier=smooth.name)
 dec=ob.modifiers.new("Mobile hand topology","DECIMATE");dec.ratio=.48;bpy.ops.object.modifier_apply(modifier=dec.name)
 color=ob.data.color_attributes.new(name="Color",type="BYTE_COLOR",domain="POINT")
 ivory=np.array(srgb((250,238,221)));soy=np.array(srgb((140,63,21)))
 for vert in ob.data.vertices:
  x,y,z=vert.co;v=float(z);u=float(x)*s;front=float(-y)
  stain=np.clip((-u+.035*math.sin(v*29+front*25)-.012)/.10,0,1)
  stain*=np.clip((v+.265)/.08,0,1)
  a=ivory*(1-stain)+soy*stain;color.data[vert.index].color=(*a,1)
 for poly in ob.data.polygons:poly.use_smooth=True
 ob.data.materials.append(armPaint)
target.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_image_format='AUTO',export_yup=True,export_apply=True)
print('Saved',target,target.stat().st_size)
