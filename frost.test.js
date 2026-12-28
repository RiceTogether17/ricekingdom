import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { frostDecks, frostDino, frostNames } from "./frost.js";
import { create, goal } from "./quest.js";
import { stars, trail } from "./worlds.js";
function supports(x,z){
  return frostDecks.some(d=>Math.abs(x-d.x)<=d.w*.5 && Math.abs(z-d.z)<=d.d*.5);
}
test("Frost terrain supports the whole existing path, garden, combat and stars",()=>{
  for(let z=-27;z<=24;z+=.1){
    const edge=z< -4.48&&z> -11.52?1.74:4.68;
    for(const x of [-edge,0,edge])assert.ok(supports(x,z),`missing floor at ${x},${z}`);
  }
  for(const x of [5,7,9,11.5,12.2])for(const z of [4.8,7.15,9.5])assert.ok(supports(x,z));
  for(const [x,z] of [...stars,...trail("frost")])assert.ok(supports(x,z));
});
test("Frost models expose the same animated joints for every enemy role",()=>{
  const scene=new T.Scene();
  for(const role of Object.keys(frostNames)){
    const d=frostDino(scene,role);
    assert.equal(d.eyes.length,2);assert.equal(d.arms.length,2);assert.equal(d.feet.length,2);
    assert.ok(new T.Box3().setFromObject(d.root).max.y>1);
  }
});
test("Frost opening and captain have distinct objective text",()=>{
  const q=create({chapter:true,realm:"frost"});
  assert.equal(goal(q),"Clear the snowy pass");
  q.foes.slice(7,9).forEach(e=>e.hp=0);q.foes[0].hp=0;q.foes.slice(2,6).forEach(e=>e.hp=0);
  assert.equal(goal(q),"Cross the ice bridge");
});
