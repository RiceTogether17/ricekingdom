import * as T from "three";
import { clamp, open } from "./quest.js";

// Follow-camera framing, kept free of the DOM so it can be tested in Node.
// The camera follows Riku with a little lag and look-ahead, eases wide for the
// shrine guardian, and rises for the little dino so a smaller foe and its red
// ring are never hidden behind Riku's head.
const { damp, lerp, smoothstep } = T.MathUtils;

// Heights used to keep foes in view, in world units.
export const RIKU_TOP = 1.8;
export const DINO_HEAD = 1.1;

// 1 when the little dino is close enough to fight, 0 when it is far away.
export function duelWeight(q) {
  const foe = q.foes[0];
  if (!foe.hp || q.z < -4.6) return 0;
  return smoothstep(-Math.hypot(q.x - foe.x, q.z - foe.z), -6.6, -3.4);
}

// 1 while the shrine guardian is alive and Riku is on the far side of the gate.
export function arenaWeight(q) {
  const boss = q.foes[1];
  return boss.hp && open(q) ? smoothstep(-q.z, 13.5, 18) : 0;
}

// o: { portrait, pick(low, mid, high), reveal, ending, impact, time }
// f: the state returned by the previous call, or null on the first frame.
export function followCamera(f, cam, q, dt, o) {
  const boss = q.foes[1],
    little = q.foes[0],
    portrait = o.portrait;
  if (!f)
    f = { x: q.x, z: q.z, vx: 0, vz: 0, wide: arenaWeight(q), duel: duelWeight(q) };
  const speed = Math.max(0.001, dt) * 5.55;
  f.vx = damp(f.vx, clamp((q.x - f.x) / speed, -1, 1), 6, dt);
  f.vz = damp(f.vz, clamp((q.z - f.z) / speed, -1, 1), 6, dt);
  f.x = q.x;
  f.z = q.z;
  f.wide = damp(f.wide, arenaWeight(q), 4, dt);
  f.duel = damp(f.duel, duelWeight(q), 5, dt);
  const welcome = portrait ? 0.37 * smoothstep(q.z, 3, 7) : 0;
  const x = lerp(q.x, boss.x, 0.46 * f.wide) + welcome;
  const z = lerp(q.z, boss.z, 0.33 * f.wide);
  const back =
    (portrait ? 8.35 : 5.76) + f.wide * (portrait ? 5.9 : 2.1) + f.duel * (portrait ? -1.6 : 0.6);
  const rise = (portrait ? 4.45 : 3.16) + f.wide * 3.3 + f.duel * (portrait ? 2.6 : 3.2);
  // House eaves end at |x|=4.377. Keep the camera and near plane inside the lane.
  const target = new T.Vector3(clamp(0.84 * x, -3.64, 3.64), rise, z + back);
  if (!f.aim) {
    cam.position.copy(target);
    f.aim = new T.Vector3(x, 0.94, z - 2.48);
  }
  cam.position.lerp(target, 1 - Math.exp(-dt * o.pick(10, 8, 7)));
  const lead = o.pick(0.55, 0.81, 0.94) * (1 - f.wide) * (1 - f.duel);
  // During the duel, aim between Riku and the dino so both stay in frame.
  const aimX = lerp(x * 0.94, little.x, 0.35 * f.duel);
  const aimZ = lerp(z - 2.48, little.z - 0.6, 0.3 * f.duel);
  target.set(
    aimX + lead * f.vx,
    0.94 + 0.29 * q.y - 0.07 * f.wide - 0.12 * f.duel,
    aimZ + lead * f.vz + 1.6 * f.wide,
  );
  f.aim.lerp(target, 1 - Math.exp(-dt * 12));
  const shot = Math.sin(Math.PI * o.reveal) * o.pick(0.55, 0.8, 1);
  cam.position.x += shot * 0.75;
  cam.position.y -= shot * 0.6;
  if (o.ending) {
    // A raised shot from just off Riku's shoulder, so the bell shows above his head
    // and the lane lanterns stay at the edge of the frame.
    const dolly = smoothstep(o.ending, 0, 1.4);
    const side = q.x > 0.4 ? -1 : 1;
    cam.position.lerp(
      target.set(q.x * 0.5 + side * (portrait ? 0.9 : 1.2), portrait ? 3.0 : 2.9, q.z + (portrait ? 7 : 5.8)),
      dolly,
    );
    f.aim.lerp(target.set(q.x * 0.4 + side * 0.2, 1.9, -25.2), dolly);
  }
  cam.lookAt(target.copy(f.aim).addScaledVector(new T.Vector3(0, 0.9, -2), shot));
  const shake = o.impact * o.impact * o.pick(0.035, 0.072, 0.108);
  cam.position.x += Math.sin(o.time * 131) * shake;
  cam.position.y += Math.cos(o.time * 97) * shake;
  return f;
}
