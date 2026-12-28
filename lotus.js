import * as T from "three";
import {
  ball,
  box,
  tube,
  mesh,
  group,
  batch,
  pi,
  rand,
  texture,
} from "./models.js";
import { pick } from "./quality.js";
import { shrineStone } from "./atmosphere.js";
import { active } from "./quest.js";
import { makeOccluder, clearSightlines } from "./sightlines.js";

export const herdNames = {
  scout: "Petal horn",
  runner: "Sun dash",
  shield: "Shell horn",
  little: "Rose horn",
  captain: "Thorn chief",
  guardian: "Lotus king",
};

// Four planted feet, a low beaked head and a radial frill. The shoulder joints
// use the same gait signal as the arms on the upright village dinosaurs.
export function lotusDino(scene, role) {
  const boss = role === "guardian",
    chief = boss || role === "captain",
    swift = role === "runner";
  const root = group(scene),
    body = group(root),
    torso = group(body),
    head = group(body, 0, 0.97, 0.36),
    mask = group(head),
    jaw = group(head, 0, -0.16, 0.36),
    tail = group(body, 0, 0.58, -0.55),
    feet = [],
    arms = [],
    eyes = [];
  const skin = {
    guardian: 0x382461,
    captain: 0x642151,
    runner: 0xe7642d,
    scout: 0xc33b71,
    shield: 0x413284,
    little: 0x962654,
  }[role];
  const petal = chief ? 0xe63977 : swift ? 0xffbd32 : 0xff7d9f,
    ivory = 0xffefb3,
    ink = 0x210f30,
    jade = 0x43edcc;
  const oval = new T.SphereGeometry(1, 14, 10);
  function form(g, c, x, y, z, w, h, d) {
    const o = mesh(g, oval, c, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  form(torso, skin, 0, 0.67, -0.16, 0.65, 0.54, 0.95);
  for (let j = 0; j < 4; j++)
    form(
      torso,
      petal,
      0,
      1.15 - 0.065 * j * j,
      -0.16 - j * 0.25,
      0.26,
      0.16,
      0.18,
    );
  form(tail, skin, 0, 0, -0.48, 0.29, 0.24, 0.73);
  form(tail, petal, 0, 0.06, -1.09, 0.22, 0.18, 0.29);
  const count = swift ? 4 : chief ? 12 : 8;
  for (let i = 0; i <= count; i++) {
    const a = (i / count - 0.5) * 3.82,
      lobe = group(mask, 0, 0.04, -0.15);
    lobe.rotation.z = a;
    const h = (i % 2 ? 0.39 : 0.51) * (chief ? 1.25 : 1);
    form(lobe, skin, 0, 0.67, 0, 0.32, h, 0.145);
    form(lobe, petal, 0, 0.69, 0.043, 0.265, h * 0.86, 0.13);
    form(
      lobe,
      chief ? jade : ivory,
      0,
      0.68 + h * 0.46,
      0.155,
      0.074,
      0.115,
      0.036,
    );
  }
  form(mask, skin, 0, 0.03, 0.14, 0.68, 0.55, 0.51);
  form(mask, ivory, 0, -0.135, 0.48, 0.42, 0.28, 0.37);
  form(mask, ink, 0, -0.18, 0.76, 0.235, 0.139, 0.146);
  form(jaw, ivory, 0, -0.16, 0.23, 0.31, 0.139, 0.23);
  for (const s of [-1, 1]) {
    const leg = group(root, s * 0.39, 0.177, 0),
      fore = group(body, -s * 0.4, 0.44, 0.28);
    for (const [limb, y, z] of [
      [leg, 0.13, -0.52],
      [fore, -0.13, 0],
    ]) {
      form(limb, skin, 0, y, z, 0.236, 0.315, 0.25);
      form(limb, ivory, 0, y - 0.19, z + 0.079, 0.224, 0.12, 0.236);
      batch(limb);
    }
    feet.push(leg);
    arms.push(fore);
    const eye = group(head, s * 0.397, 0.071, 0.544);
    form(eye, ivory, 0, 0, 0, 0.168, 1, 0.083);
    form(eye, ink, -s * 0.014, 0, 0.05, 0.136, 0.91, 0.084);
    form(eye, 0xffffff, -0.04, 0.34, 0.134, 0.039, 0.21, 0.018);
    batch(eye);
    eyes.push(eye);
    const horn = tube(
      mask,
      ivory,
      0.396 * s,
      0.42,
      0.525,
      0.012,
      chief ? 0.91 : 0.53,
      0.124,
      12,
    );
    horn.rotation.set(0.81, 0, -s * 0.33);
    form(mask, petal, s * 0.469, -0.107, 0.501, 0.106, 0.046, 0.046);
  }
  if (role === "shield" || chief)
    for (const s of [-1, 1])
      form(torso, ivory, 0.56 * s, 0.82, 0, 0.24, 0.34, 0.44);
  if (chief) tube(mask, 0xffac2d, 0, 0.64, 0.37, 0.026, 0.84, 0.21, 6);
  form(mask, jade, 0, 0.25, 0.602, 0.109, 0.143, 0.05);
  for (const g of [mask, torso, tail, jaw]) batch(g);
  root.scale.setScalar(boss ? 1.52 : chief ? 1.06 : swift ? 0.74 : 0.84);
  return { root, body, head, jaw, tail, feet, arms, eyes, role, boss };
}

// The islands and the falls replace the village entirely, including its
// houses, street lighting, paddy fields and timber bridge.
export function lotusLake(scene, maple) {
  const land = group(scene),
    arch = group(scene),
    foreground = group(scene),
    removable = [],
    rim = 0xe7b766,
    deep = 0x194354;
  // Preserve a separate batch for tall scenery close to the player's path.
  // The old single land batch permanently baked these trees into the view.
  const removableGroup = () => { const g = group(foreground); removable.push(g); return g; };
  const stone = new T.MeshStandardMaterial({
    ...shrineStone(),
    color: 0xb2f3e6,
    roughness: 0.35,
  });
  const pool = texture(512, 512, (c) => {
    const n = c.canvas.width;
    c.fillStyle = "#178a95";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 1100; i++) {
      const x = rand() * n,
        y = rand() * n;
      c.fillStyle = i % 4 ? "#89e7ca40" : "#05547870";
      c.fillRect(x, y, rand() * 30, rand() * 2 + 0.4);
    }
  });
  pool.roughness = 0.25;
  pool.emissive.setHex(0x063443);
  pool.map.wrapS = pool.map.wrapT = T.RepeatWrapping;
  pool.map.repeat.set(9, 11);
  box(land, pool, 0, -0.34, 0, 94, 0.1, 92);
  function ring(x, z, r, w, y = 0.038, c = rim) {
    mesh(land, new T.RingGeometry(r - w, r, 80), c, x, y, z).rotation.x =
      -pi / 2;
  }
  // Scalloped limestone terraces with gold rims and petal inlays.
  function island(x, z, r, y = 0) {
    tube(land, deep, x, y - 0.32, z, r + 0.08, 0.58, r - 0.16, 64);
    tube(land, rim, x, y - 0.13, z, r + 0.1, 0.065, r + 0.1, 64);
    tube(land, stone, x, y - 0.035, z, r, 0.122, r, 64);
    ring(x, z, r - 0.21, 0.06, y + 0.03);
    ring(x, z, r - 0.37, 0.025, y + 0.03);
  }
  [21, 13, 5, -0.65, -14.5].forEach((z, i) => island(0, z, 6.36, -i * 0.001));

  island(10, 7.15, 4.3, -0.005);
  island(0, -22, 8.06, 0.06);
  for (const z of [15, 0, -22]) {
    const y = z === -22 ? 0.096 : 0.035;
    ring(0, z, 3.52, 0.053, y);
    ring(0, z, 3.37, 0.033, y);
    for (let i = 0; i < 16; i++) {
      const a = (i * pi) / 8;
      const o = mesh(
        land,
        new T.RingGeometry(0.81, 1, 18),
        deep,
        2.43 * Math.sin(a),
        y,
        z + 2.43 * Math.cos(a),
      );
      o.scale.set(0.37, 0.86, 1);
      o.rotation.set(-pi / 2, a, 0, "YXZ");
    }
  }
  const falls = texture(128, 256, (c) => {
    const { width: w, height: h } = c.canvas;
    c.fillStyle = "#76d5d6";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 3 ? "#efffff60" : "#339dbb60";
      c.fillRect(rand() * w, rand() * h, rand() * 5, rand() * 98);
    }
  });
  falls.map.wrapT = T.RepeatWrapping;
  falls.emissive.setHex(0x276875);
  const cliff = new T.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 48; i++) {
    const s = i % 2 ? 1 : -1,
      z = 29 - Math.floor(i / 2) * 2.95,
      x = s * (12 + rand() * 7 + (s > 0 && z > 0 && z < 15 ? 7 : 0)),
      h = 3 + rand() * 12;
    // The east bank lies near the widened Jade Garden combat camera. Keep
    // those cliffs separately removable along with any tree on the ridge.
    const bank = x > 0 && z > 12 && z < 30 && x < 18 ? removableGroup() : land;
    const rock = mesh(bank, cliff, i % 3 ? 0x355362 : 0x476873, x, 0, z);
    rock.scale.set(4, h, 4);
    rock.rotation.y = i;
    const top = mesh(bank, cliff, 0x346453, x, h * 0.82, z);
    top.scale.set(3.7, h * 0.19, 3.8);
    if (i % 3 === 0) maple(bank, x, z, 1).position.y = h * 0.87;
  }
  for (const [x, z, h, w] of [
    [-9, 9, 8, 3.7],
    [9, 0, 10, 4],
    [-9, -16, 11, 5],
    [9, -21, 8, 4],
    [-4.5, -32, 14, 6],
    [4.5, -32, 14, 6],
  ]) {
    const wall = group(removableGroup(), x, 0, z);
    wall.rotation.y = z < -30 ? 0 : -Math.sign(x) * 1.04;
    box(wall, deep, 0, h / 2 - 1, -2, w + 1, h + 2, 3.8);
    for (let k = -2; k <= 2; k++)
      ball(
        wall,
        0x477052,
        (k * w) / 4,
        h - 0.21,
        -0.62,
        w * 0.23,
        0.58,
        0.85,
        true,
      );
    for (let i = 0; i < 7; i++) {
      const u = ((i - 3) * w) / 7;
      box(
        wall,
        falls,
        u,
        h * 0.49,
        0.17 + rand() * 0.24,
        w / 7 + 0.02,
        h + 0.24,
        0.48,
      );
      ball(wall, 0xc3f6ed, u, 0, 0.68, 1, rand() * 0.64 + 0.18, 0.83, true);
    }
  }
  for (const [x, z, s] of [
    [-7, 16, 1.35],
    [7, 13, 1.46],
    [-7, 5, 1.75],
    [7, -3, 1.56],
    [-7, -9, 1.4],
    [13, 4, 1.2],
    [-8, -25, 1.6],
    [8, -28, 1.65],
  ]) {
    island(x, z, 1.52);
    maple(removableGroup(), x, z, s);
  }
  // The moon door frames the captain. Hide it when the camera crosses it.
  for (const [g, z, r] of [
    [arch, -11.6, 4.1],
    [land, -30, 6.2],
  ]) {
    for (const [c, d, t] of [
      [deep, 0, 0.43],
      [rim, -0.43, 0.065],
      [rim, 0.43, 0.065],
    ]) {
      mesh(g, new T.TorusGeometry(r + d, t, 10, 80), c, 0, 2.32, z);
    }
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.24;
      mesh(
        g,
        new T.OctahedronGeometry(0.225),
        rim,
        r * Math.sin(a),
        2.32 + r * Math.cos(a),
        z + 0.46,
      );
    }
  }
  batch(arch);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = -5 - i;
      tube(land, deep, s * 1.42, -0.19, z, 1.14, 0.33, 1.04, 16);
      tube(
        land,
        0x489e84,
        s * 1.42,
        -0.012 + (i % 3) * 0.002,
        z,
        1.11,
        0.08,
        1.08,
        16,
      );
      ring(s * 1.42, z, 0.85, 0.046);
    }
  }
  batch(land);
  for (const prop of removable) batch(prop);
  const occluders = removable.map(makeOccluder);
  const configure = (o) => {
    if (o.isMesh) {
      o.receiveShadow = true;
      o.castShadow =
        o.material !== pool && o.material !== falls && o.material !== stone;
    }
  };
  land.traverse(configure);
  foreground.traverse(configure);
  const drift = new T.InstancedMesh(
    new T.CircleGeometry(0.063, 6),
    new T.MeshBasicMaterial({ color: 0xffa7c3, side: T.DoubleSide }),
    200,
  );
  scene.add(drift);
  drift.frustumCulled = false;
  const petal = new T.Object3D();
  return {
    arch,
    petals(t, q, cam, arena) {
      arch.visible = cam.position.z < -12.3 || q.z > -10.6;
      // Check the actual camera-to-fighter lines on every frame, including
      // the Jade Garden sentries and the approaches before and after a duel.
      // Do not remove background trees that never enter a combat sightline.
      const subjects = [{ x: q.x, y: q.y, z: q.z },
        ...q.foes.filter(e => e.hp && active(q,e)).map(e => ({ x:e.x, z:e.z, top:e.boss?2.7:1.95, half:e.boss?1.05:.87 }))];
      clearSightlines(occluders, cam, subjects);
      pool.map.offset.x = t * 0.013;
      falls.map.offset.y = t * 0.59;
      drift.count = arena ? 0 : pick(70, 130, 200);
      for (let i = 0; i < drift.count; i++) {
        petal.position.set(
          6 * Math.sin(5 * i) + Math.sin(t + i),
          7 - ((t * 0.78 + i * 3.83) % 7),
          q.z + 6 - ((i * 3.31) % 22),
        );
        petal.rotation.set(t + i, i, t * 1.7 + i);
        petal.scale.x = 0.54;
        petal.updateMatrix();
        drift.setMatrixAt(i, petal.matrix);
      }
      drift.instanceMatrix.needsUpdate = true;
    },
  };
}
