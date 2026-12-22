// Offline asset-authoring script. Uses the separately saved, user-approved
// high-resolution masters; never checks them into this game repository.
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
const require=createRequire(process.env.OPT_DEPS||'/tmp/rk-opt/package.json');
const {NodeIO}=await import(require.resolve('@gltf-transform/core'));
const {ALL_EXTENSIONS}=await import(require.resolve('@gltf-transform/extensions'));
const {prune,meshopt}=await import(require.resolve('@gltf-transform/functions'));
const {MeshoptSimplifier:S,MeshoptEncoder:E,MeshoptDecoder:D}=await import(require.resolve('meshoptimizer'));
const sharp=require('sharp');
await Promise.all([S.ready,E.ready,D.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':E,'meshopt.decoder':D});
const name=process.argv[2],source=process.argv[3],out=process.argv[4];
const doc=await io.read(source),root=doc.getRoot(),orig=root.listMeshes()[0],prim=orig.listPrimitives()[0],material=prim.getMaterial();
const pos=prim.getAttribute('POSITION').getArray(),norm=prim.getAttribute('NORMAL').getArray(),uv=prim.getAttribute('TEXCOORD_0').getArray(),count=pos.length/3;
let index=new Uint32Array(prim.getIndices().getArray()),attributes=new Float32Array(count*5);
for(let i=0;i<count;i++){
 attributes.set(norm.subarray(i*3,i*3+3),i*5);attributes.set(uv.subarray(i*2,i*2+2),i*5+3);
}
const buffer=root.listBuffers()[0],scene=root.listScenes()[0];
const targets=[['high',90000,.025],['medium',35000,.04],['low',16000,.065]];
for(const [tier,target,error] of targets){
 let reduced,err;
 // Protect texture seams and use attribute-aware decimation. Texture coordinates
 // receive high weight because headband lettering and each face must stay legible.
 [reduced,err]=S.simplifyWithAttributes(index,pos,3,attributes,5,[.35,.35,.35,7,7],null,target*3,error,['Prune']);
 console.log(name,tier,'initial',reduced.length/3,'error',err);
 if(reduced.length>target*3*1.45){
  // Seam topology can prevent the exact requested triangle budget. Allow
  // edge collapse only under the same high attribute penalty; compare renders.
  [reduced,err]=S.simplifyWithAttributes(index,pos,3,attributes,5,[.4,.4,.4,9,9],null,target*3,error,['Prune','Permissive']);
 }
 console.log(name,tier,'final',reduced.length/3,'error',err);
 const nextIndex=reduced.slice(); index=reduced;
 const [remap,n]=S.compactMesh(nextIndex); const p=new Float32Array(n*3),nn=new Float32Array(n*3),uu=new Float32Array(n*2);
 for(let i=0;i<remap.length;i++){const j=remap[i];if(j===0xffffffff)continue;p.set(pos.subarray(3*i,3*i+3),3*j);nn.set(norm.subarray(3*i,3*i+3),3*j);uu.set(uv.subarray(2*i,2*i+2),2*j)}
 const g=doc.createPrimitive().setMaterial(material)
  .setAttribute('POSITION',doc.createAccessor(name+' '+tier+' positions').setType('VEC3').setArray(p).setBuffer(buffer))
  .setAttribute('NORMAL',doc.createAccessor(name+' '+tier+' normals').setType('VEC3').setArray(nn).setBuffer(buffer))
  .setAttribute('TEXCOORD_0',doc.createAccessor(name+' '+tier+' UV').setType('VEC2').setArray(uu).setBuffer(buffer))
  .setIndices(doc.createAccessor(name+' '+tier+' indices').setType('SCALAR').setArray(n>65535?nextIndex:new Uint16Array(nextIndex)).setBuffer(buffer));
 const m=doc.createMesh(name+' integrated '+tier).addPrimitive(g);
 scene.addChild(doc.createNode(name+' integrated '+tier).setMesh(m));
}
for(const node of root.listNodes().filter(n=>n.getMesh()===orig))node.dispose();
orig.dispose();
await doc.transform(prune({keepLeaves:false}));
for(const [i,tex] of root.listTextures().entries()){
 const full=tex===material.getBaseColorTexture()||tex===material.getNormalTexture();
 const max=full?2048:1024;
 const image=Buffer.from(tex.getImage());const meta=await sharp(image).metadata();
 const jpeg=await sharp(image).resize(max,max,{fit:'inside',withoutEnlargement:true}).jpeg({quality:tex===material.getBaseColorTexture()?91:tex===material.getNormalTexture()?85:88,chromaSubsampling:'4:4:4'}).toBuffer();
 tex.setImage(new Uint8Array(jpeg)).setMimeType('image/jpeg').setName(name+' atlas '+i);console.log(name,'atlas',i,meta.width,meta.height,'->',max,jpeg.length);
}
await doc.transform(meshopt({encoder:E,level:'medium',quantizePosition:14,quantizeTexcoord:14,quantizeNormal:10}));
await io.write(out,doc);console.log(name,'output',(await fs.stat(out)).size);
