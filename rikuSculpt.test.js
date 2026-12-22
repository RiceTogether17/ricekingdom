import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Riku sculpt is self contained, within size and triangle budgets', () => {
  const bytes = fs.readFileSync(new URL('./assets/riku-sculpt.glb', import.meta.url));
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  assert.ok(bytes.length <= 2_100_000, 'single original sculpt is around 2 MB');
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  assert.ok(json.buffers.every(b => !b.uri), 'no separate mesh fetch');
  assert.ok(json.images.every(i => !i.uri && i.bufferView != null), 'all texture atlases are embedded');
  assert.ok(json.meshes.some(m => m.name.includes('rice shell')));
  assert.ok(json.meshes.some(m => m.name.includes('headband')));
  const triangles = json.meshes.flatMap(m=>m.primitives)
    .reduce((sum, p) => sum + json.accessors[p.indices].count / 3, 0);
  assert.ok(triangles < 105_000, 'two LODs plus fused hands stay bounded');
  const large=json.meshes.find(m=>m.name.includes("shell high")),small=json.meshes.find(m=>m.name.includes("shell low"));
  const tri=m=>json.accessors[m.primitives[0].indices].count/3;
  assert.ok(tri(small)<20_000 && tri(large)>tri(small)*2, 'mobile and studio use distinct geometries');
  assert.ok(json.extensionsUsed.includes("EXT_meshopt_compression"));
  assert.equal(json.nodes.filter(n=>/^Riku arm (left|right)$/.test(n.name)).length,2);
});
