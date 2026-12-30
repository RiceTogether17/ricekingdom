import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
function asset(name){
  const b=fs.readFileSync(new URL('./assets/'+name,import.meta.url));assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
  const n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n).toString());return {b,j};
}
test('authored Lantern props retain grounded indexed geometry and embedded PBR maps at mobile sizes',()=>{
  for(const [name,budget] of [['lantern-artisan-house.glb',15000],['lantern-stone-wall.glb',8000]]){
    const {b,j}=asset(name);assert.ok(b.length<1500000);assert.equal(j.meshes.length,1);assert.equal(j.materials.length,1);
    const p=j.meshes[0].primitives[0],positions=j.accessors[p.attributes.POSITION];
    assert.ok(j.accessors[p.indices].count/3<=budget);assert.ok(p.attributes.NORMAL!=null&&p.attributes.TEXCOORD_0!=null);
    assert.ok(Math.abs(positions.min[1])<.002&&Math.abs(positions.max[1]-1)<.002,'asset origin is grounded, normalised height');
    assert.equal(j.images.length,3);assert.ok(j.images.every(i=>i.bufferView!=null&&!i.uri));
    assert.ok(j.materials[0].normalTexture&&j.materials[0].pbrMetallicRoughness.metallicRoughnessTexture);
    assert.ok(j.bufferViews.every(v=>(v.byteOffset||0)+v.byteLength<=j.buffers[0].byteLength));
  }
});
test('new paving and authored models add less than 3 MB of embedded media',()=>{
 const sizes=['lantern-paving.jpg','lantern-paving-normal.jpg','lantern-artisan-house.glb','lantern-stone-wall.glb'].map(n=>fs.statSync(new URL('./assets/'+n,import.meta.url)).size);assert.ok(sizes.reduce((a,b)=>a+b,0)<3000000);
});
