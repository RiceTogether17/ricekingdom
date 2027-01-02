import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

function read(name,tier){
 const b=fs.readFileSync(new URL('./assets/studio-'+name+'-'+tier+'.glb',import.meta.url));
 assert.equal(b.toString('ascii',0,4),'glTF');
 assert.equal(b.readUInt32LE(8),b.length);
 const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 const triangles=j.meshes.reduce((n,m)=>n+m.primitives.reduce((sum,p)=>sum+j.accessors[p.indices].count/3,0),0);
 return {b,j,triangles};
}
for(const name of ['riku','giri']){
 test(name+' studio LODs retain exact rig pivots and bounded offline mesh sizes',()=>{
   const low=read(name,'low'),high=read(name,'high');
   assert.ok(low.triangles<36000&&high.triangles<(name==="giri"?112000:110000)&&high.triangles>low.triangles*1.8);
   assert.ok(low.b.length+high.b.length<4_100_000);
   for(const model of [low,high]){
      assert.ok(model.j.buffers.every(b=>!b.uri));
      assert.ok((model.j.images??[]).every(i=>!i.uri&&i.bufferView!=null));
      assert.ok(model.j.meshes.length<=14);
      for(const m of model.j.meshes)for(const p of m.primitives){
        assert.ok(p.attributes.POSITION!=null&&p.attributes.NORMAL!=null);
        assert.ok(p.attributes.COLOR_0!=null||p.attributes.TEXCOORD_0!=null);
      }
   }
   for(const part of ['body','armL','armR','footL','footR','grip']){
      const l=low.j.nodes.find(n=>n.name.endsWith('_Low_'+part));
      const h=high.j.nodes.find(n=>n.name.endsWith('_High_'+part));
      assert.ok(l&&h);assert.deepEqual(l.translation,h.translation);
      if(part!=='grip'||name==='riku')assert.ok(l.children?.length&&h.children?.length);
   }
   for(const model of [low,high]){
      if(name==='riku'){
        assert.equal(model.j.images.length,2);
        assert.ok(model.j.images.some(i=>i.name==='riku-emblem-alpha'));
        assert.ok(model.j.images.some(i=>i.name==='riku-note-reference'));
      }
   }
 });
}

test('Giri woven steamer retains actual ribbon UVs, separate cords and food materials',()=>{
  for(const tier of ['low','high']){
    const model=read('giri',tier).j;
    for(const kind of ['weave','bamboo','cord','tamago','dumpling','nori','rice']){
      const node=model.nodes.find(n=>n.name.endsWith('_body_'+kind));
      assert.ok(node&&node.mesh!=null,'Missing separately shaded '+kind);
      const primitive=model.meshes[node.mesh].primitives[0];
      assert.ok(primitive.attributes.COLOR_0!=null);
      if(kind==='weave'){
        assert.ok(primitive.attributes.TEXCOORD_0!=null);
        assert.ok(model.accessors[primitive.indices].count/3>1000);
      }
    }
  }
});

test('portrait gallery makes room for Riku’s sword as the model turns',async()=>{
  const {galleryDistance}=await import('./layout.js');
  const aspect=390/844;
  const face=galleryDistance(0,aspect,0);
  assert.equal(face,7.85/aspect);
  assert.ok(galleryDistance(0,aspect,Math.PI/4)>face*1.08);
  assert.equal(galleryDistance(0,844/390,Math.PI/2),9.2);
  assert.equal(galleryDistance(1,aspect,Math.PI/2),galleryDistance(1,aspect,0));
});
