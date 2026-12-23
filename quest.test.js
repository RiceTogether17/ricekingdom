import test from "node:test";
import assert from "node:assert/strict";
import { create, step, open, goal, grainCount, attacks, retry } from "./quest.js";
function play(q, n, input = {}) {
  for (let i = 0; i < n; i++)
    step(q, { x: 0, z: 0, ...input }, 1 / 60, () => {});
}
test("blind forward-and-slash no longer beats the guardian", () => {
  for (const interval of [12, 18, 30]) {
    const q=create({squads:false});
    for(let i=0;i<3600&&q.hp&&!q.won;i++)step(q,{x:0,z:-1,attack:i%interval===0},1/60,()=>{});
    assert.ok(open(q), "weak enemy still teaches the basics");
    assert.equal(q.won,false);
    assert.ok(q.foes[1].hp>0,"spam cannot beat the guarded guardian");
  }
});
test("a skilled player can complete the journey without taking a hit at four time steps", () => {
  for (const dt of [1/30,1/60,1/90,1/120]) {
    const q=create({squads:false}), events=[];
    for(let i=0;i<120/dt&&q.hp&&!q.won;i++){
      const e=q.foes.find(e=>e.hp), u={x:0,z:0};
      if(!e)u.z=-1;
      else if(!e.boss){u.z=-1;u.attack=i%Math.ceil(.3/dt)===0;}
      else if(q.z>-16.8)u.z=-1;
      else {
        const d=Math.hypot(q.x-e.x,q.z-e.z);
        u.z=d>2.4?-1:0;
        if(e.phase==="charge"){
          if(e.pattern==="tail"&&e.time<=.19&&e.time>.12&&!q.dodgeCooldown){u.dodge=true;u.z=0;}
          else if(e.pattern!=="tail"&&e.time<=.28&&e.time>.13)u.jump=true;
        }
        if(e.phase==="recover"&&e.exposed&&d<3.25){
          if(!q.strike&&q.focus===100&&e.time>1.1)u.storm=true;
          else if(e.time>.6)u.attack=i%Math.ceil(.28/dt)===0;
        }
      }
      step(q,u,dt,(type,target)=>events.push([type,target.pattern]));
    }
    assert.ok(q.won,`cleared at ${dt}`);
    assert.equal(q.hp,5);
    assert.ok(!events.some(e=>e[0]==="hurt"));
    assert.ok(events.some(e=>e[0]==="counter"&&e[1]==="tail"));
    assert.ok(events.some(e=>e[0]==="storm"));
  }
});
test("blade contact is delayed, hits only once, and no target in range means no damage",()=>{
  const q=create({squads:false}); q.z=1.4;
  play(q,1,{attack:true}); assert.equal(q.foes[0].hp,2);
  play(q,4); assert.equal(q.foes[0].hp,2);
  play(q,5); assert.equal(q.foes[0].hp,1);
  play(q,35); assert.equal(q.foes[0].hp,1);
  const far=create({squads:false}); play(far,60,{attack:true}); assert.equal(far.foes[0].hp,2);
});
test("buffering chains three distinct cuts, heavy has its own contact time",()=>{
  const q=create({squads:false}); q.z=2.7;
  play(q,1,{attack:true}); assert.equal(q.strike.kind,"cut");
  play(q,13); play(q,1,{attack:true}); play(q,8);
  assert.equal(q.strike.kind,"sweep");
  play(q,16); play(q,1,{attack:true}); play(q,9); assert.equal(q.strike.kind,"finish");
  const heavy=create({squads:false}); heavy.z=1.4;
  play(heavy,1,{heavy:true}); assert.equal(heavy.strike.kind,"heavy");
  play(heavy,12); assert.equal(heavy.foes[0].hp,2);
  play(heavy,8); assert.equal(heavy.foes[0].hp,0);
  assert.ok(attacks.finish.damage>attacks.cut.damage);
});
test("a charged cut opens a recovering guard, not an incoming attack",()=>{
  for(const phase of ["charge","recover"]){
    const q=create({squads:false});q.foes[0].hp=0;q.collected=new Set([0,1,2,3,4]);q.checkpoint=true;q.z=-19.8;
    const e=q.foes[1];e.phase=phase;e.time=1.2;e.exposed=false;
    play(q,1,{heavy:true});play(q,20);
    assert.equal(e.hp,e.max,"guard break does not automatically damage the boss");
    assert.equal(e.exposed,phase==="recover");
    if(phase==="recover")assert.ok(q.focus>0);
  }
});
test("storm costs a full meter and resolves once at its contact",()=>{
  const q=create({squads:false}); q.z=1.4; q.focus=99;
  play(q,1,{storm:true}); assert.equal(q.strike,null); assert.equal(q.focus,99);
  q.focus=100; play(q,1,{storm:true}); assert.equal(q.strike.kind,"storm"); assert.equal(q.focus,0);
  play(q,25); assert.equal(q.foes[0].hp,2); play(q,20); assert.equal(q.foes[0].hp,0);
});
test("shrine retry preserves grains, reopens the gate and resets only the boss attempt",()=>{
  const q=create({squads:false}); q.foes[0].hp=0; q.collected=new Set([0,1,2,3,4,5]); q.z=-17.2;
  play(q,1); assert.equal(q.checkpoint,true); q.hp=0; q.foes[1].hp=1; q.focus=100;
  const next=retry(q); assert.equal(next.hp,5); assert.equal(next.collected.size,6);
  assert.equal(next.foes[0].hp,0); assert.equal(next.foes[1].hp,next.foes[1].max);
  assert.equal(next.focus,0); assert.ok(open(next)); assert.equal(next.checkpoint,true);
  assert.equal(retry(create({squads:false})).checkpoint,false);
});
test("the gate needs both the grains and the little dino", () => {
  const q = create({squads:false});
  q.x = 3.8;
  play(q, 360, { z: -1 });
  assert.ok(q.z >= -15.9);
  assert.equal(open(q), false);
  q.foes[0].hp = 0;
  play(q, 20, { z: -1 });
  assert.equal(open(q), false);
  assert.ok(q.z >= -15.9);
});
test("a timed jump avoids a stomp, standing still costs a heart", () => {
  for (const jump of [false, true]) {
    const q = create({squads:false});
    q.z = 1;
    play(q, 53);
    play(q, 1, { jump });
    play(q, 19);
    assert.equal(q.hp, jump ? 5 : 4);
  }
});
test("a grain is collected once and a fresh attempt resets the village", () => {
  const q = create({squads:false});
  play(q, 20, { z: -1 });
  play(q, 50);
  assert.equal(q.collected.size, 1);
  q.z = 1;
  play(q, 900);
  assert.equal(q.hp, 0);
  const fresh = create({squads:false});
  assert.equal(fresh.hp, 5);
  assert.equal(fresh.collected.size, 0);
});

test("goals and bonus count follow both gate conditions", () => {
  const q = create({squads:false});
  assert.equal(goal(q), "Find 5 grains");
  q.collected = new Set([0, 1]);
  assert.equal(grainCount(q), "◆ 2/5");
  q.z = 0;
  assert.equal(goal(q), "Defeat the little dino");
  q.collected = new Set([0, 1, 2, 3, 4]);
  assert.equal(grainCount(q), "◆ 5/5");
  q.foes[0].hp = 0;
  assert.equal(goal(q), "Defeat the shrine guardian");
  assert.equal(grainCount(q), "◆ 5/8 bonus");
  q.collected.add(5);
  assert.equal(grainCount(q), "◆ 6/8 bonus");
  q.foes[1].hp = 0;
  assert.equal(goal(q), "Ring the bell");
});
