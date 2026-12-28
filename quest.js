import {world,trial,lightStars,trail} from "./worlds.js";
export const coins=trail(world.id);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const enemy = (z, hp, boss = false, role = boss ? "guardian" : "little", x = 0) => ({
  x, z, home: z, homeX: x, hp, max: hp, boss, role,
  stagger: 0, fallen: 0,
  phase: "idle", time: 0, wind: 1, flash: 0, pattern: "stomp",
  turns: 0, exposed: false,
});
export const attacks = Object.freeze({
  cut: { duration: .36, contact: .12, reach: 2.55, arc: 1.05, damage: 1, focus: 14, name: "Quick cut" },
  sweep: { duration: .42, contact: .15, reach: 2.9, arc: 1.45, damage: 1, focus: 16, name: "Sweeping cut" },
  finish: { duration: .58, contact: .24, reach: 3.25, arc: 1.05, damage: 2, focus: 20, name: "Finishing cut" },
  heavy: { duration: .67, contact: .29, reach: 3.3, arc: 1.15, damage: 2, focus: 20, name: "Charged cut" },
  storm: { duration: 1.04, contact: .59, reach: 4.7, arc: Math.PI, damage: 3, focus: 0, name: "Golden Rice Storm" },
});
export const patterns = {
  stomp: { radius: 3.2, wind: 1.15, name: "Stomp", hint: "Jump over the ring!" },
  quake: { radius: 4.5, wind: .93, name: "Earth stomp", hint: "Jump over the ring!" },
  tail: { radius: 3.85, wind: .86, name: "Tail sweep", hint: "Dodge the sweep!" },
  rush: { radius: 2.4, wind: .78, name: "Scout rush", hint: "Dodge the rushing dino!" },
  shield: { radius: 2.65, wind: 1.05, name: "Shield bash", hint: "Dodge the shield bash!" },
  captain: { radius: 3.65, wind: 1.02, name: "Captain stomp", hint: "Jump over the captain's stomp!" },
};
const comboKinds = ["cut", "sweep", "finish"];
export const troopRoles = ["scout", "shield", "runner", "scout", "captain"];
export const wave = q => q.foes.slice(2,6);
export const waveClear = q => wave(q).every(e=>!e.hp);
export const captain = q => q.foes[6];
export const captainClear = q => !captain(q)?.hp;
export const guarded = e => e.boss || e.role==="captain" || e.role==="shield";
export const lanternClear=q=>!q.chapter||q.foes.slice(7,9).every(e=>!e.hp);
export const gardenClear=q=>!q.chapter||q.foes.slice(9,11).every(e=>!e.hp);
export const chapterRoles=["scout","runner","shield","runner"];
export const canShow = (q,e) => e.area==="lantern"?true:e.area==="garden"?q.bridgeCheckpoint&&!q.relic: e.role==="captain" ? waveClear(q)&&!q.foes[0].hp : ["scout","shield","runner"].includes(e.role) ? !q.foes[0].hp : true;
export function create({squads=true,chapter=false,realm=world.id}={}) {
  return {
    x: 0, y: 0, z: chapter?22:8, vy: 0, angle: 0, hp: 5, inv: 0,
    swing: 0, strike: null, combo: 0, comboTime: 0, queue: null, queueTime: 0,
    dodge: 0, dodgeCooldown: 0, dodgeX: 0, dodgeZ: 0, focus: 0,
    walk: 0, collected: new Set(),
    foes: [enemy(-.5, 2), enemy(-22, 9, true), ...(squads?[
      enemy(.0,1,false,"scout",-2.4), enemy(-2.45,2,false,"shield",.9),
      enemy(1.0,2,false,"runner",2.25), enemy(-2.5,1,false,"scout",-2.4),
      enemy(-13.7,5,false,"captain",0)
    ]:[]), ...(chapter?[
      {...enemy(15.1,2,false,"scout",-1.8),area:"lantern"},
      {...enemy(12.7,2,false,"runner",1.8),area:"lantern"},
      {...enemy(6.1,2,false,"shield",9.1),area:"garden"},
      {...enemy(8.4,2,false,"runner",11.1),area:"garden"}
    ]:[])],
    realm,stars:0,chapter, lanternCheckpoint:false, relic:false, support:chapter?1:0, ward:0, wardFlash:0,
    giri:{x:1.7,z:chapter?23.4:6.4,walk:0,angle:0,y:0}, elapsed:0,
    won: false, tip: "", tipTime: 0, checkpoint: false, bridgeCheckpoint:false, perfect: 0, squads, waveDelay:0,
  };
}
export const open = q => !trial(q) && lanternClear(q) && q.collected.size >= 5 && !q.foes[0].hp && waveClear(q) && captainClear(q);
export function grainCount(q) {
  const n = q.collected.size;
  return open(q) ? `◆ ${n}/8 bonus` : `◆ ${Math.min(5, n)}/5`;
}
export function goal(q) {
  if(q.realm==="bloom"){
    if(q.chapter&&!lanternClear(q))return "Beat the lake herd";
    if(q.foes[0].hp)return "Find Rose Horn";
    if(!waveClear(q))return "Beat the horn herd";
    if(q.relic&&!captainClear(q))return "Cross the pads to Thorn Chief";
    if(q.relic&&open(q)&&q.foes[1].hp)return "Beat the Lotus King";
  }
  if(q.realm==="frost"){
    if(q.chapter&&!lanternClear(q))return "Clear the snowy pass";
    if(q.chapter&&q.bridgeCheckpoint&&!q.relic&&q.x>4.7)return gardenClear(q)?"Claim the Jade Seal":"Defeat the glacier sentries";
    if(q.foes[0].hp)return "Defeat Iceback";
    if(!waveClear(q))return "Clear the frost patrol";
    if(!captainClear(q))return "Cross the ice bridge";
    if(q.bridgeCheckpoint&&trial(q))return trial(q);
    if(!q.foes[1].hp)return "Ring the summit bell";
    return open(q)?"Defeat the Crystal Tyrant":"Find 5 grains";
  }
  if(q.chapter&&!lanternClear(q))return "Lantern path · clear the ambush";
  if(q.chapter&&q.bridgeCheckpoint&&!q.relic&&q.x>4.7)return gardenClear(q)?"Claim the Jade Seal":"Defeat the garden sentries";
  if(q.bridgeCheckpoint&&trial(q))return trial(q);
  if (!q.foes[1].hp) return "Ring the bell";
  if (!q.foes[0].hp) {
    if(!waveClear(q))return "Clear the village squad";
    if(!captainClear(q))return "Defeat the bridge captain";
    return open(q) ? "Defeat the shrine guardian" : "Find 5 grains";
  }
  return q.z > 3 ? "Find 5 grains" : "Defeat the little dino";
}
export function attackProfile(e) { return patterns[e.pattern] || patterns.stomp; }
export function exposed(e) { return guarded(e) && e.phase === "recover" && e.exposed; }
export function retry(q) {
  const next=create({squads:q.squads,chapter:q.chapter,realm:q.realm});
  if(!q.checkpoint && !q.bridgeCheckpoint&&!q.lanternCheckpoint)return next;
  if(q.chapter){
    next.lanternCheckpoint=true;next.foes.slice(7,9).forEach(e=>e.hp=0);
    next.stars=q.stars;next.elapsed=q.elapsed;next.relic=q.relic;
    if(q.relic)next.foes.slice(9,11).forEach(e=>e.hp=0);
    next.support=q.support;
  }
  if(q.lanternCheckpoint&&!q.bridgeCheckpoint&&!q.checkpoint){
    next.z=10.8;next.giri.z=12;next.collected=new Set(q.collected);
    next.tip="Lantern checkpoint • Keep going";next.tipTime=2.3;return next;
  }
  next.collected = new Set(q.collected);
  next.foes[0].hp = 0;
  wave(next).forEach(e=>e.hp=0);
  next.bridgeCheckpoint=q.bridgeCheckpoint;
  if(q.checkpoint){
    if(captain(next))captain(next).hp=0;
    next.z=-17.4;next.checkpoint=true;
    next.tip="Shrine checkpoint • Try the guardian again";
  }else{
    next.z=-4.13; next.tip="Bridge checkpoint • Try the captain again";
  }
  next.giri.x=1.4;next.giri.z=next.z+1;
  next.tipTime=2.3;
  return next;
}
function padLane(x,dx,z){
  const gap=Math.min(.83,(-4.48-z)*.68,(z+11.52)*.68);
  const bank=Math.sign(x)||Math.sign(dx)||1;
  return bank*clamp(bank*(x+dx),gap,2.15);
}
function move(q, dx, dz) {
  const limitZ=q.squads && (q.foes[0].hp || !waveClear(q) || (q.realm==="bloom"&&!q.relic)) ? -4.35 : open(q) ? -27 : -15.9;
  const lower=q.chapter&&!lanternClear(q)?10.55:limitZ;
  q.z = clamp(q.z + dz, lower, q.chapter?24:10.4);
  if(q.chapter){
    // The garden is a side courtyard with a wide entrance on the village island.
    if(q.x>4.68)q.z=clamp(q.z,4.8,9.5);
    if(q.z>=4.8&&q.z<=9.5&&q.bridgeCheckpoint){
      q.x=clamp(q.x+dx,-4.68,12.2);return;
    }
  }
  // Slide onto the nearest chain of lily pads. Straight runs take the
  // right fork by default. Keep the chosen bank until the paths rejoin.
  if(q.realm==="bloom"&&q.z< -4.48&&q.z> -11.52){
    q.x=padLane(q.x,dx,q.z);
    return;
  }
  const limit = q.z < -4.48 && q.z > -11.52 ? 1.74 : 4.68;
  if (limit < 2 && Math.abs(q.x) > 1.74) q.z = q.z > -8 ? -4.48 : -11.52;
  const edge = q.z < -4.48 && q.z > -11.52 ? 1.74 : 4.68;
  q.x = clamp(q.x + dx, -edge, edge);
}
const aimAt = (q, e) => Math.atan2(e.x - q.x, e.z - q.z);
const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
export function active(q,e) {
  if(e.area==="lantern")return q.z>10.5&&q.z<21;
  if(e.area==="garden")return q.bridgeCheckpoint&&!q.relic&&q.x>5.0&&q.z>=4.8&&q.z<=9.5;
  if(q.chapter&&q.x>4.68)return false;
  if(e.boss)return q.z < -16.02;
  if(e.role==="captain")return canShow(q,e)&&q.z < -11.7&&q.z>=-16.03;
  return canShow(q,e)&&(e.role==="little"||q.waveDelay<=0)&&q.z < 4.6&&q.z > -4.5;
}
function boundFoe(e){
  if(e.area==="lantern"){e.x=clamp(e.x,-3.9,3.9);e.z=clamp(e.z,11.5,19.2);}
  else if(e.area==="garden"){e.x=clamp(e.x,6.5,11.9);e.z=clamp(e.z,5.1,9.1);}
  else if(e.boss){e.x=clamp(e.x,-4.1,4.1);e.z=clamp(e.z,-26,-17.1);}
  else if(e.role==="captain"){e.x=clamp(e.x,-3.5,3.5);e.z=clamp(e.z,-15.1,-12.1);}
  else{e.x=clamp(e.x,-3.9,3.9);e.z=clamp(e.z,-3.9,3.8);}
}
export function currentThreat(q) {
  const live=q.foes.filter(e=>e.hp&&active(q,e));
  return live.find(e=>e.phase==="charge") || live.sort((a,b)=>distance(q,a)-distance(q,b))[0] || null;
}
function beginStrike(q, kind, emit) {
  if (kind === "storm" && q.focus < 100) return false;
  if (kind === "light") kind = comboKinds[q.comboTime > 0 ? q.combo % 3 : 0];
  const a = attacks[kind];
  if (!a) return false;
  const target = q.foes.filter(e => e.hp && active(q,e) && distance(q,e) <= a.reach + (e.boss ? .75 : .25))
    .sort((a,b) => distance(q,a) - distance(q,b))[0];
  if (target) q.angle = aimAt(q, target);
  q.strike = { kind, elapsed: 0, angle: q.angle, contacted: false };
  q.swing = a.duration;
  if (kind === "storm") q.focus = 0;
  if (comboKinds.includes(kind)) { q.combo = comboKinds.indexOf(kind) + 1; q.comboTime = a.duration + .62; }
  else { q.combo = 0; q.comboTime = 0; }
  emit(kind === "storm" ? "storm" : "swing", q);
  return true;
}
export function step(q, input, dt, emit) {
  if (!q.hp || q.won) return;
  const tell = msg => { q.tip = msg; q.tipTime = 2.3; };
  for (const k of ["tipTime", "inv", "comboTime", "queueTime", "dodgeCooldown"]) q[k] = Math.max(0, q[k] - dt);
  if (!q.queueTime) q.queue = null;
  q.waveDelay=Math.max(0,q.waveDelay-dt);
  q.elapsed+=dt;q.ward=Math.max(0,q.ward-dt);q.wardFlash=Math.max(0,q.wardFlash-dt);
  if(q.chapter&&input.support&&q.support>0&&!q.ward){
    q.support--;q.ward=4;q.wardFlash=.65;tell("Giri’s bamboo ward • Block one blow!");emit("support",q);
  }
  if(q.chapter){
    const g=q.giri,wide=q.bridgeCheckpoint&&q.z>=4.8&&q.z<=9.5;
    const arena=q.z<-16.02&&open(q)&&q.foes[1].hp>0;
    const tx=arena?-6.1:clamp(q.x+(q.x>1?-1.45:1.45),-3.8,wide?11.8:3.8), tz=arena?-20.8:q.z+1.65;
    const dx=tx-g.x,dz=tz-g.z,d=Math.hypot(dx,dz);
    if(d>6){g.x=tx;g.z=tz;}
    else if(d>.25){const v=Math.min(d,dt*5.8);g.x+=dx/d*v;g.z+=dz/d*v;g.walk+=v*2.4;g.angle=Math.atan2(dx,dz);}
    if(g.z < -4.48&&g.z > -11.52)g.x=q.realm==="bloom"?padLane(q.x,0,g.z):clamp(g.x,-1.4,1.4);
    if(g.x>4.68)g.z=clamp(g.z,4.8,9.5);
    if(arena&&d<=.3)g.angle=Math.atan2(q.x-g.x,q.z-g.z);
  }
  let x = input.x || 0, z = input.z || 0;
  const speed = Math.hypot(x, z);
  if (speed > .08) { x /= Math.max(speed,1); z /= Math.max(speed,1); }
  else { x = z = 0; }

  if (input.dodge && !q.dodgeCooldown && (!q.strike || q.strike.kind !== "storm")) {
    q.dodge = .34; q.dodgeCooldown = .74;
    q.dodgeX = speed > .08 ? x / Math.hypot(x,z) : -Math.sin(q.angle);
    q.dodgeZ = speed > .08 ? z / Math.hypot(x,z) : -Math.cos(q.angle);
    q.strike = null; q.swing = 0; q.queue = null; q.queueTime = 0;
    q.combo = 0; q.comboTime = 0;
    emit("dodge", q);
  }
  if (q.dodge > 0) {
    move(q, q.dodgeX * dt * 10.8, q.dodgeZ * dt * 10.8);
    q.dodge = Math.max(0, q.dodge - dt);
    q.walk += dt * 18;
  } else if (speed > .08) {
    if (!q.strike) q.angle = Math.atan2(x,z);
    const slow = q.strike ? (q.strike.kind === "storm" ? .1 : .52) : 1;
    q.walk += dt * 12 * slow;
    move(q, x * dt * 5.55 * slow, z * dt * 5.55 * slow);
  }
  if (input.jump && q.y === 0 && !q.dodge) { q.vy = 7.5; emit("jump", q); }
  q.vy -= 19 * dt;
  q.y = Math.max(0, q.y + q.vy * dt);
  if (!q.y) q.vy = 0;
  if (!q.chapter&&distance(q, { x:2,z:6.4 }) < 1.63) tell("Giri • Tap Slash to chain cuts; hold for a heavy cut.");
  if(lightStars(q)){tell(q.stars===7?"All three stars shine!":"Star lit!");emit("star",q);}
  coins.forEach(([cx,cz], i) => {
    if (!q.collected.has(i) && Math.hypot(q.x-cx,q.z-cz) < 1.16) {
      q.collected.add(i); emit("coin", {x:cx,z:cz});
      if(q.collected.size===5) tell(q.foes[0].hp ? (q.realm==="bloom"?"Beat Rose Horn!":"Defeat the little dino to open the gate!") : "Five grains! Go to the gate.");
    }
  });
  if(q.chapter&&!q.lanternCheckpoint&&lanternClear(q)){
    q.lanternCheckpoint=true;q.hp=5;tell((q.realm==="bloom"?"Lake clear! Follow the gold grains.":q.realm==="frost"?"Snowy pass secured • Giri joins you":"Lantern path secured • Giri joins you"));emit("checkpoint",q);
  }
  if(q.chapter&&q.bridgeCheckpoint&&!q.relic&&gardenClear(q)&&distance(q,{x:11.5,z:7.2})<1.3){
    q.relic=true;q.support=Math.min(2,q.support+1);q.hp=Math.min(5,q.hp+1);tell("Jade Seal found! +1 bamboo ward");emit("relic",q);
  }
  if(q.chapter&&q.z<=13.2&&!lanternClear(q))tell((q.realm==="bloom"?"Beat the lake herd first!":q.realm==="frost"?"Clear the snowy pass first!":"Clear the lantern ambush to enter the village!"));
  if(q.squads&&q.z<=-4.30&&(q.foes[0].hp||!waveClear(q)))tell((q.realm==="bloom"?"Beat the herd first!":q.realm==="frost"?"Clear the frost patrol to cross the ice bridge!":"Clear the squad to cross the bridge!"));
  if (q.z <= -15.8 && !open(q)) tell(trial(q)||(!captainClear(q) ? (q.realm==="bloom"?"Beat Thorn Chief!":"Defeat the bridge captain!") : "Find five grains to open the gate."));
  if(q.squads&&!q.bridgeCheckpoint&&!q.foes[0].hp&&waveClear(q)){
    q.bridgeCheckpoint=true; q.hp=5;
    tell(q.realm==="bloom"?"Go back and turn right for the seal":q.chapter?"Bridge secured • Optional garden east, or cross bridge":"Bridge secured • Hearts restored");emit("checkpoint",q);
  }
  if (!q.checkpoint && open(q) && q.z < -17) {
    q.checkpoint = true; q.hp = 5;
    tell("Shrine checkpoint • Hearts restored"); emit("checkpoint",q);
  }
  // One buffered action. A new tap near the end of recovery chains the next cut;
  // it never repeats without a new input. A dodge cancels a normal cut.
  const command = input.storm ? "storm" : input.heavy ? "heavy" : input.attack ? "light" : null;
  if (command && !q.dodge && (command !== "storm" || q.focus >= 100)) {
    if (!q.strike) beginStrike(q,command,emit);
    else { q.queue = command; q.queueTime = .32; }
  }
  if (q.strike) {
    const s = q.strike, a = attacks[s.kind];
    s.elapsed += dt; q.swing = Math.max(0,a.duration-s.elapsed);
    q.angle = s.angle;
    if (!s.contacted && s.elapsed >= a.contact) {
      s.contacted = true;
      // Damage happens only on the contact frame, within the visible arc.
      for (const e of q.foes) {
        if (!e.hp || !active(q,e) || distance(q,e) > a.reach + (e.boss ? .55 : 0)
          || angleGap(aimAt(q,e),s.angle) > a.arc) continue;
        if (guarded(e) && !exposed(e) && s.kind !== "storm") {
          if ((s.kind === "heavy" && e.phase === "recover") || (e.role==="shield" && (s.kind==="heavy"||s.kind==="finish") && e.phase!=="charge")) {
            // A charged cut breaks a recovering guard, not an incoming attack.
            // It creates an opening but does not grant a free damage hit.
            e.exposed = true; e.phase="recover"; e.time = Math.max(e.time, .85);
            q.focus = Math.min(100,q.focus+12);
            emit("counter",e); tell("Guard broken! Follow up!");
          } else {
            emit("block",e); tell("Guarded • Evade the attack, then strike!");
          }
          continue;
        }
        e.hp = Math.max(0,e.hp-a.damage); e.flash=.21;
        if(e.role!=="guardian"&&e.role!=="little"){
          const direction=aimAt(q,e), push=e.role==="captain"?.18:.42;
          e.x+=Math.sin(direction)*push; e.z+=Math.cos(direction)*push; boundFoe(e);
          if(!guarded(e)&&e.hp){e.stagger=.24;e.phase="recover";e.time=.4;}
        }
        q.focus = Math.min(100,q.focus+a.focus+(!e.hp&&q.squads&&e.role!=="guardian"?8:0)); emit("hit",e);
        if (!e.hp) {
          e.fallen=.55;
          if(q.squads&&e.role==="little")q.waveDelay=.55;
          tell(e.area==="lantern"?(q.realm==="bloom"?"Beat the lake herd!":"Clear the lantern sentries!"):e.area==="garden"?"Search for the Jade Seal!":e.boss ? "The bell is free!" : e.role==="captain" ? "Captain defeated! Enter the shrine." : e.role==="little" && q.squads ? (q.realm==="bloom"?"Here comes the horn herd!":"The village squad approaches!") : waveClear(q) ? (q.realm==="bloom"?"Cross the lily pads!":q.realm==="frost"?"Cross the ice bridge!":"Cross the red bridge!") : "Keep the squad in front of you!");
        }
      }
    }
    if (s.elapsed >= a.duration) {
      q.strike = null; q.swing = 0;
      if (q.queue) { const queued=q.queue; q.queue=null; q.queueTime=0; beginStrike(q,queued,emit); }
    }
  }
  for (const e of q.foes) {
    if (!e.hp) {e.fallen=Math.max(0,e.fallen-dt);continue;}
    e.flash = Math.max(0,e.flash-dt);e.stagger=Math.max(0,e.stagger-dt);
    if (!active(q,e)) { e.phase="idle"; e.exposed=false; e.x=e.homeX; e.z=e.home; continue; }
    e.time -= dt;
    const d=distance(q,e), separation=e.boss?1.94:e.role==="captain"?1.55:1.1;
    if (d < separation && q.y < 1.18) {
      const nx=d?(q.x-e.x)/d:0,nz=d?(q.z-e.z)/d:1;
      q.x=clamp(e.x+nx*separation,e.area==="garden"?5.1:-4.68,e.area==="garden"?12.2:4.68);
      q.z=clamp(e.z+nz*separation,e.area==="lantern"?10.55:e.area==="garden"?4.8:e.boss?-27:e.role==="captain"?-15.9:-4.35,e.area==="lantern"?24:e.area==="garden"?9.5:e.boss?-16.05:e.role==="captain"?-11.65:4.59);
    }
    if (e.phase==="idle") {
      const another=q.foes.some(f=>f!==e&&f.hp&&active(q,f)&&f.phase==="charge");
      if (d < (e.boss?3.87:e.role==="captain"?3.45:e.role==="little"?3.24:2.65) && !another) {
        e.pattern = e.boss ? (e.hp <= 5 && e.turns % 2 === 1 ? "tail" : "quake") :
          e.role==="captain" ? (e.turns%2?"tail":"captain") : e.role==="shield"?"shield":e.role==="runner"?"rush":"stomp";
        e.turns++; e.exposed=false; e.phase="charge";
        e.wind=attackProfile(e).wind; e.time=e.wind;
        emit("warn",e);
      } else if (d > (another?2.55:1.38) && !e.stagger) {
        let vx=(q.x-e.x)/d, vz=(q.z-e.z)/d;
        // Nearby troops fan out rather than merging into one unreadable pile.
        if(e.role!=="little"&&!e.boss&&e.role!=="captain"){
          for(const f of q.foes.filter(f=>f.area===e.area)){
            if(f===e||!f.hp)continue;
            const gap=distance(e,f);
            if(gap>0&&gap<1.6){vx+=(e.x-f.x)/gap*(1.6-gap);vz+=(e.z-f.z)/gap*(1.6-gap);}
          }
        }
        const n=Math.max(1,Math.hypot(vx,vz)), speed=e.role==="runner"?3.3:e.role==="shield"?1.75:2.55;
        e.x += vx/n*dt*speed;e.z += vz/n*dt*speed;boundFoe(e);
      }
    } else if (e.phase==="charge" && e.time<=0) {
      const profile=attackProfile(e);
      const inside=distance(q,e)<profile.radius;
      const airborne=["stomp","quake","captain"].includes(e.pattern) && q.y>=.42;
      const dodged=q.dodge>.035 && q.dodge<.28;
      const avoided=!inside || airborne || dodged;
      e.phase="recover"; e.exposed=avoided; e.time=guarded(e)?(avoided?1.65:1.02):.91;
      emit("stomp",e);
      if (avoided && guarded(e)) {
        if (inside || distance(q,e)<profile.radius+1.8) {
          q.focus=Math.min(100,q.focus+(dodged?35:25));
          if (dodged) q.perfect++;
        }
        tell(dodged ? "Perfect dodge! Strike now!" : "Guard open! Strike now!");
        emit("counter",e);
      } else if (!avoided && !q.inv) {
        if(q.ward){q.ward=0;q.wardFlash=.9;q.inv=.65;emit("support",q);tell("Giri blocked the blow!");continue;}
        q.hp--; q.inv=1.24; emit("hurt",q);
        tell(profile.hint);
      }
    } else if (e.phase==="recover" && e.time<=0) { e.phase="idle"; e.exposed=false; }
  }
  if(q.hp && !q.foes[1].hp && Math.hypot(q.x,q.z+26)<1.65) { q.won=true; emit("win",q); }
}
