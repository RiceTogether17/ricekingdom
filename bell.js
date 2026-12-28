import * as T from "three";
import { group, mesh, box, tube, pi, paint } from "./models.js";
import { glowMap } from "./atmosphere.js";
import { sweptRoof } from "./roofs.js";

const { smoothstep, clamp } = T.MathUtils;

// Where the bell hangs. quest.js wins the game when Riku walks up to (0, -26).
export const BELL = { x: 0, z: -26, lip: 1.95, crown: 3.2 };
// Seconds into the ending when the striker meets the bell.
export const STRIKE = 0.78;
// The ending lasts this long before the "bell rings again" panel.
export const ENDING = 3.1;

// The striker draws back, swings in and rests against the bell.
export function strikerSwing(e) {
  if (e <= 0) return 0;
  if (e <= STRIKE) {
    const back = smoothstep(e, 0, 0.5) * 0.62;
    const swing = smoothstep(e, 0.5, STRIKE);
    return back * (1 - swing) - swing * 0.04;
  }
  // It bounces off the bronze and swings to rest.
  const h = e - STRIKE;
  return -0.04 * Math.exp(-h * 20) + 0.16 * Math.sin(h * 6) * Math.exp(-h * 3);
}
// The bell drops into its frame when the guardian is beaten. 0 = home.
export function dropHeight(t) {
  if (t >= 1.25) return 0;
  const k = clamp(t / 1.25, 0, 1);
  // Ease in from above, with one small bounce as it catches on the beam.
  const fall = (1 - k) ** 2 * 5.5;
  const bounce = k > 0.72 ? 0.16 * Math.sin(((k - 0.72) / 0.28) * pi) : 0;
  return fall + bounce;
}

// A bronze temple bell in a small lacquered frame, drawn from simple solids.
export function templeBell(scene,frost=false) {
  const root = group(scene, BELL.x, 0, BELL.z);
  const frame = group(root);
  const red = paint(frost?0x4c93b1:0x8f2718),
    wood = paint(frost?0x2e5068:0x542d23),
    roof = paint(frost?0xc3dfec:0x203341),
    stone = paint(frost?0x6a8ba9:0x6b6a66),
    rope = paint(0xd9b46a);
  for (const s of [-1, 1]) {
    box(frame, stone, s * 1.3, 0.12, 0, 0.46, 0.24, 0.46, 0.05);
    box(frame, red, s * 1.3, 1.85, 0, 0.2, 3.5, 0.2);
    box(frame, red, s * 1.3, 2.9, 0.42, 0.11, 0.11, 0.84).rotation.x = 0.6;
    box(frame, red, s * 1.3, 2.9, -0.42, 0.11, 0.11, 0.84).rotation.x = -0.6;
  }
  box(frame, wood, 0, 3.55, 0, 3.1, 0.22, 0.26);
  box(frame, wood, 0, 3.3, 0, 2.6, 0.12, 0.18);
  // A short rail carries the striker on Riku's side of the bell.
  box(frame, wood, 0, 3.55, 0.75, 0.16, 0.14, 1.5);
  if(frost){
    // Crystal summit pavilion: a sharp faceted canopy with icy eaves;
    // the striker and bell pivot positions are identical to the original.
    const hood=mesh(frame,new T.ConeGeometry(1.36,1.12,4),roof,0,4.17,0);
    hood.rotation.y=pi/4;hood.scale.set(1.75,1,1.17);
    mesh(frame,new T.OctahedronGeometry(.24),red,0,4.90,0).scale.y=1.45;
  }else{
  // A small swept roof, matching the shrine hall behind it.
  const cover = sweptRoof({ width: 4.3, depth: 2.7, rise: 0.72, lift: 0.32, hip: 0.6, tile: 0.24, thick: 0.08, rows: 6 });
  mesh(frame, cover, roof, 0, 3.66, 0);
  const { half } = cover.userData.ridge;
  box(frame, roof, 0, 4.42, 0, half * 2 + 0.3, 0.16, 0.2);
  for (const s of [-1, 1]) box(frame, red, 0, 3.6, s * 1.2, 3.7, 0.08, 0.08);

  }

  // The bell itself: a cast bronze shell with bands, studs and a hanging loop.
  const bell = group(root, 0, BELL.crown, 0);
  const bronze = new T.MeshStandardMaterial({
    color: 0xb9823b,
    metalness: 0.45,
    roughness: 0.4,
    emissive: 0x2b1405,
  });
  const dark = new T.MeshStandardMaterial({ color: 0x5b3a1c, metalness: 0.4, roughness: 0.55 });
  const height = BELL.crown - BELL.lip;
  const profile = [
    [0.001, 0],
    [0.3, -0.01],
    [0.42, -0.08],
    [0.45, -0.2],
    [0.46, -0.6],
    [0.48, -0.95],
    [0.53, -height + 0.06],
    [0.55, -height],
    [0.47, -height + 0.02],
    [0.45, -height + 0.1],
  ].map(([r, y]) => new T.Vector2(r, y));
  const shell = mesh(bell, new T.LatheGeometry(profile, 40), bronze, 0, 0, 0);
  shell.material.side = T.DoubleSide;
  for (const y of [-0.16, -0.62, -0.84]) {
    const band = mesh(bell, new T.TorusGeometry(y < -0.7 ? 0.475 : 0.455, 0.022, 6, 40), dark, 0, y, 0);
    band.rotation.x = pi / 2;
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2 + pi / 4;
    const strap = box(bell, dark, Math.sin(a) * 0.46, -0.4, Math.cos(a) * 0.46, 0.05, 0.5, 0.02);
    strap.rotation.y = a;
  }
  // Four panels of studs between the straps.
  const studs = new T.InstancedMesh(new T.SphereGeometry(0.03, 8, 6), bronze, 36);
  const pose = new T.Object3D();
  let n = 0;
  for (let p = 0; p < 4; p++)
    for (let row = 0; row < 3; row++)
      for (let col = -1; col <= 1; col++) {
        const a = (p * pi) / 2 + col * 0.2;
        const r = 0.465;
        pose.position.set(Math.sin(a) * r, -0.24 - row * 0.11, Math.cos(a) * r);
        pose.updateMatrix();
        studs.setMatrixAt(n++, pose.matrix);
      }
  bell.add(studs);
  // The striking seat is a lotus boss facing Riku.
  const seat = mesh(bell, new T.CylinderGeometry(0.09, 0.09, 0.03, 16), dark, 0, -0.95, 0.485);
  seat.rotation.x = pi / 2;
  const loop = mesh(bell, new T.TorusGeometry(0.13, 0.035, 8, 20), dark, 0, 0.11, 0);
  loop.rotation.y = pi / 2;
  tube(bell, rope, 0, 0.24, 0, 0.025, 0.2);

  // The striker hangs from the rail by two ropes and swings into the seat.
  const seatY = BELL.crown - 0.95,
    drop = 3.48 - seatY;
  const pivot = group(root, 0, 3.48, 0.485 + 0.05 + 0.6);
  const log = tube(pivot, wood, 0, -drop, 0, 0.1, 1.2, 0.1, 12);
  log.rotation.x = pi / 2;
  for (const dz of [-0.4, 0.4]) tube(pivot, rope, 0, -drop / 2, dz, 0.014, drop, 0.014, 5);

  // A warm glow behind the bell, and a ring of light that spreads when it is struck.
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap(),
      color: 0xffa13a,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.position.set(0, BELL.crown - height / 2, -0.2);
  glow.scale.setScalar(3.2);
  root.add(glow);
  // A ring of light that faces the camera and spreads out when the bell is struck.
  const wave = mesh(
    root,
    new T.RingGeometry(0.93, 1, 64),
    new T.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    0,
    BELL.crown - height * 0.5,
    0,
  );
  wave.visible = false;

  let freed = -1,
    struck = false;
  return function update(dt, time, free, ending, onStrike, camera) {
    if (!free) freed = -1;
    else if (freed < 0) freed = 0;
    else freed += dt;
    root.visible = free;
    bell.visible = free;
    const drop = free ? dropHeight(freed) : 0;
    const hit = Math.max(0, ending - STRIKE);
    const ringing = ending > STRIKE ? Math.exp(-hit * 1.6) : 0;
    bell.position.y = BELL.crown + drop;
    bell.rotation.x = -0.09 * ringing * Math.sin(hit * 9);
    bell.rotation.z = free && !ending ? 0.025 * Math.sin(time * 1.3) : 0;
    pivot.rotation.x = -strikerSwing(ending);
    if (!ending) struck = false;
    else if (!struck && ending >= STRIKE) {
      struck = true;
      onStrike?.();
    }
    const beckon = free && freed > 1.25 ? 0.3 + 0.12 * Math.sin(time * 2.4) : 0;
    glow.material.opacity = Math.max(beckon, 0.95 * ringing);
    const spread = ending > STRIKE ? hit : 9;
    wave.visible = spread < 1.4;
    if (wave.visible) {
      wave.scale.setScalar(0.7 + spread * 2.2);
      wave.material.opacity = 0.7 * (1 - spread / 1.4) ** 2;
      if (camera) wave.quaternion.copy(camera.quaternion);
    }
  };
}
