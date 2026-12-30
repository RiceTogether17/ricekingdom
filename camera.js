import * as T from "three";
import { clamp, open, currentThreat, attackProfile } from "./quest.js";

// The follow camera, built the way third-person action games frame a hero.
//
// 1. Over the shoulder. The camera sits behind and to one side of Riku, so
//    Riku stands left or right of centre and the lane ahead stays open.
// 2. Lock-on two-shot. Near a dino, the camera turns to the line from the dino
//    to Riku and swings out to the side, so the dino is seen past Riku's
//    shoulder rather than behind his back. Both stay in frame.
// 3. Size the shot to the foe. The big dino gets a wider, higher shot.
// 4. A last resort. If Riku still covers most of a dino, the game fades him a
//    little (see occlusion below), as many action games do.
//
// Kept free of the DOM so it can be tested in Node.
const { damp, lerp, smoothstep } = T.MathUtils;

// Sizes in world units, used for framing and tests.
export const RIKU = { top: 1.8, half: 0.85 };
export const LITTLE = { top: 1.4, half: 0.55 };
export const BIG = { top: 2.7, half: 1.05 };
// Older names kept for other modules.
export const RIKU_TOP = RIKU.top;
export const DINO_HEAD = 1.1;
// Camera x stays well inside the lane: house eaves start at |x| = 4.377 and
// would fill the screen if the camera came close to them.
export const LANE = 2.9;

// 1 when the little dino is close enough to fight, 0 when it is far away.
export function duelWeight(q) {
  const foe = q.foes[0];
  if (!foe.hp || q.z < -4.6) return 0;
  return smoothstep(-Math.hypot(q.x - foe.x, q.z - foe.z), -7.5, -4.2);
}

// 1 while the shrine guardian is alive and Riku is on the far side of the gate.
export const inGuardianArena=q=>q.foes[1].hp>0&&open(q)&&q.z<-16.02;
export function arenaWeight(q) {
  const boss = q.foes[1];
  return boss.hp && open(q) ? smoothstep(-q.z, 15.9, 16.12) : 0;
}

// The foe the camera frames, with how strongly, or null.
export function target(q) {
  const big = arenaWeight(q);
  if (big > 0) return { foe: q.foes[1], size: BIG, weight: big, big: true };
  const threat=q.squads&&(q.chapter||!q.foes[0].hp)?currentThreat(q):null;
  if(threat&&!threat.boss&&threat.role!=="little"){
    const gap=Math.hypot(q.x-threat.x,q.z-threat.z);
    const w=smoothstep(-gap,-8,-3.6);
    if(w>0)return{foe:threat,size:threat.role==="captain"?{top:1.95,half:.9}:LITTLE,weight:w,big:false,crowd:threat.role!=="captain",captain:threat.role==="captain"};
  }
  const little = duelWeight(q);
  if (little > 0) return { foe: q.foes[0], size: LITTLE, weight: little, big: false };
  return null;
}

// Framing numbers: distance behind, height, swing to the side (radians), and
// how far past Riku the camera looks. Landscape and portrait differ because a
// tall phone shows far less to the sides.
const SHOTS = {
  explore: { land: [7.2, 3.0, 0.2, 2.8], tall: [9.0, 4.1, 0.11, 2.4] },
  little: { land: [4.8, 3.3, 1.05, 0], tall: [4.6, 8.0, 0.7, 0] },
  big: { land: [8.4, 3.7, 0.52, 0], tall: [11.8, 5.4, 0.3, 0] },
  captain: {land:[6.4,5.9,.92,0],tall:[8.0,8.2,.55,0]},
  crowd: { land: [8.7, 5.1, .25, 0], tall: [10.8, 7.4, .18, 0] },
};

// o: { portrait, pick(low, mid, high), reveal, ending, impact, time }
// f: the state returned by the previous call, or null on the first frame.
// The shrine is a dedicated, north-up tactical camera, not an over-the-shoulder
// shot. The camera looks steeply down and fits actual body bounds as both
// fighters circle. No steering-dependent orbital swing and no scenery crossing
// between the camera and the combat floor.
export function guardianCamera(f,cam,q,dt,o){
  const foe=q.foes[1], tall=o.portrait, aim=new T.Vector3(
    clamp((q.x+foe.x)*.5,-LANE,LANE),.72,
    (q.z+foe.z)*.5-.14
  );
  // A conservative framing area leaves the top HUD and bottom action row clear.
  const vertical=Math.tan(T.MathUtils.degToRad(cam.fov*.5)), horizontal=vertical*cam.aspect;
  const up=new T.Vector3(0,.572,-.82),back=new T.Vector3(0,.82,.572).normalize();
  const points=[];
  const addBody=(x,z,y,size)=>{
    for(const dx of [-size.half,size.half])for(const dz of [-size.half,size.half])
      for(const h of [y,y+size.top])points.push(new T.Vector3(x+dx,h,z+dz));
  };
  addBody(q.x,q.z,q.y,RIKU);addBody(foe.x,foe.z,0,BIG);
  // In landscape show the whole incoming shockwave; portrait keeps the fighters
  // large enough to read and the near edge of the ring in view.
  const radius=foe.phase==="charge"?attackProfile(foe).radius:3.0;
  const ringPoints=[];
  if(!tall){
    // The full horizontal attack width and the approaching edge matter.
    // Do not zoom the entire stage away to show the far edge behind the boss.
    ringPoints.push(new T.Vector3(foe.x-radius,0,foe.z),new T.Vector3(foe.x+radius,0,foe.z));
    const len=Math.max(.01,Math.hypot(q.x-foe.x,q.z-foe.z));
    ringPoints.push(new T.Vector3(foe.x+(q.x-foe.x)/len*radius,0,foe.z+(q.z-foe.z)/len*radius));
  }
  const fit=(center)=>{
    let d=tall?8.5:6.9;
    for(const p of points){
      const v=p.clone().sub(center),depth=v.dot(back);
      d=Math.max(d,depth+Math.abs(v.x)/(horizontal*.84),depth+Math.abs(v.dot(up))/(vertical*.60));
    }
    let ringFit=d;
    for(const p of ringPoints){
      const v=p.clone().sub(center),depth=v.dot(back);
      ringFit=Math.max(ringFit,depth+Math.abs(v.x)/(horizontal*.92),depth+Math.abs(v.dot(up))/(vertical*.88));
    }
    // Keep the two fighters large, not a tiny overhead minimap. The warning
    // circle can extend beyond the edge, but the fighters never do.
    return Math.max(d,Math.min(ringFit,d+1.15));
  };
  if(!f?.arena){
    f={arena:true,aim:aim.clone(),distance:fit(aim),x:q.x,z:q.z,vx:0,vz:0,lock:1,big:1,side:1,yaw:0};
  }else{
    f.aim.lerp(aim,1-Math.exp(-dt*12));
    // Expand immediately if a dash/jump/rotation would crop a fighter; zoom
    // back in gradually. Fit the damped aim, not just the target position.
    const needed=fit(f.aim);
    f.distance=Math.max(needed,damp(f.distance,needed,3,dt));
    f.x=q.x;f.z=q.z;
  }
  cam.position.copy(f.aim).addScaledVector(back,f.distance);
  cam.lookAt(f.aim);
  return f;
}
// Jade Garden is an east-facing side courtyard, not a straight lane. The
// shoulder camera can swing backwards through the garden's tall scenery and
// place one sentry behind Riku. Keep a dedicated elevated, north-up view here,
// including both living sentries, rather than orbiting towards the latest foe.
export const GARDEN_SENTRY={top:1.95,half:.87};
export const inGardenCourt=q=>q.realm==="bloom"&&q.chapter&&q.bridgeCheckpoint&&q.x>4.68&&q.z>=4.8&&q.z<=9.5;
export function gardenCamera(f,cam,q,dt,o){
  const subjects=[{x:q.x,z:q.z,y:q.y,size:RIKU},...q.foes.filter(e=>e.area==="garden"&&e.hp).map(e=>({x:e.x,z:e.z,y:0,size:GARDEN_SENTRY}))];
  const count=subjects.length, tall=o.portrait, aim=new T.Vector3(
    subjects.reduce((sum,p)=>sum+p.x,0)/count,.62,
    subjects.reduce((sum,p)=>sum+p.z,0)/count
  );
  const vertical=Math.tan(T.MathUtils.degToRad(cam.fov*.5)),horizontal=vertical*cam.aspect;
  const back=new T.Vector3(0,.895,.446).normalize(),up=new T.Vector3(0,back.z,-back.y);
  const corners=[];
  for(const p of subjects)for(const dx of [-p.size.half,p.size.half])for(const dz of [-p.size.half,p.size.half])for(const h of [p.y,p.y+p.size.top])
    corners.push(new T.Vector3(p.x+dx,h,p.z+dz));
  const fit=center=>{
    let d=tall?8.3:7.1;
    for(const p of corners){
      const v=p.clone().sub(center),depth=v.dot(back);
      d=Math.max(d,depth+Math.abs(v.x)/(horizontal*.82),depth+Math.abs(v.dot(up))/(vertical*.58));
    }
    return d;
  };
  if(!f?.garden)f={garden:true,aim:aim.clone(),distance:fit(aim)};
  else{
    f.aim.lerp(aim,1-Math.exp(-dt*12));
    const needed=fit(f.aim);
    f.distance=Math.max(needed,damp(f.distance,needed,3,dt));
  }
  cam.position.copy(f.aim).addScaledVector(back,f.distance);
  cam.lookAt(f.aim);
  return f;
}
export function followCamera(f, cam, q, dt, o) {
  if(inGuardianArena(q)&&!o.ending)return guardianCamera(f,cam,q,dt,o);
  if(inGardenCourt(q)&&!o.ending)return gardenCamera(f,cam,q,dt,o);
  if(f?.arena||f?.garden)f=null;
  const portrait = o.portrait;
  const lock = target(q);
  if (!f) f = { x: q.x, z: q.z, vx: 0, vz: 0, lock: lock?.weight ?? 0, big: lock?.big ? 1 : 0, side: q.x > 0.4 ? -1 : 1, yaw: 0 };
  if (f.side == null) f.side = 1;
  const speed = Math.max(0.001, dt) * 5.55;
  f.vx = damp(f.vx, clamp((q.x - f.x) / speed, -1, 1), 6, dt);
  f.vz = damp(f.vz, clamp((q.z - f.z) / speed, -1, 1), 6, dt);
  f.x = q.x;
  f.z = q.z;
  f.lock = damp(f.lock, lock?.weight ?? 0, 4, dt);
  if (lock) f.big = damp(f.big, lock.big ? 1 : 0, 4, dt);
  const pickShot = (name) => SHOTS[name][portrait ? "tall" : "land"];
  const courtyard=q.realm==="village"&&q.chapter? smoothstep(q.z,10.45,15.5):0;
  const explore = pickShot("explore").map((value,i)=>lerp(value,(portrait?[9.35,4.45,.25,3.2]:[7.7,3.55,.14,3.5])[i],courtyard)),
    fight = (f.big > 0.5 ? pickShot("big") : pickShot("little")).map((v, i) =>
      lerp(pickShot("little")[i], pickShot("big")[i], f.big),
    );
  const combatShot=lock?.crowd?pickShot("crowd"):lock?.captain?pickShot("captain"):fight;
  const shot = explore.map((v, i) => lerp(v, combatShot[i], f.lock));
  const [baseBack, height, swing, ahead] = shot;
  // Back off as the foe moves away, so Riku and the foe both stay in frame.
  const gap = lock ? Math.hypot(q.x - lock.foe.x, q.z - lock.foe.z) : 0;
  const back = baseBack + f.lock * Math.max(0, gap - 1.2) * (portrait ? 1.6 : 0.8);

  // Turn towards the foe, so it sits ahead of Riku on screen.
  let yaw = 0;
  if (lock) yaw = clamp(Math.atan2(q.x - lock.foe.x, q.z - lock.foe.z), -0.7, 0.7);
  f.yaw = damp(f.yaw, yaw * f.lock, 4, dt);
  // Swing out to whichever side has room in the lane. Keep the current side
  // unless it runs out of room, so the camera does not flip back and forth.
  const lane=q.chapter&&q.x>4.4?12.1:LANE;
  const room = (side) => lane - Math.abs(q.x + Math.sin(f.yaw + swing * side) * back);
  if (room(f.side) < 0.3 && room(-f.side) > room(f.side) + 0.6) f.side = -f.side;
  f.sideEase = damp(f.sideEase ?? f.side, f.side, 3, dt);
  const angle = f.yaw + swing * f.sideEase;
  const target3 = new T.Vector3(
    clamp(q.x + Math.sin(angle) * back, -LANE, lane),
    height,
    q.z + Math.cos(angle) * back,
  );
  // Look past Riku: down the lane when exploring, between Riku and the foe in a fight.
  const lead = o.pick(0.55, 0.81, 0.94) * (1 - f.lock);
  const foe = lock?.foe;
  const fx = foe ? lerp(q.x, foe.x, 0.45) : q.x,
    fz = foe ? lerp(q.z, foe.z, 0.45) : q.z;
  const revealStreet=portrait?.80*courtyard*(1-f.lock)*f.sideEase:0;
  const aimX = lerp(q.x - Math.sin(f.yaw) * ahead, fx, f.lock) + lead * f.vx - revealStreet;
  const aimZ = lerp(q.z - Math.cos(f.yaw) * ahead, fz, f.lock) + lead * f.vz;
  const aimY = lerp(1.05, lerp(0.9, 1.15, f.big), f.lock) + 0.29 * q.y;
  // Offset the look point a little to the camera's side, so Riku sits off centre.
  const shoulder = 0.45 * f.sideEase * (1 - f.lock);
  const look = new T.Vector3(aimX + shoulder * Math.cos(f.yaw), aimY, aimZ - shoulder * Math.sin(f.yaw));

  if (!f.aim) {
    cam.position.copy(target3);
    f.aim = look.clone();
  }
  cam.position.lerp(target3, 1 - Math.exp(-dt * o.pick(9, 7, 6)));
  f.aim.lerp(look, 1 - Math.exp(-dt * 10));
  const reveal = Math.sin(Math.PI * o.reveal) * o.pick(0.55, 0.8, 1);
  cam.position.x += reveal * 0.75;
  cam.position.y -= reveal * 0.6;
  const aim = f.aim.clone();
  if (o.ending) {
    // A raised shot from just off Riku's shoulder, so the bell shows above his head
    // and the lane lanterns stay at the edge of the frame.
    const dolly = smoothstep(o.ending, 0, 1.4);
    const side = q.x > 0.4 ? -1 : 1;
    cam.position.lerp(
      target3.set(q.x * 0.5 + side * (portrait ? 0.9 : 1.2), portrait ? 3.0 : 2.9, q.z + (portrait ? 7 : 5.8)),
      dolly,
    );
    aim.lerp(target3.set(q.x * 0.4 + side * 0.2, 1.9, -25.2), dolly);
    f.aim.copy(aim);
  }
  cam.lookAt(aim.addScaledVector(new T.Vector3(0, 0.9, -2), reveal));
  const shake = o.impact * o.impact * o.pick(0.035, 0.072, 0.108);
  cam.position.x += Math.sin(o.time * 131) * shake;
  cam.position.y += Math.cos(o.time * 97) * shake;
  return f;
}

// Screen rectangle of an upright body, as [left, bottom, right, top] in -1..1.
export function screenBox(cam, x, z, size) {
  const box = [Infinity, Infinity, -Infinity, -Infinity],
    v = new T.Vector3();
  for (const dx of [-size.half, size.half])
    for (const dz of [-size.half, size.half])
      for (const y of [0, size.top]) {
        v.set(x + dx, y, z + dz).project(cam);
        box[0] = Math.min(box[0], v.x);
        box[1] = Math.min(box[1], v.y);
        box[2] = Math.max(box[2], v.x);
        box[3] = Math.max(box[3], v.y);
      }
  return box;
}
// How much of the foe Riku covers on screen, from 0 to 1: the share of points
// on the foe's body that fall inside Riku's egg-shaped outline. Only counts
// when Riku is nearer the camera than the foe.
export function occlusion(cam, q, foe, size) {
  const riku = new T.Vector3(q.x, RIKU.top / 2, q.z);
  if (cam.position.distanceTo(riku) > cam.position.distanceTo(new T.Vector3(foe.x, size.top / 2, foe.z))) return 0;
  const box = screenBox(cam, q.x, q.z, RIKU);
  const c = riku.clone().project(cam);
  const rx = (box[2] - box[0]) / 2,
    ry = (box[3] - box[1]) / 2;
  // Sample the side of the foe that faces the camera.
  const toward = new T.Vector3(cam.position.x - foe.x, 0, cam.position.z - foe.z).normalize();
  const across = new T.Vector3(-toward.z, 0, toward.x);
  let hidden = 0,
    total = 0;
  const v = new T.Vector3();
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 7; j++) {
      const u = (i / 6) * 2 - 1,
        h = 0.08 + (j / 6) * 0.88;
      // Round off the corners, as the dinos are rounded.
      if (u * u + (2 * h - 1) ** 2 > 1.5) continue;
      v.set(foe.x, h * size.top, foe.z)
        .addScaledVector(across, u * size.half * 0.9)
        .addScaledVector(toward, size.half * 0.5)
        .project(cam);
      total++;
      if (((v.x - c.x) / rx) ** 2 + ((v.y - c.y) / ry) ** 2 < 1) hidden++;
    }
  return hidden / total;
}

// How far to fade Riku (0 = solid) when he still covers the little dino at
// close range. The big dino is tall enough to stay readable behind him.
export const fadeFor = (covered) => 0.55 * smoothstep(covered, 0.4, 0.75);
