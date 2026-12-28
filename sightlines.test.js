import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { blocksSightline, makeOccluder, clearSightlines } from "./sightlines.js";
import { create } from "./quest.js";
import { followCamera } from "./camera.js";

const v = (x,y,z) => new T.Vector3(x,y,z);
const subject = { x:0, y:0, z:0, half:.85, top:1.8 };
function prop(x,y,z,dx,dy,dz) {
  const group = new T.Group();
  const mesh = new T.Mesh(new T.BoxGeometry(dx,dy,dz));
  mesh.position.set(x,y,z);
  group.add(mesh);
  return makeOccluder(group);
}
test("foreground canopy clears immediately but trees beyond the fight remain visible", () => {
  const camera={position:v(0,7,10)};
  const canopy=prop(0,4,5,4,3,4), background=prop(0,4,-7,4,3,4), side=prop(-9,4,5,4,3,4);
  clearSightlines([canopy,background,side],camera,[subject]);
  assert.equal(canopy.root.visible,false);
  assert.equal(background.root.visible,true);
  assert.equal(side.root.visible,true);
  camera.position.set(20,7,10);
  clearSightlines([canopy,background,side],camera,[subject]);
  assert.equal(canopy.root.visible,true,"cleared foliage reappears once the shot is safe");
});
test("a camera inside leaves clips the obstruction; a side foe is protected as well as Riku", () => {
  const camera={position:v(0,5,8)};
  const near=prop(0,5,8,3,2,3);
  const byFoe=prop(3,3,4,2,3,2);
  clearSightlines([near,byFoe],camera,[subject]);
  assert.equal(near.root.visible,false);
  assert.equal(byFoe.root.visible,true);
  clearSightlines([near,byFoe],camera,[subject,{x:6,z:0,half:.87,top:1.95}]);
  assert.equal(byFoe.root.visible,false);
});
test("sightline segments stop at fighters and include their bodies, feet and jump height", () => {
  const camera=v(0,5,8);
  const behind=new T.Box3(v(-2,0,-8),v(2,4,-4));
  const floor=new T.Box3(v(-.2,.3,.8),v(.2,.9,1.4));
  const high=new T.Box3(v(-.2,3.1,.6),v(.2,3.8,1.8));
  assert.equal(blocksSightline(behind,camera,subject),false);
  assert.equal(blocksSightline(floor,camera,subject),true);
  assert.equal(blocksSightline(high,camera,subject),false);
  assert.equal(blocksSightline(high,camera,{...subject,y:1.35}),true);
});
test("the garden follow camera clears every obstructing prop throughout a sentry fight", () => {
  for(const aspect of [.46,2.16,1.6]){
    const q=create({chapter:true,realm:"bloom"});
    q.bridgeCheckpoint=true;
    q.foes.slice(0,9).forEach(f=>f.hp=0);
    q.foes[9].x=9.1;q.foes[9].z=6.1;
    q.foes[10].x=11.1;q.foes[10].z=8.4;
    const camera=new T.PerspectiveCamera(56,aspect,.1,145);
    const props=[prop(6.3,7.0,12.5,6,6,6),prop(12.0,6.2,4,5,7,5),prop(17,8,17,8,12,6),prop(-15,5,-5,5,5,5)];
    let f=null,blocked=0;
    for(let i=0;i<240;i++){
      q.x=8.7+2.9*Math.sin(i*.04);
      q.z=7.15+2.1*Math.cos(i*.04);
      q.y=i%40<10?.75:0;
      f=followCamera(f,camera,q,1/60,{portrait:aspect<1,pick:(lo,mid)=>mid,reveal:0,ending:0,impact:0,time:i/60});
      const subjects=[q,...q.foes.slice(9).map(e=>({x:e.x,z:e.z,half:.87,top:1.95}))];
      const obstructing=props.filter(p=>subjects.some(e=>blocksSightline(p.bounds,camera.position,e)));
      blocked+=obstructing.length;
      clearSightlines(props,camera,subjects);
      assert.ok(obstructing.every(p=>!p.root.visible));
      assert.ok(props.at(-1).root.visible,"distant scenery remains");
    }
    assert.ok(blocked>0,"the path exercises real sightline intersections");
  }
});
