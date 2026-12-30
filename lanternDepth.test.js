import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {scenicOffset} from './lanternDepthLayout.js';
const bounds=(x0,x1,z0,z1)=>({min:{x:x0,z:z0},max:{x:x1,z:z1}});
test('full scenic bounds never enter the path, east garden or northern shrine court',()=>{
 const left=bounds(-11,-3,12,19),lo=scenicOffset(left,'side',-1);assert.ok(left.max.x+lo.x<=-5.65);
 const right=bounds(4,12,12,19),ro=scenicOffset(right,'side',1);assert.ok(right.min.x+ro.x>=5.65);
 const garden=bounds(10,18,5,8),go=scenicOffset(garden,'side',1,13.3);assert.ok(garden.min.x+go.x>=13.3);
 const shrine=bounds(-4,4,-39,-24),so=scenicOffset(shrine,'back',0);assert.ok(shrine.max.z+so.z<=-29.2);
 assert.deepEqual(scenicOffset(bounds(-6,6,-43,-31),'back',0),{x:0,z:0});
});
test('the sculpted depth assets keep embedded PBR maps, grounded geometry and bounded file size',()=>{
 let bytes=0;
 for(const [name,max] of [['lantern-bell-temple.glb',14000],['lantern-maple.glb',12500],['lantern-cliff.glb',7000]]){
  const b=fs.readFileSync(new URL('./assets/'+name,import.meta.url));bytes+=b.length;assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
  const n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n).toString()),p=j.meshes[0].primitives[0];
  assert.equal(j.meshes.length,2);assert.equal(j.materials.length,1);
  const far=j.meshes[j.nodes.find(n=>n.name.startsWith('Far-')).mesh].primitives[0];
  assert.ok(j.accessors[far.indices].count/3<max*.4);
  assert.ok(j.accessors[p.indices].count/3<=max);assert.ok(j.materials[0].normalTexture&&j.materials[0].pbrMetallicRoughness.metallicRoughnessTexture);
  assert.ok(j.images.length===3&&j.images.every(i=>i.bufferView!=null&&!i.uri));const position=j.accessors[p.attributes.POSITION];assert.ok(Math.abs(position.min[1])<.002&&Math.abs(position.max[1]-1)<.002);
 }
 assert.ok(bytes<2500000);
});
