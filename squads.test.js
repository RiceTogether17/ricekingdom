import test from "node:test";
import assert from "node:assert/strict";
import {create,step,active,guarded,exposed,currentThreat,wave,waveClear,captain,captainClear,open,coins,retry} from "./quest.js";
const tick=(q,n,input={})=>{for(let i=0;i<n;i++)step(q,input,1/60,()=>{});};
test("the actual campaign gates the squad and captain separately",()=>{
  const q=create();assert.equal(q.foes.length,7);
  q.foes[0].hp=0;q.collected=new Set([0,1,2,3,4]);q.z=-3.5;
  tick(q,50,{z:-1});assert.ok(q.z>=-4.35);assert.equal(open(q),false);
  wave(q).forEach(e=>e.hp=0);tick(q,1);assert.ok(q.bridgeCheckpoint);
  assert.equal(open(q),false);q.z=-15.7;tick(q,6,{z:-1});assert.ok(q.z>=-15.9);
  captain(q).hp=0;assert.equal(open(q),true);
});
test("reinforcements do not get hit by the blow that defeats the first dino",()=>{
  const q=create();q.z=1.4;q.foes[0].hp=1;
  wave(q).forEach(e=>{e.x=0;e.z=0;});
  tick(q,1,{heavy:true});tick(q,20);
  assert.equal(q.foes[0].hp,0);assert.ok(q.waveDelay>0);
  assert.ok(wave(q).every(e=>e.hp===e.max));
});
test("squad coordinates attack starts so only one enemy winds up at once",()=>{
  const q=create();q.foes[0].hp=0;q.z=0;q.inv=999;
  for(let i=0;i<700;i++){
    step(q,{x:0,z:0},1/60,()=>{});
    assert.ok(wave(q).filter(e=>e.hp&&e.phase==="charge").length<=1);
  }
});
test("Rice Storm strikes a group once including a guarded shield",()=>{
  const q=create();q.foes[0].hp=0;q.z=0;q.focus=100;
  wave(q).forEach((e,i)=>{e.x=i%2?1.8:-1.8;e.z=i<2?-1.8:1.8;e.phase="recover";e.time=2;});
  tick(q,1,{storm:true});tick(q,27);assert.equal(wave(q).filter(e=>!e.hp).length,0);
  tick(q,18);assert.ok(waveClear(q));assert.equal(q.focus,32,"only earned defeat bonuses remain");
});
test("bridge retry keeps squad clearance and grains; shrine retry also keeps captain defeated",()=>{
  const q=create();q.foes[0].hp=0;wave(q).forEach(e=>e.hp=0);q.collected=new Set([0,1,2,3,4]);tick(q,1);
  assert.ok(q.bridgeCheckpoint);captain(q).hp=1;q.hp=0;
  const next=retry(q);assert.ok(next.bridgeCheckpoint);assert.ok(waveClear(next));assert.equal(captain(next).hp,5);assert.equal(next.collected.size,5);
  captain(next).hp=0;next.z=-17.3;tick(next,1);next.hp=0;
  const shrine=retry(next);assert.ok(open(shrine));assert.ok(shrine.checkpoint);assert.equal(shrine.foes[1].hp,9);
});
test("full tactical campaign defeats blind spam, but skilled play wins without damage at four simulation rates",()=>{
  for (const interval of [12,18,30]){
    const q=create();
    for(let i=0;i<3600&&q.hp&&!q.won;i++)step(q,{z:-1,attack:i%interval===0},1/60,()=>{});
    assert.equal(q.won,false);
  }
  for(const dt of [1/30,1/60,1/90,1/120]){
    const q=create(),events=[];let nextTap=0;
    for(let i=0;i<180/dt && q.hp && !q.won;i++){
      const t=i*dt,u={x:0,z:0},threat=currentThreat(q);
      const dist=e=>Math.hypot(e.x-q.x,e.z-q.z);
      const target=q.foes.filter(e=>e.hp&&active(q,e)).sort((a,b)=>dist(a)-dist(b))[0];
      if(!target){
        u.z=-1;
        if(q.z<-3.6&&q.z>-12)u.x=Math.max(-1,Math.min(1,-q.x));
        if(q.z<-12&&captainClear(q)&&q.collected.size<5){
          const c=coins.filter((_,idx)=>!q.collected.has(idx)).sort((a,b)=>Math.hypot(a[0]-q.x,a[1]-q.z)-Math.hypot(b[0]-q.x,b[1]-q.z))[0];
          u.x=c[0]-q.x;u.z=c[1]-q.z;
        }
      }else{
        const d=dist(target),dx=(target.x-q.x)/Math.max(d,.01),dz=(target.z-q.z)/Math.max(d,.01);
        if(d>(target.boss?2.4:target.role==="captain"?2.1:1.85)){u.x=dx;u.z=dz;}
        if(threat?.phase==="charge"){
          const jump=["stomp","quake","captain"].includes(threat.pattern);
          if(jump&&threat.time<=.30&&threat.time>.13)u.jump=true;
          if(!jump&&threat.time<=.21&&threat.time>.10&&!q.dodgeCooldown){u.dodge=true;u.x=u.z=0;}
        }
        if(!q.strike&&!q.dodge&&q.focus>=100&&(target.phase!=="recover"||target.time>1.12)&&d<4.3&&(!guarded(target)||exposed(target))&&(target.boss||target.role==="captain"||q.foes.filter(e=>e.hp&&active(q,e)).length>=2))u.storm=true;
        else if(d<3.1&&t>=nextTap){
          if(target.role==="shield"&&!exposed(target)&&target.phase!=="charge"|| (target.role==="captain"||target.boss)&&target.phase==="recover"&&!exposed(target))u.heavy=true;
          else if(!guarded(target)||exposed(target)&&target.time>.45)u.attack=true;
          if(u.attack||u.heavy)nextTap=t+.27;
        }
      }
      step(q,u,dt,(type,e)=>events.push([type,e.role]));
    }
    assert.ok(q.won,`complete at dt ${dt}`);
    assert.ok(!events.some(([t])=>t==="hurt"),`no damage at dt ${dt}`);
    assert.ok(events.some(([t,r])=>t==="hit"&&r==="captain"));
    assert.ok(events.some(([t])=>t==="storm"));
    assert.ok(waveClear(q)&&captainClear(q)&&q.checkpoint);
  }
});
