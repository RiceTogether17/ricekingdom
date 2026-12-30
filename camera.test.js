import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { create, coins } from "./quest.js";
import { followCamera, occlusion, fadeFor, screenBox, RIKU, LITTLE, BIG, LANE, target, GARDEN_SENTRY } from "./camera.js";
import { ropes, ropePoint, ropeShown } from "./festival.js";

const screens = [
  { name: "laptop", aspect: 1.6, portrait: false },
  { name: "wide phone", aspect: 2.16, portrait: false },
  { name: "tall phone", aspect: 0.46, portrait: true },
];
const options = (portrait) => ({
  portrait,
  pick: (low, mid) => mid,
  reveal: 0,
  ending: 0,
  impact: 0,
  time: 0,
});
function settle(q, s, frames = 150) {
  const cam = new T.PerspectiveCamera(s.portrait ? 56 : 46, s.aspect, 0.1, 145);
  let f = null;
  for (let i = 0; i < frames; i++) f = followCamera(f, cam, q, 1 / 60, options(s.portrait));
  cam.updateMatrixWorld();
  return cam;
}
const project = (cam, x, y, z) => new T.Vector3(x, y, z).project(cam);

function fight(big, gap, angle, x) {
  const q = create({squads:false});
  if (big) {
    for (let i = 0; i < 5; i++) q.collected.add(i);
    q.foes[0].hp = 0;
  }
  const foe = q.foes[big ? 1 : 0];
  q.x = x;
  q.z = big ? -19 : 2;
  foe.x = Math.max(-4.6, Math.min(4.6, q.x - Math.sin(angle) * gap));
  foe.z = q.z - Math.cos(angle) * gap;
  return { q, foe, size: big ? BIG : LITTLE };
}
const onScreen = (b, top = 0.92) => b[0] > -1 && b[2] < 1 && b[1] > -1.02 && b[3] < top;

test("each dino is seen past Riku's shoulder, and Riku fades if he still covers it", () => {
  for (const s of screens)
    for (const big of [false, true])
      for (const gap of big ? [1.94, 2.5, 3, 4.5] : [1.25, 1.6, 2, 2.5, 3])
        for (const angle of [-0.5, -0.25, 0, 0.25, 0.5])
          for (const x of [-3, -1, 0, 1, 3]) {
            const { q, foe, size } = fight(big, gap, angle, x);
            const cam = settle(q, s, 240);
            const covered = occlusion(cam, q, foe, size);
            const where = `${s.name}, ${big ? "big" : "little"} dino ${gap} away at angle ${angle}, Riku at x ${x}`;
            if (gap >= 2.5) assert.ok(covered <= 0.5, `dino mostly hidden (${covered.toFixed(2)}): ${where}`);
            // Riku fades only for the little dino; the big one must read without it.
            const seen = 1 - covered * (1 - (big ? 0 : fadeFor(covered)));
            assert.ok(seen >= 0.45, `dino hard to see${big ? "" : " even with Riku faded"} (${covered.toFixed(2)}): ${where}`);
            assert.ok(onScreen(screenBox(cam, q.x, q.z, RIKU)), `Riku off screen: ${where}`);
            assert.ok(onScreen(screenBox(cam, foe.x, foe.z, size)), `dino off screen: ${where}`);
            assert.ok(Math.abs(cam.position.x) <= LANE + 1e-9, `camera too near the houses: ${where}`);
          }
});

test("while exploring, Riku stands off centre and the lane ahead is open", () => {
  for (const s of screens)
    for (const x of [-3, 0, 3]) {
      const q = create({squads:false});
      q.foes[0].hp = 0;
      q.x = x;
      q.z = 8;
      const cam = settle(q, s);
      const b = screenBox(cam, q.x, q.z, RIKU);
      const centre = (b[0] + b[2]) / 2;
      assert.ok(Math.abs(centre) > 0.05, `Riku dead centre: ${s.name}, x ${x}`);
      assert.ok(b[3] - b[1] < 0.95, `Riku fills too much of the screen: ${s.name}, x ${x}`);
      assert.ok(onScreen(b), `Riku off screen: ${s.name}, x ${x}`);
      // A grain 6 units ahead in the lane is not behind Riku.
      const grain = project(cam, x * 0.8, 1.15, q.z - 6);
      const inside = ((grain.x - centre) / ((b[2] - b[0]) / 2)) ** 2 + ((grain.y - (b[1] + b[3]) / 2) / ((b[3] - b[1]) / 2)) ** 2 < 1;
      assert.ok(!inside, `the lane ahead is behind Riku: ${s.name}, x ${x}`);
    }
});

test("the camera does not swap shoulders while Riku weaves along the lane", () => {
  for (const s of screens) {
    const q = create({squads:false});
    q.foes[0].hp = 0;
    q.z = 9;
    const cam = new T.PerspectiveCamera(46, s.aspect, 0.1, 145);
    let f = null,
      swaps = 0,
      side = null;
    for (let i = 0; i < 600; i++) {
      q.x = 0.9 * Math.sin(i / 25);
      f = followCamera(f, cam, q, 1 / 60, options(s.portrait));
      if (side !== null && f.side !== side) swaps++;
      side = f.side;
    }
    assert.equal(swaps, 0, s.name);
  }
});

test("the camera settles back to the usual view after the dino is beaten", () => {
  const near = create({squads:false});
  near.z = 1.5;
  const beaten = create({squads:false});
  beaten.z = 1.5;
  beaten.foes[0].hp = 0;
  const away = create({squads:false});
  away.z = 8;
  away.foes[0].hp = 0;
  for (const s of screens) {
    assert.ok(Math.abs(settle(beaten, s).position.y - settle(away, s).position.y) < 0.01);
    assert.ok(settle(near, s).position.y > settle(beaten, s).position.y + 0.2);
  }
});

test("no lantern rope crosses the view close to the camera", () => {
  const problems = new Set();
  for (const s of screens)
    for (let z = 10; z >= -26; z -= 0.5) {
      const q = create({squads:false});
      q.z = z;
      if (z < -15.9) {
        for (let i = 0; i < 5; i++) q.collected.add(i);
        q.foes[0].hp = 0;
        q.foes[1].z = Math.max(-26, z - 2.5);
      }
      if (z < -4.5 && z > -15.9) q.foes[0].hp = 0;
      const cam = settle(q, s, 90);
      for (const rope of ropes)
        if (ropeShown(rope[0], cam.position))
        for (let u = -1; u <= 1; u += 0.02) {
          const p = ropePoint(rope, u);
          const d = p.distanceTo(cam.position);
          const v = p.clone().project(cam);
          const seen = Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1;
          if (seen && d < 3) problems.add(`rope at z ${rope[0]} (${s.name}, Riku at z ${z})`);
        }
    }
  assert.deepEqual([...problems], []);
});

test("every grain sits on the lane the camera follows", () => {
  for (const [x] of coins) assert.ok(Math.abs(x) < 3.64);
});

test("the ending shot shows both Riku and the bell", async () => {
  const { BELL } = await import("./bell.js");
  for (const s of screens)
    for (const x of [-0.8, 0, 0.8]) {
      const q = create({squads:false});
      for (let i = 0; i < 5; i++) q.collected.add(i);
      q.foes[0].hp = q.foes[1].hp = 0;
      q.x = x;
      q.z = -26 + Math.sqrt(1.6 ** 2 - x * x);
      const cam = new T.PerspectiveCamera(s.portrait ? 56 : 46, s.aspect, 0.1, 145);
      let f = null;
      for (let i = 0; i < 200; i++)
        f = followCamera(f, cam, q, 1 / 60, { ...options(s.portrait), ending: i / 60 });
      cam.updateMatrixWorld();
      const inside = (v) => Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95 && v.z < 1;
      const where = `${s.name}, Riku at x ${x}`;
      for (const y of [0.05, 1.8]) assert.ok(inside(project(cam, q.x, y, q.z)), `Riku cut off: ${where}`);
      for (const y of [BELL.lip, BELL.crown]) assert.ok(inside(project(cam, BELL.x, y, BELL.z)), `bell cut off: ${where}`);
      // The middle of the bell is not covered by Riku.
      const bell = project(cam, BELL.x, (BELL.lip + BELL.crown) / 2, BELL.z);
      const left = project(cam, q.x - 0.85, 1, q.z),
        right = project(cam, q.x + 0.85, 1, q.z),
        top = project(cam, q.x, 1.8, q.z);
      const covered =
        bell.x > Math.min(left.x, right.x) && bell.x < Math.max(left.x, right.x) && bell.y < top.y;
      assert.ok(!covered, `Riku stands in front of the bell: ${where}`);
    }
});

test("squad camera selects the charging threat and keeps its wider crowd shot",()=>{
  const q=create();q.foes[0].hp=0;q.z=1.5;
  const squad=q.foes.slice(2,6);squad[1].phase="charge";
  const lock=target(q);assert.equal(lock.foe,squad[1]);assert.equal(lock.crowd,true);
  for(const screen of screens){
    const cam=settle(q,screen);
    const a=screenBox(cam,q.x,q.z,RIKU),b=screenBox(cam,lock.foe.x,lock.foe.z,LITTLE);
    assert.ok(a.every(Number.isFinite)&&b.every(Number.isFinite));
    assert.ok(cam.position.y>3.4,screen.name+" crowd shot raised");
    assert.ok(onScreen(a),screen.name+" Riku fits");
    assert.ok(onScreen(b),screen.name+" charging dino fits");
  }
});

test("captain overhead two-shot avoids hiding the duel behind Riku",()=>{
  for(const screen of screens){
    const q=create();q.foes[0].hp=0;q.foes.slice(2,6).forEach(e=>e.hp=0);
    q.z=-12;q.x=0;const c=q.foes[6];c.z=-13.65;c.x=0;c.phase="charge";
    const lock=target(q);assert.ok(lock.captain);
    const cam=settle(q,screen);
    const b=screenBox(cam,c.x,c.z,lock.size);
    assert.ok(onScreen(b),screen.name+" captain fits");
    const cover=occlusion(cam,q,c,lock.size);
    assert.ok(cover<.7,screen.name+" captain remains readable: "+cover);
  }
});

test("guardian frame includes both fighters at all directions, arena edges, jumps and rotations",()=>{
  for(const screen of [...screens,{name:"narrow phone",aspect:320/740,portrait:true}]){
    const q=create({chapter:true});q.foes.forEach((e,i)=>{if(i!==1)e.hp=0;});q.collected=new Set([0,1,2,3,4]);
    const boss=q.foes[1];boss.phase="charge";boss.pattern="quake";
    const cam=new T.PerspectiveCamera(screen.portrait?56:46,screen.aspect,.1,145);
    let f=null;
    for(const [bx,bz] of [[0,-22],[-3.8,-18],[3.8,-25.5],[0,-25.9]]){
      boss.x=bx;boss.z=bz;
      for(const gap of [1.94,3.5,6.5])for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        q.x=Math.max(-4.68,Math.min(4.68,bx+gap*Math.sin(a)));
        q.z=Math.max(-27,Math.min(-16.12,bz+gap*Math.cos(a)));
        if(Math.hypot(q.x-bx,q.z-bz)<1.9)continue;
        q.y=i%3===0?1.25:0;
        f=followCamera(f,cam,q,1/60,options(screen.portrait));
        cam.updateMatrixWorld();
        const b=screenBox(cam,boss.x,boss.z,BIG);
        const player=screenBox(cam,q.x,q.z,{...RIKU,top:RIKU.top+q.y});
        assert.ok(f.arena,screen.name+" guardian selects dedicated camera");
        assert.ok(b[0]>=-.86&&b[2]<=.86&&b[1]>=-.69&&b[3]<=.69,screen.name+" boss in safe area "+b);
        // The true feet are higher during a jump; this conservative ground box
        // may be a little lower than the actual player.
        assert.ok(player[0]>=-.9&&player[2]<=.9&&player[1]>=-.83&&player[3]<=.70,screen.name+" Riku in safe area "+player);
      }
    }
  }
});
test("the guardian camera stays high and north-up when the player circles",()=>{
  const q=create({chapter:true});q.foes.forEach((e,i)=>{if(i!==1)e.hp=0;});q.collected=new Set([0,1,2,3,4]);
  const cam=new T.PerspectiveCamera(46,2.16,.1,145);
  let state=null;
  for(let i=0;i<240;i++){
    const a=i*Math.PI/120;q.x=Math.sin(a)*2.35;q.z=-22+Math.cos(a)*2.35;
    state=followCamera(state,cam,q,1/60,options(false));cam.updateMatrixWorld();
    const dir=new T.Vector3();cam.getWorldDirection(dir);
    assert.ok(Math.abs(dir.x)<1e-6&&dir.y<-.8&&dir.z<-.35);
    const covered=occlusion(cam,q,q.foes[1],BIG);
    assert.ok(covered<.5,"guardian hidden at angle "+a+" coverage "+covered);
  }
});

test("the first view down the lantern path has no fence or lantern in front of the camera", async () => {
  const { TRAILHEAD } = await import("./layout.js");
  for (const s of screens)
    // Riku on the paved path, which is 5.7 wide; the lanterns stand just off it.
    for (const x of [-2.2, -1, 0, 1, 2.2])
      for (const z of [22, 23, 24]) {
        const q = create({ chapter: true });
        q.x = x;
        q.z = z;
        const cam = settle(q, s, 200);
        const props = [
          ...[-4.4, 0, 4.4].map((px) => [px, 0.6, TRAILHEAD.fence]),
          ...TRAILHEAD.lanterns.flatMap((lz) => [-3.34, 3.34].map((lx) => [lx, 1.2, lz])),
        ];
        for (const [px, py, pz] of props) {
          const v = project(cam, px, py, pz);
          const seen = Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1;
          const near = Math.hypot(px - cam.position.x, pz - cam.position.z) < 3.5;
          assert.ok(!(seen && near), `prop at (${px}, ${pz}) fills the view: ${s.name}, Riku at ${x}, ${z}`);
          const b = screenBox(cam, q.x, q.z, RIKU);
          const overRiku = v.x > b[0] && v.x < b[2] && v.y > b[1] && v.y < b[3];
          assert.ok(!(seen && overRiku && pz > q.z), `prop in front of Riku at (${px}, ${pz}): ${s.name}, Riku at ${x}, ${z}`);
        }
      }
});

test("the garden camera fits Riku and both sentries in portrait and landscape, independent of target changes", () => {
  for(const s of screens){
    const q=create({chapter:true,realm:"bloom"});q.bridgeCheckpoint=true;
    q.foes[0].hp=0;
    const cam=new T.PerspectiveCamera(s.portrait?56:46,s.aspect,.1,145);
    let state=null;
    for(let i=0;i<240;i++){
      q.x=8.5+3.7*Math.sin(i*.04);q.z=7.15+2.3*Math.cos(i*.04);
      q.y=i%45<10?.8:0;
      q.foes[9].x=6.8+2.5*Math.sin(i*.065);q.foes[10].x=9.2+2.6*Math.cos(i*.065);
      q.foes[9].z=6.1;q.foes[10].z=8.4;
      q.foes[9].phase=i%50<25?"charge":"recover";
      q.foes[10].phase=i%50<25?"recover":"charge";
      state=followCamera(state,cam,q,1/60,options(s.portrait));
      cam.updateMatrixWorld();
      assert.ok(state.garden, s.name);
      const view=new T.Vector3();cam.getWorldDirection(view);
      assert.ok(Math.abs(view.x)<1e-6&&view.y<-.89);
      for(const e of [q,...q.foes.slice(9,11)]){
        const isPlayer=e===q;
        const b=screenBox(cam,e.x,e.z,isPlayer?{...RIKU,top:RIKU.top+q.y}:GARDEN_SENTRY);
        assert.ok(b[0]>=-.86&&b[2]<=.86&&b[1]>=-.80&&b[3]<=.65,s.name+" bounds "+b);
      }
    }
    // After the seal, retain the fixed court view until Riku leaves it.
    q.relic=true;q.foes[9].hp=q.foes[10].hp=0;
    state=followCamera(state,cam,q,1/60,options(s.portrait));assert.ok(state.garden);
    q.x=3;state=followCamera(state,cam,q,1/60,options(s.portrait));assert.ok(!state.garden);
  }
});

test('the artisan approach shows both characters while revealing the street on phone screens', () => {
  for(const s of screens)for(const x of [-3,0,3]){
    const q=create({chapter:true,realm:'village'});q.x=x;q.z=22;
    q.giri.x=x>1?x-1.45:x+1.45;q.giri.z=q.z+1.65;
    const cam=settle(q,s);
    assert.ok(onScreen(screenBox(cam,x,q.z,RIKU)),`Riku clipped: ${s.name} ${x}`);
    assert.ok(onScreen(screenBox(cam,q.giri.x,q.giri.z,{top:1.6,half:.68})),`Giri clipped: ${s.name} ${x}`);
    assert.ok(Math.abs(cam.position.x)<=LANE);
    if(x===0){for(const e of q.foes.filter(e=>e.area==='lantern'))assert.ok(onScreen(screenBox(cam,e.x,e.z,LITTLE)),`opening dino clipped: ${s.name} ${e.role}`);}
  }
});
