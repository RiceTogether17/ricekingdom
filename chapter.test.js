import test from "node:test";
import assert from "node:assert/strict";
import {create,step,active,guarded,exposed,currentThreat,wave,waveClear,captainClear,open,coins,retry,lanternClear,gardenClear} from "./quest.js";
import {readProgress,writeProgress,capture,restore,finish} from "./progress.js";
const tick=(q,n,input={})=>{for(let i=0;i<n;i++)step(q,input,1/60,()=>{});};
test("lantern courtyard prevents bypass and acts as a real checkpoint",()=>{
 const q=create({chapter:true});assert.equal(q.z,22);tick(q,180,{z:-1});assert.ok(q.z>=10.55);assert.equal(lanternClear(q),false);
 q.foes.slice(7,9).forEach(e=>e.hp=0);tick(q,1);assert.ok(q.lanternCheckpoint);
 q.hp=0;const r=retry(q);assert.ok(lanternClear(r));assert.equal(r.z,10.8);assert.equal(r.foes[0].hp,2);
});
test("garden only opens after the village squad; relic needs both sentries",()=>{
 const q=create({chapter:true});q.foes.slice(7,9).forEach(e=>e.hp=0);q.z=7.2;q.x=4.6;
 tick(q,120,{x:1});assert.ok(q.x<=4.68);
 q.foes[0].hp=0;wave(q).forEach(e=>e.hp=0);tick(q,1);assert.ok(q.bridgeCheckpoint);
 q.inv=30;tick(q,120,{x:1});assert.ok(q.x>5);assert.equal(q.relic,false);
 q.foes.slice(9,11).forEach(e=>e.hp=0);q.x=11.5;q.z=7.2;tick(q,1);
 assert.equal(q.relic,true);assert.equal(q.support,2);
 tick(q,80,{z:-1});assert.ok(q.z>=4.8);tick(q,100,{x:-1});assert.ok(q.x<=4.68);
});
test("Giri's ward is finite and absorbs exactly one attack",()=>{
 const q=create({chapter:true});q.z=15;q.x=0;const e=q.foes[7];e.x=0;e.z=16.2;e.phase="charge";e.pattern="stomp";e.time=.01;e.wind=1;
 tick(q,1,{support:true});assert.equal(q.support,0);assert.equal(q.ward,0);assert.equal(q.hp,5);
 q.inv=0;e.phase="charge";e.time=.01;tick(q,1,{support:true});assert.equal(q.hp,4);
});
test("local checkpoints round trip, validate data and survive blocked storage",()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const q=create({chapter:true});q.lanternCheckpoint=q.bridgeCheckpoint=true;q.relic=true;q.support=0;q.collected=new Set([1,2,4]);q.elapsed=99;
 const data={checkpoint:capture(q),record:null};assert.ok(writeProgress(storage,data));
 const saved=readProgress(storage),r=restore(create({chapter:true}),saved.checkpoint);
 assert.equal(r.z,-4.13);assert.ok(lanternClear(r)&&waveClear(r)&&gardenClear(r));assert.equal(r.support,0);assert.equal(r.elapsed,99);
 assert.deepEqual([...r.collected],[1,2,4]);assert.equal(r.foes[6].hp,5);
 finish(r,saved);assert.equal(saved.checkpoint,null);assert.equal(saved.record.relic,true);
 assert.equal(writeProgress({setItem(){throw Error()}},data),false);
 assert.deepEqual(readProgress({getItem(){throw Error()}}),{record:null,checkpoint:null});
});
test("new full chapter: skilled player clears all encounters, explores and rings bell across four rates",()=>{
 for(const explore of [true,false])for(const dt of [1/30,1/60,1/90,1/120]){
 const q=create({chapter:true}),events=[];let nextTap=0;
 for(let i=0;i<240/dt&&q.hp&&!q.won;i++){
  const t=i*dt,u={x:0,z:0},threat=currentThreat(q);
  const dist=e=>Math.hypot(e.x-q.x,e.z-q.z);
  const target=q.foes.filter(e=>e.hp&&active(q,e)).sort((a,b)=>dist(a)-dist(b))[0];
  if(!target){
   if(explore&&q.bridgeCheckpoint&&!q.relic){
    const p=q.z<5.5?[0,7.2]:[11.5,7.2];u.x=p[0]-q.x;u.z=p[1]-q.z;
   }else if(q.x>4.1){u.x=-1;}
   else {u.z=-1;if(q.z<-3.6&&q.z>-12)u.x=-q.x;
    if(q.z<-12&&captainClear(q)&&q.collected.size<5){
     const c=coins.filter((_,idx)=>!q.collected.has(idx)).sort((a,b)=>Math.hypot(a[0]-q.x,a[1]-q.z)-Math.hypot(b[0]-q.x,b[1]-q.z))[0];u.x=c[0]-q.x;u.z=c[1]-q.z;
    }
   }
  }else{
   const d=dist(target),dx=(target.x-q.x)/Math.max(d,.01),dz=(target.z-q.z)/Math.max(d,.01);
   if(d>(target.boss?2.4:target.role==="captain"?2.1:1.85)){u.x=dx;u.z=dz;}
   if(threat?.phase==="charge"){
    const jump=["stomp","quake","captain"].includes(threat.pattern);
    if(jump&&threat.time<=.30&&threat.time>.13)u.jump=true;
    if(!jump&&threat.time<=.21&&threat.time>.10&&!q.dodgeCooldown){u.dodge=true;u.x=u.z=0;}
   }
   if(!q.strike&&!q.dodge&&q.focus>=100&&(target.phase!=="recover"||target.time>1.12)&&d<4.3&&(target.role==="shield"||!guarded(target)||exposed(target))&&(target.role==="shield"||target.boss||target.role==="captain"||q.foes.filter(e=>e.hp&&active(q,e)).length>=2))u.storm=true;
   else if(d<3.1&&t>=nextTap){
    if(target.role==="shield"&&!exposed(target)&&target.phase!=="charge" || (target.role==="captain"||target.boss)&&target.phase==="recover"&&!exposed(target))u.heavy=true;
    else if(!guarded(target)||exposed(target)&&target.time>.45)u.attack=true;
    if(u.attack||u.heavy)nextTap=t+.27;
   }
  }
  step(q,u,dt,(type,e)=>events.push([type,e.role]));
 }
 assert.ok(q.won,JSON.stringify({dt,x:q.x,z:q.z,hp:q.hp,relic:q.relic,grains:q.collected.size,foes:q.foes.map(e=>e.hp)}));
 assert.equal(q.relic,explore);assert.ok(q.checkpoint&&q.bridgeCheckpoint&&q.lanternCheckpoint);
 assert.ok(q.hp>=3);
 }
});

test("blind forward slash cannot complete the expanded live chapter",()=>{for(const interval of [12,18,30]){const q=create({chapter:true});for(let i=0;i<3600&&q.hp&&!q.won;i++)step(q,{z:-1,attack:i%interval===0},1/60,()=>{});assert.equal(q.won,false);}});
