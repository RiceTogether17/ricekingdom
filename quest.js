export const coins = [
  [0, 6], [-1.7, 4], [0.92, 2], [0, -2],
  [0, -6], [0, -9], [-1.6, -12], [1.7, -14],
];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const enemy = (z, hp, boss = false) => ({
  x: 0, z, home: z, hp, max: hp, boss,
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
};
const comboKinds = ["cut", "sweep", "finish"];
export function create() {
  return {
    x: 0, y: 0, z: 8, vy: 0, angle: 0, hp: 5, inv: 0,
    swing: 0, strike: null, combo: 0, comboTime: 0, queue: null, queueTime: 0,
    dodge: 0, dodgeCooldown: 0, dodgeX: 0, dodgeZ: 0, focus: 0,
    walk: 0, collected: new Set(),
    foes: [enemy(-.5, 2), enemy(-22, 9, true)],
    won: false, tip: "", tipTime: 0, checkpoint: false, perfect: 0,
  };
}
export const open = (q) => q.collected.size >= 5 && !q.foes[0].hp;
export function grainCount(q) {
  const n = q.collected.size;
  return open(q) ? `◆ ${n}/8 bonus` : `◆ ${Math.min(5, n)}/5`;
}
export function goal(q) {
  if (!q.foes[1].hp) return "Ring the bell";
  if (!q.foes[0].hp) return open(q) ? "Defeat the shrine guardian" : "Find 5 grains";
  return q.z > 3 ? "Find 5 grains" : "Defeat the little dino";
}
export function attackProfile(e) { return patterns[e.pattern] || patterns.stomp; }
export function exposed(e) { return e.boss && e.phase === "recover" && e.exposed; }
export function retry(q) {
  if (!q.checkpoint) return create();
  const next = create();
  next.collected = new Set(q.collected);
  next.foes[0].hp = 0;
  next.z = -17.4;
  next.checkpoint = true;
  next.tip = "Shrine checkpoint • Try the guardian again";
  next.tipTime = 2.3;
  return next;
}
function move(q, dx, dz) {
  q.z = clamp(q.z + dz, open(q) ? -27 : -15.9, 10.4);
  const limit = q.z < -4.48 && q.z > -11.52 ? 1.74 : 4.68;
  if (limit < 2 && Math.abs(q.x) > 1.74) q.z = q.z > -8 ? -4.48 : -11.52;
  const edge = q.z < -4.48 && q.z > -11.52 ? 1.74 : 4.68;
  q.x = clamp(q.x + dx, -edge, edge);
}
const aimAt = (q, e) => Math.atan2(e.x - q.x, e.z - q.z);
const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
function active(q, e) { return e.boss ? q.z < -16.02 : q.z < 4.6 && q.z > -4.5; }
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
  if (distance(q, { x:2,z:6.4 }) < 1.63) tell("Giri • Tap Slash to chain cuts; hold for a heavy cut.");
  coins.forEach(([cx,cz], i) => {
    if (!q.collected.has(i) && Math.hypot(q.x-cx,q.z-cz) < 1.16) {
      q.collected.add(i); emit("coin", {x:cx,z:cz});
      if(q.collected.size===5) tell(q.foes[0].hp ? "Defeat the little dino to open the gate!" : "Five grains! Go to the gate.");
    }
  });
  if (q.z <= -15.8 && !open(q)) tell(q.foes[0].hp ? "Go back and defeat the little dino!" : "Find five grains to open the gate.");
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
        if (e.boss && !exposed(e) && s.kind !== "storm") {
          if (s.kind === "heavy" && e.phase === "recover") {
            // A charged cut breaks a recovering guard, not an incoming attack.
            // It creates an opening but does not grant a free damage hit.
            e.exposed = true; e.time = Math.max(e.time, .85);
            q.focus = Math.min(100,q.focus+12);
            emit("counter",e); tell("Guard broken! Follow up!");
          } else {
            emit("block",e); tell("Guarded • Evade the attack, then strike!");
          }
          continue;
        }
        e.hp = Math.max(0,e.hp-a.damage); e.flash=.21;
        q.focus = Math.min(100,q.focus+a.focus); emit("hit",e);
        if (!e.hp) tell(e.boss ? "The bell is free!" : "Cross the red bridge!");
      }
    }
    if (s.elapsed >= a.duration) {
      q.strike = null; q.swing = 0;
      if (q.queue) { const queued=q.queue; q.queue=null; q.queueTime=0; beginStrike(q,queued,emit); }
    }
  }
  for (const e of q.foes) {
    if (!e.hp) continue;
    e.flash = Math.max(0,e.flash-dt);
    if (!active(q,e)) { e.phase="idle"; e.exposed=false; e.x=0; e.z=e.home; continue; }
    e.time -= dt;
    const d=distance(q,e), separation=e.boss?1.94:1.21;
    if (d < separation && q.y < 1.18) {
      const nx=d?(q.x-e.x)/d:0,nz=d?(q.z-e.z)/d:1;
      q.x=clamp(e.x+nx*separation,-4.68,4.68);
      q.z=clamp(e.z+nz*separation,e.boss?-27:-4.45,e.boss?-16.05:4.59);
    }
    if (e.phase==="idle") {
      if (d < (e.boss?3.87:3.24)) {
        e.pattern = !e.boss ? "stomp" : e.hp <= 5 && e.turns % 2 === 1 ? "tail" : "quake";
        e.turns++; e.exposed=false; e.phase="charge";
        e.wind=attackProfile(e).wind; e.time=e.wind;
        emit("warn",e);
      } else if (d > 0) {
        e.x += ((q.x-e.x)/d)*dt*2.55; e.z += ((q.z-e.z)/d)*dt*2.55;
      }
    } else if (e.phase==="charge" && e.time<=0) {
      const profile=attackProfile(e);
      const inside=distance(q,e)<profile.radius;
      const airborne=e.pattern!=="tail" && q.y>=.42;
      const dodged=q.dodge>.035 && q.dodge<.28;
      const avoided=!inside || airborne || dodged;
      e.phase="recover"; e.exposed=avoided; e.time=e.boss?(avoided?1.65:1.02):.91;
      emit("stomp",e);
      if (avoided && e.boss) {
        if (inside || distance(q,e)<profile.radius+1.8) {
          q.focus=Math.min(100,q.focus+(dodged?35:25));
          if (dodged) q.perfect++;
        }
        tell(dodged ? "Perfect dodge! Strike now!" : "Guardian open! Strike now!");
        emit("counter",e);
      } else if (!avoided && !q.inv) {
        q.hp--; q.inv=1.24; emit("hurt",q);
        tell(profile.hint);
      }
    } else if (e.phase==="recover" && e.time<=0) { e.phase="idle"; e.exposed=false; }
  }
  if(q.hp && !q.foes[1].hp && Math.hypot(q.x,q.z+26)<1.65) { q.won=true; emit("win",q); }
}
