"""Derive mobile geometry from the exact studio cast. No source master writes."""
import bpy, math, numpy as np, json, sys
from pathlib import Path
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parent;out=Path(__import__('os').environ.get('STUDIO_EXPORT_DIR',str(root/'game-exports')));out.mkdir(exist_ok=True)
s=bpy.context.scene
rigs=[o for o in bpy.data.objects if o.type=='ARMATURE']
for rig in rigs:
    rig.animation_data_clear();rig.location=(0,0,0);rig.rotation_euler=(0,0,0)
    for p in rig.pose.bones:p.matrix_basis.identity()
bpy.context.view_layer.update()
def rgba(v):return np.array(v[:4],np.float32)
def ramp(m,name,x):
    r=m.node_tree.nodes.get(name).color_ramp;es=r.elements
    a,b=es[0],es[-1];f=np.clip((x-a.position)/(b.position-a.position),0,1)
    if r.interpolation=='EASE':f=f*f*(3-2*f)
    return rgba(a.color)[None,:]*(1-f[:,None])+rgba(b.color)[None,:]*f[:,None]
def attr(mesh,name,default=0):
    a=mesh.attributes.get(name); v=np.zeros(len(mesh.vertices),np.float32)+default
    if a:a.data.foreach_get('value',v)
    return v
def mix(a,b,f):return a*(1-f[:,None])+b*f[:,None]
def rice_colour(mesh,mat,giri):
    shade=attr(mesh,'kernel_shade',.4);edge=attr(mesh,'kernel_edge',.3);soy=attr(mesh,'soy_glaze')
    fac=soy if giri else np.clip((soy-.18)/.5,0,1)**1.1
    a=ramp(mat,'Color Ramp',shade)
    b=rgba((.45,.15,.025,1) if giri else (.34,.082,.009,1))
    c=mix(a,b,fac)
    if 'kernels' in mat.name:
      # The inner cooked rice tint is warm, not a hard dark crevice.
      c=mix(c,np.array([.80,.68,.52,1]),np.clip(edge,0,1)*.095*(1-fac))
    if not giri:
      nori=np.clip((attr(mesh,'nori_eyeline')-.45)/.38,0,1)*.70
      c=mix(c,np.array([.0185,.0648,.00439,1]),nori)
    c[:,:3]*=np.array([.84,.81,.77])[None,:];c[:,3]=1;return c
def category(m):
    n=m.name
    if n.startswith('Cooked rice'):return 'rice'
    if 'Printed folded' in n:return 'note'
    if 'exact 合' in n:return 'emblem'
    if 'crimson cord' in n.lower():return 'cord'
    if 'handwoven cane' in n.lower():return 'weave'
    if 'tamago' in n.lower():return 'tamago'
    if 'dumpling' in n.lower():return 'dumpling'
    if 'nori strip' in n.lower():return 'nori'
    if any(k in n.lower() for k in ['bamboo','steamer']):return 'bamboo'
    if 'woven charcoal' in n.lower() or 'fabric' in n.lower():return 'cloth'
    if 'gold' in n.lower() and 'tamago' not in n.lower():return 'metal'
    if any(v in n for v in ['eyes','catchlight','sesame','Dark mouth','Soft tongue']):return 'face'
    return 'matte'
mats={}
def simple(cat):
    if cat in mats:return mats[cat]
    m=bpy.data.materials.new('Studio '+cat);m.use_nodes=True
    n=m.node_tree.nodes;p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(1,1,1,1)
    p.inputs['Roughness'].default_value={'rice':.36,'matte':.65,'face':.45,'metal':.31,'bamboo':.48,'cloth':.86,'weave':.42,'cord':.62,'tamago':.40,'dumpling':.46,'nori':.75}[cat];p.inputs['Metallic'].default_value=.68 if cat=='metal' else 0
    v=n.new('ShaderNodeVertexColor');v.layer_name='StudioColor';m.node_tree.links.new(v.outputs['Color'],p.inputs['Base Color']);mats[cat]=m;return m
def base_colour(m,n):
    p=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
    if p.inputs['Base Color'].is_linked:
      src=p.inputs['Base Color'].links[0].from_node
      if src.type=='VALTORGB':
        c=rgba(src.color_ramp.evaluate(.55))
        return np.tile(c,(n,1))
    return np.tile(rgba(p.inputs['Base Color'].default_value),(n,1))
def texture_mat(src,cat):
    if cat in mats:return mats[cat]
    m=src.copy();m.name='Studio '+cat
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    tex=next(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE')
    m.node_tree.links.new(tex.outputs['Color'],p.inputs['Base Color'])
    # Ensure the exact emblem alpha remains visible in glTF; retain image as-is.
    if cat=='emblem':
      m.node_tree.links.new(tex.outputs['Alpha'],p.inputs['Alpha'])
      m.surface_render_method='DITHERED'
    p.inputs['Roughness'].default_value=.75
    for l in list(p.inputs['Normal'].links):m.node_tree.links.remove(l)
    mats[cat]=m;return m
def part(o):
    n=o.name.lower()
    if o.parent_bone=='Arm.L':return 'armL'
    if o.parent_bone=='Arm.R':return 'armR'
    if 'tiny toe -1' in n:return 'footL'
    if 'tiny toe 1' in n:return 'footR'
    if any(k in n for k in ('black wrapped sword grip','cotton grip overlap','recessed diamond','gold end cap','gold tsuba')):return 'grip'
    return 'body'
pivots={'body':(0,0,0),'armL':(-.70,-.20,.93),'armR':(.70,-.20,.93),'footL':(-.46,-.29,.045),'footR':(.46,-.29,.045),'grip':(-.57,.78,1.55)}
def tri_count(mesh):
    mesh.calc_loop_triangles();return len(mesh.loop_triangles)
def round_kernels(mesh,mat,giri,high):
    from mathutils.kdtree import KDTree
    nv=len(mesh.vertices);parent=list(range(nv))
    def find(i):
      while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
      return i
    for e in mesh.edges:
      a,b=e.vertices;aa,bb=find(a),find(b)
      if aa!=bb:parent[bb]=aa
    labels=np.array([find(i) for i in range(nv)])
    roots,labels=np.unique(labels,return_inverse=True)
    xyz=np.empty(nv*3,np.float32);mesh.vertices.foreach_get('co',xyz);xyz=xyz.reshape(-1,3)
    colors=rice_colour(mesh,mat,giri)
    order=np.argsort(labels);splits=np.split(order,np.cumsum(np.bincount(labels))[:-1])
    verts=[];faces=[];cols=[];analytic=[]
    nlon,nlat=(12,7) if high else (6,4)
    for ids in splits:
      pts=xyz[ids];center=pts.mean(axis=0);delta=pts-center
      _,axes=np.linalg.eigh(delta.T@delta)
      if np.linalg.det(axes)<0:axes[:,0]*=-1
      projections=delta@axes
      radii=np.maximum(np.percentile(np.abs(projections),99,axis=0),.009)
      outward=center-np.array([0,0,.78 if giri else .92]);outward/=max(1e-5,np.linalg.norm(outward))
      # Preserve length distribution; the rice is plump rather than sharp.
      # Shape compresses very slightly along the surface normal.
      axis_scale=1.-.13*(outward@axes)**2
      radii*=axis_scale*np.array([1.045,1.035,1.02])
      center-=outward*.004
      kd=KDTree(len(ids))
      for k,point in enumerate(pts):kd.insert(Vector(point),k)
      kd.balance()
      def add_vertex(unit):
        co=center+axes@(radii*np.array(unit))
        near=kd.find_n(Vector(co),4)
        w=np.array([1/(p[2]+.006) for p in near]);w/=w.sum()
        col=sum(colors[ids[p[1]]]*weight for p,weight in zip(near,w))
        verts.append(tuple(co));cols.append(col)
        nn=axes@(np.array(unit)/radii);nn/=max(np.linalg.norm(nn),1e-7);analytic.append(tuple(nn));return len(verts)-1
      start=add_vertex((0,0,1))
      rings=[]
      for k in range(1,nlat):
        th=math.pi*k/nlat
        rings.append([add_vertex((math.sin(th)*math.cos(2*math.pi*j/nlon),math.sin(th)*math.sin(2*math.pi*j/nlon),math.cos(th))) for j in range(nlon)])
      end=add_vertex((0,0,-1))
      for j in range(nlon):
        jj=(j+1)%nlon;faces.append((start,rings[0][j],rings[0][jj]))
        for k in range(len(rings)-1):
          faces.append((rings[k][j],rings[k+1][j],rings[k+1][jj],rings[k][jj]))
        faces.append((end,rings[-1][jj],rings[-1][j]))
    new=bpy.data.meshes.new(mesh.name+' rounded topology')
    new.from_pydata(verts,[],faces);new.update();new.materials.append(simple('rice'))
    if not high:
      # Analytic ellipsoid normals retain curved highlights even when the
      # rice projects to only a few pixels during mobile gameplay.
      for poly in new.polygons:poly.use_smooth=True
      new.normals_split_custom_set_from_vertices(analytic)
    a=new.color_attributes.new(name='StudioColor',type='BYTE_COLOR',domain='POINT');a.data.foreach_set('color',np.array(cols,np.float32).ravel());new.color_attributes.active_color=a
    print('ROUNDED KERNEL COMPONENTS',len(roots),'triangles',tri_count(new),flush=True)
    return new

def cord_mesh(name,points,radius,rig):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=12;cu.bevel_depth=radius;cu.bevel_resolution=3
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
    for b,co in zip(sp.bezier_points,points):b.co=co;b.handle_left_type='AUTO';b.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,cu);s.collection.objects.link(o)
    m=bpy.data.materials.get('Bamboo steamer crimson cord') or bpy.data.materials.new('Bamboo steamer crimson cord')
    m.use_nodes=True;pr=m.node_tree.nodes.get('Principled BSDF');pr.inputs['Base Color'].default_value=(.29,.017,.012,1);pr.inputs['Roughness'].default_value=.55
    cu.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH')
    o=bpy.context.object;o.parent=rig;o.matrix_parent_inverse=Matrix.Identity(4);return o

def make_woven_lid(rig):
    # Basket weave arranged as continuous north/south and east/west strips
    # over an elliptical dome. The reference has clear over/under crossings,
    # not a solid checkerboard relief.
    rx,ry=.735,.635
    top=1.747;rise=.302; spacing=.118
    N=10
    for axis in (0,1):
      for j in range(-5,6):
        fixed=j*spacing
        maxfixed=rx if axis==0 else ry
        if abs(fixed)>maxfixed-.045:continue
        half=(ry if axis==0 else rx)*math.sqrt(max(.01,1-(fixed/maxfixed)**2))
        half*=.987
        if half<.06:continue
        # Smoothed bevel cross-section around each ribbon, with actual air
        # gaps between adjacent strips and alternating heights at crossings.
        profile=[(-.5,-.18),(-.43,-.5),(.43,-.5),(.5,-.18),(.5,.18),(.43,.5),(-.43,.5),(-.5,.18)]
        width=.090 if abs(j)<4 else .083
        thick=.026
        segments=max(16,int(half*62))
        verts=[];faces=[];uvs=[]
        for i in range(segments+1):
          t=-half+2*half*i/segments
          over=(1 if axis==0 else -1)*math.cos(math.pi*(t/spacing+j))
          # Reduce undulation at ends where strips tuck under sidewall.
          envelope=min(1.,max(0.,(half-abs(t))/.065))
          for u,v in profile:
            a=fixed+u*width
            x,y=(a,t) if axis==0 else (t,a)
            r2=(x/rx)**2+(y/ry)**2
            z=top+rise*(max(0.,1-r2)**.76)+over*.024*envelope+v*thick
            verts.append((x,y,z));uvs.append((u+.5,i/max(1,segments)))
        for i in range(segments):
          for k in range(8):
            kk=(k+1)%8
            faces.append((i*8+k,i*8+kk,(i+1)*8+kk,(i+1)*8+k))
        faces.extend([tuple(range(7,-1,-1)),tuple(segments*8+i for i in range(8))])
        mesh=bpy.data.meshes.new('Handwoven cane ribbon');mesh.from_pydata(verts,[],faces);mesh.update()
        # Normals must point out for both strip orientations.
        import bmesh
        bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
        layer=mesh.uv_layers.new(name='UVMap')
        for loop in mesh.loops:layer.data[loop.index].uv=uvs[loop.vertex_index]
        m=bpy.data.materials.new('Handwoven cane '+str(axis)+' '+str(j))
        m.use_nodes=True
        randomshade=1+.09*math.sin(12.47*j+axis*5.1)
        rgb=np.array((.60,.34,.126))*randomshade
        m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*rgb,1)
        mesh.materials.append(m)
        obj=bpy.data.objects.new('Giri handwoven ribbon '+str(axis)+' '+str(j),mesh);s.collection.objects.link(obj);obj.parent=rig;obj.matrix_parent_inverse=Matrix.Identity(4)

def target_for(o,n,high):
    k=o.name.lower()
    if 'separate plump translucent' in k:return 31000 if high else 10600
    if 'soft continuous rice core' in k:return 3000 if high else 1250
    if 'arm rice kernels' in k:return 1200 if high else 620
    if 'little hand' in k:return 900 if high else 430
    if 'tamago' in k:return 5500 if high else 2600
    if 'handwoven ribbon' in k:return min(n,850 if high else 150)
    if 'sidewall' in k:return 3800 if high else 1000
    if 'bamboo band' in k:return 570 if high else 175
    if 'bamboo stave' in k:return 420 if high else 130
    if 'sesame seed' in k:return 65 if high else 18
    if 'eye shine' in k:return 90 if high else 40
    if 'point' in k:return max(40,int(n*.12))
    if 'eye' in k or 'brow' in k or 'mouth' in k or 'tongue' in k:return 800 if high else 360
    if 'emblem' in k or 'note' in k:return 1600 if high else 650
    if 'cloth wrap' in k:return 2200 if high else 900
    if 'scabbard' in k:return 1100 if high else 440
    if 'dumpling ear' in k:return 800 if high else 430
    if 'tiny toe' in k:return 120 if high else 60
    return max(40,min(n, int(n*(.16 if high else .065))))
report=[]
for rig in rigs:
 name=rig.name.split(' ')[0];giri=name=='Giri'
 if giri:
    make_woven_lid(rig)
    for side in (-1,1):
      # Two red loop attachments, as in the approved Giri sheet.
      cord_mesh('Giri red ear cord '+str(side),[(side*.62,-.32,1.49),(side*.69,-.23,1.36),(side*.746,-.116,1.22),(side*.77,-.023,1.19),(side*.727,.075,1.31),(side*.65,.18,1.49)],.014,rig)
      cord_mesh('Giri red ear cord return '+str(side),[(side*.603,-.326,1.49),(side*.671,-.25,1.36),(side*.723,-.151,1.22),(side*.747,-.044,1.18),(side*.710,.050,1.31),(side*.635,.174,1.49)],.013,rig)
 source=[o for o in bpy.data.objects if o.type=='MESH' and o.parent==rig and not (giri and any(k in o.name.lower() for k in ['meridional woven bamboo stave','concentric woven bamboo band']))]
 # Lower shoulders closer to the reference while retaining the original hat.
 # Only Giri body proportions change; Riku's reference rig remains intact.
 pivots={'body':(0,0,0),'armL':(-.644 if giri else -.70,-.20,.93),'armR':(.644 if giri else .70,-.20,.93),'footL':(-.423 if giri else -.46,-.29,.045),'footR':(.423 if giri else .46,-.29,.045),'grip':(-.57,.78,1.55)}
 for tier in ([__import__('os').environ['STUDIO_TIER']] if __import__('os').environ.get('STUDIO_TIER') else ['Low','High']):
    nodes={};bucket={};raw=0;high=tier=='High'
    for p,loc in pivots.items():
      e=bpy.data.objects.new(f'{name}_{tier}_{p}',None);s.collection.objects.link(e);e.location=loc;nodes[p]=e
    original=[]
    for o in source:
      src=o.data;mat=src.materials[0];cat=category(mat);p=part(o)
      obj=bpy.data.objects.new('tmp_'+o.name,src.copy());s.collection.objects.link(obj);obj.matrix_world=o.matrix_world.copy()
      # Transform geometry into neutral part-local space before decimating.
      width=.92 if giri and cat not in ('bamboo','weave','cord','dumpling') else 1.
      obj.data.transform(Matrix.Translation(-Vector(pivots[p]))@Matrix.Diagonal((width,1.,1.,1.))@obj.matrix_world);obj.matrix_world=Matrix.Identity(4)
      if 'green speckled eyelid seasoning' in o.name.lower():
        for vv in obj.data.vertices:vv.co.z=1.181+(vv.co.z-1.181)*.57
      if giri and ('cheerful open smile' in o.name.lower() or 'soft tongue' in o.name.lower()):
        obj.data.transform(Matrix.Diagonal((1.12,1.,1.,1.)))
      if giri and 'woven lid backing' in o.name.lower():
        # Backing remains well below the woven outer strips, not a solid
        # fake checkerboard surface. Hidden in direct light except at gaps.
        obj.data.transform(Matrix.Translation((0,0,-.025)))
      if p in ('armL','armR'):
        # Softer compact arms: narrow the outward bulge without changing the
        # rig's attachment or the length of the hand.
        obj.data.transform(Matrix.Diagonal((.86,1.,1.,1.)))
      n=tri_count(obj.data);raw+=n
      rounded='separate plump translucent' in o.name.lower()
      if rounded:
        obj.data=round_kernels(obj.data,mat,giri,high);n=tri_count(obj.data)
      if rounded:pass
      elif cat not in ('note','emblem'):
        count=len(obj.data.vertices);c=rice_colour(obj.data,mat,giri) if cat=='rice' else base_colour(mat,count)
        if cat=='bamboo':
          coords=np.array([v.co[:] for v in obj.data.vertices],np.float32)
          # Fine golden fibre variation from the actual sculpted surface, not an additional model.
          noise=.93+.07*np.sin(coords[:,2]*220+coords[:,0]*30)+.035*np.sin(coords[:,1]*510)
          if 'stave' in o.name:noise*=1.075
          if 'band' in o.name:noise*=.90
          c[:,:3]*=noise[:,None]
        if len(src.materials)>1:
          for poly in obj.data.polygons:
            mm=src.materials[poly.material_index];col=base_colour(mm,1)[0]
            for vi in poly.vertices:c[vi]=col
        a=obj.data.color_attributes.new(name='StudioColor',type='BYTE_COLOR',domain='POINT');a.data.foreach_set('color',c.ravel())
        obj.data.color_attributes.active_color=a
        obj.data.materials.clear();obj.data.materials.append(simple(cat))
        for poly in obj.data.polygons:poly.material_index=0
      else:
        obj.data.materials.clear();obj.data.materials.append(texture_mat(mat,cat))
      goal=n if rounded else min(n,target_for(o,n,high))
      if goal<n:
        bpy.context.view_layer.objects.active=obj
        d=obj.modifiers.new('Mobile topology','DECIMATE');d.ratio=goal/n;d.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=d.name)
      for poly in obj.data.polygons:poly.use_smooth=True
      bucket.setdefault((p,cat),[]).append(obj);original.append(obj)
    count=0;export=list(nodes.values());mesh_count=0
    for (p,cat),objects in bucket.items():
      bpy.ops.object.select_all(action='DESELECT')
      for o in objects:o.select_set(True)
      o=objects[0];bpy.context.view_layer.objects.active=o
      if len(objects)>1:bpy.ops.object.join()
      o.name=f'{name}_{tier}_{p}_{cat}';o.parent=nodes[p];o.matrix_parent_inverse=Matrix.Identity(4);o.location=(0,0,0)
      if cat=='rice':
        # Small, warm, geometric contact shadows from the actual neighbouring rice.
        # A few local rays preserve soft separation without black gaps.
        mm=o.data;mm.calc_loop_triangles()
        bvh=BVHTree.FromPolygons([v.co.copy() for v in mm.vertices],[tuple(t.vertices) for t in mm.loop_triangles],all_triangles=True)
        colors=mm.color_attributes['StudioColor'].data
        for v in mm.vertices:
          normal=v.normal.normalized()
          if normal.length<.1:continue
          tangent=normal.cross(Vector((0,0,1)))
          if tangent.length<.01:tangent=normal.cross(Vector((1,0,0)))
          tangent.normalize();bitangent=normal.cross(tangent);blocked=0.
          for k in range(3):
            a=k*2.094395+v.index*.618034
            d=(normal*.81+(tangent*math.cos(a)+bitangent*math.sin(a))*.586).normalized()
            hit,norm,idx,dist=bvh.ray_cast(v.co+normal*.003,d,.075)
            if hit is not None:blocked+=max(0,1-dist/.075)
          shade=1-.11*blocked/3
          c=list(colors[v.index].color);colors[v.index].color=(c[0]*shade,c[1]*shade*.993,c[2]*shade*.986,1)
      count+=tri_count(o.data);export.append(o);mesh_count+=1
    bpy.ops.object.select_all(action='DESELECT')
    for e in export:e.select_set(True)
    f=out/f'{name.lower()}-{tier.lower()}.glb'
    bpy.ops.export_scene.gltf(filepath=str(f),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_materials='EXPORT',export_image_format='AUTO',export_apply=True,export_extras=False)
    r=dict(name=name,tier=tier,originalTriangles=raw,triangles=count,meshes=mesh_count,bytes=f.stat().st_size);report.append(r);print('STUDIO ASSET',r,flush=True)
    for e in export:bpy.data.objects.remove(e,do_unlink=True)
    (out/'asset-qc.json').write_text(json.dumps(report,indent=2))
