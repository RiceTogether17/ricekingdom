import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import rikuBytes from "./assets/riku-sculpt.glb";
import giriBytes from "./assets/giri-sculpt.glb";

// True reference-derived Meshy master geometry, with the final locally edited
// atlas. Each file shares one set of atlas textures between three mesh LODs.
// The complete character is imported as one skinned rig: do not bolt the
// procedural face, feet, note, eyebrows, hat or katana on a second time.
import { limbWeights } from "./characterRig.js";
const size=.94,ground=.9512;
const srcToGame=(x,y,z)=>new T.Vector3(x*size,(y+ground)*size,z*size);
function floatAttribute(a){
 const result=new Float32Array(a.count*a.itemSize);
 for(let i=0;i<a.count;i++){
  result[i*a.itemSize]=a.getX(i);
  if(a.itemSize>1)result[i*a.itemSize+1]=a.getY(i);
  if(a.itemSize>2)result[i*a.itemSize+2]=a.getZ(i);
  if(a.itemSize>3)result[i*a.itemSize+3]=a.getW(i);
 }
 return new T.BufferAttribute(result,a.itemSize);
}
function riceLight(material){
 // A gentle, view-dependent warm wrap on bright neutral grains only. Avoid
 // global tint or transparent/refraction passes: preserve print and eyebrows.
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
    float chroma=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b);
    float pearl=smoothstep(.32,.63,diffuseColor.g)*(1.-smoothstep(.10,.30,chroma));
    float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.0);
    float wrap=0.;
    #if NUM_DIR_LIGHTS > 0
       float nl=dot(normal,directionalLights[0].direction);
       wrap=max(0.,max(0.,nl*.55+.45)-max(0.,nl));
    #endif
    outgoingLight+=diffuseColor.rgb*pearl*(rim*vec3(.10,.071,.048)+wrap*vec3(.19,.125,.076));
    #include <opaque_fragment>
  `);
 };
 material.customProgramCacheKey=()=> "onigiri-pearl-wrap-20261222";
 return material;
}
async function loadSculpt(bytes,name,giri){
 try{
  const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
  const gltf=await new Promise((resolve,reject)=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(buffer,"",resolve,reject));
  gltf.scene.updateMatrixWorld(true);
  const model=new T.Group(),base=new T.Bone();
  model.name=name+" integrated character";
  base.name=name+" torso";
  model.add(base);
  const armX=giri ? .64 : .70;
  const arms=[-1,1].map(s=>{
    const b=new T.Bone();b.name=(s<0?"left":"right")+" arm";
    b.position.copy(srcToGame(s*armX,-.24,.21));base.add(b);return b;
  });
  const feet=[-1,1].map(s=>{
    const b=new T.Bone();b.name=(s<0?"left":"right")+" foot";
    b.position.copy(srcToGame(s*.43,-.885,.30));base.add(b);return b;
  });
  const gripBone=new T.Bone();gripBone.name="sheathed grip";
  gripBone.position.copy(srcToGame(-.54,.43,-.39));base.add(gripBone);
  const bones=[base,...arms,...feet,gripBone];
  const found={};
  gltf.scene.traverse(m=>{
   if(!m.isMesh)return;
   const tier=m.name.toLowerCase().match(/(low|medium|high)$/)?.[1];
   if(tier)found[tier]=m;
  });
  if(!found.low||!found.medium||!found.high)throw Error("Missing character LOD");
  const physical=riceLight(found.high.material);
  // The less expensive mobile material retains the atlas and detailed normal
  // map. High alone uses the source's separate textured clearcoat pass.
  const cheap=riceLight(new T.MeshStandardMaterial({
   name:name+" mobile pearl",
   color:physical.color,map:physical.map,normalMap:physical.normalMap,
   normalScale:physical.normalScale,roughness:physical.roughness,
   roughnessMap:physical.roughnessMap,metalness:physical.metalness,
   metalnessMap:physical.metalnessMap,side:physical.side
  }));
  const levels=[];
  for(const tier of ["low","medium","high"]){
   const source=found[tier],geo=source.geometry;
   const geometry=new T.BufferGeometry();
   const p=floatAttribute(geo.getAttribute("position")),n=floatAttribute(geo.getAttribute("normal")),uv=floatAttribute(geo.getAttribute("uv"));
   p.applyMatrix4(source.matrixWorld);
   const nmat=new T.Matrix3().getNormalMatrix(source.matrixWorld);n.applyNormalMatrix(nmat);
   const joints=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const {joint,amount}=limbWeights(x,y,z,giri);
    joints[4*i]=0;joints[4*i+1]=joint;
    weights[4*i]=1-amount;weights[4*i+1]=amount;
    p.setXYZ(i,x*size,(y+ground)*size,z*size);
   }
   geometry.setIndex(geo.getIndex());
   geometry.setAttribute("position",p);geometry.setAttribute("normal",n);geometry.setAttribute("uv",uv);
   geometry.setAttribute("skinIndex",new T.Uint16BufferAttribute(joints,4));
   geometry.setAttribute("skinWeight",new T.Float32BufferAttribute(weights,4));
   geometry.computeBoundingSphere();
   const mesh=new T.SkinnedMesh(geometry,tier==="high"?physical:cheap);
   mesh.name=name+" "+tier;mesh.frustumCulled=false;
   model.add(mesh);levels.push(mesh);
  }
  model.updateMatrixWorld(true);
  const skel=new T.Skeleton(bones);
  for(const mesh of levels)mesh.bind(skel);
  const detail=tier=>levels.forEach((m,i)=>{m.visible=i===tier});
  detail(0);
  return {model,hands:arms,feet,detail,gripBone,restFeet:feet.map(b=>b.position.clone()),levels,integrated:true};
 }catch(error){
  console.warn("Embedded "+name+" character unavailable; using original rig.",error);
  return null;
 }
}
export function loadRikuSculpt(){return loadSculpt(rikuBytes,"Riku",false)}
export function loadGiriSculpt(){return loadSculpt(giriBytes,"Giri",true)}
