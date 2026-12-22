import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { limbWeights } from './characterRig.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
await MeshoptDecoder.ready;
function asset(name){
 const bytes=fs.readFileSync(new URL('./assets/'+name+'-sculpt.glb',import.meta.url));
 assert.equal(bytes.toString('ascii',0,4),'glTF');
 assert.equal(bytes.readUInt32LE(4),2);
 assert.equal(bytes.readUInt32LE(8),bytes.length);
 const jsonLen=bytes.readUInt32LE(12);
 const json=JSON.parse(bytes.subarray(20,20+jsonLen).toString());
 return {bytes,json,bin:20+jsonLen+8};
}
for(const name of ['riku','giri']){
 test(name+' embedded source-derived LODs and all three material atlases stay bounded',()=>{
  const {bytes,json}=asset(name);
  assert.ok(bytes.length<=4_500_000);
  assert.ok(json.buffers.every(b=>!b.uri||b.extensions?.EXT_meshopt_compression?.fallback));
  assert.ok(json.images.length===3&&json.images.every(i=>!i.uri&&i.bufferView!=null));
  assert.ok(json.extensionsUsed.includes('KHR_materials_specular'));
  assert.equal(json.materials.length,1);
  const material=json.materials[0],pbr=material.pbrMetallicRoughness;
  assert.equal(new Set([pbr.baseColorTexture.index,pbr.metallicRoughnessTexture.index,material.normalTexture.index]).size,3);
  assert.equal(pbr.metallicFactor,.15);
  assert.equal(material.normalTexture.scale,.42);
  assert.equal(material.extensions.KHR_materials_specular.specularFactor,.65);
  assert.ok(json.extensionsUsed.includes('EXT_meshopt_compression'));
  assert.equal(json.meshes.length,3);
  const tri=t=>json.accessors[json.meshes.find(m=>m.name.endsWith(t)).primitives[0].indices].count/3;
  assert.ok(tri('low')<=17_000&&tri('medium')<=36_000&&tri('high')<=92_000);
  assert.ok(tri('high')>tri('low')*5&&tri('medium')>tri('low')*2);
  assert.ok(tri('low')+tri('medium')+tri('high')<145_000);
 });
 test(name+' meshopt position and index buffers actually decode for each LOD',()=>{
  const {bytes,json,bin}=asset(name);
  for(const mesh of json.meshes){
   const p=mesh.primitives[0];
   for(const accIndex of [p.attributes.POSITION,p.attributes.NORMAL,p.attributes.TEXCOORD_0,p.indices]){
    const a=json.accessors[accIndex],v=json.bufferViews[a.bufferView],ext=v.extensions.EXT_meshopt_compression;
    assert.ok(ext&&ext.count>=a.count);
    const enc=bytes.subarray(bin+(ext.byteOffset??0),bin+(ext.byteOffset??0)+ext.byteLength);
    const decoded=new Uint8Array(ext.count*ext.byteStride);
    MeshoptDecoder.decodeGltfBuffer(decoded,ext.count,ext.byteStride,enc,ext.mode,ext.filter??'NONE');
    assert.ok(decoded.some(x=>x!==0),'nonempty encoded geometry');
   }
  }
 });
}
test('integrated rigs preserve the torso and keep arm and foot weights local',()=>{
 for(const giri of [false,true]){
  const eye=limbWeights(.25,.13,.6,giri),note=limbWeights(.15,-.40,.7,giri);
  assert.equal(eye.amount,0);assert.equal(note.amount,0);
  const right=limbWeights(.86,-.4,.25,giri),left=limbWeights(-.86,-.4,.25,giri);
  assert.equal(right.joint,2);assert.equal(left.joint,1);assert.ok(right.amount>.8&&left.amount>.8);
  const foot=limbWeights(.46,-.94,.4,giri);assert.equal(foot.joint,4);assert.ok(foot.amount>.7);
  assert.ok(limbWeights(-.74,.75,-.45,giri).amount===(giri?0:1));
 }
});
test('combined character LOD assets leave room for a <15 MB offline game',()=>{
 const r=asset('riku').bytes.length,g=asset('giri').bytes.length;
 assert.ok(r+g<9_000_000);
});
