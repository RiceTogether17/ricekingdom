import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const pi = Math.PI,
  dark = 0x302532,
  cream = 0xfff6db,
  gold = 0xffb331;
let seed = 77;
export function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const paints = new Map();
export function paint(color) {
  if (color.isMaterial) return color;
  if (!paints.has(color))
    paints.set(color, new T.MeshStandardMaterial({ color, roughness: 0.86 }));
  return paints.get(color);
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mesh(g, geo, c, x, y, z) {
  const o = new T.Mesh(geo, paint(c));
  g.add(o);
  o.position.set(x, y, z);
  return o;
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 20, 14),
  rock = new T.DodecahedronGeometry(1);
export function box(g, c, x, y, z, w, h, d, r = 0) {
  if (r) return mesh(g, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z);
  const m = mesh(g, cube, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function ball(g, c, x, y, z, w, h = w, d = w, rough = false) {
  const m = mesh(g, rough ? rock : sphere, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function tube(g, c, x, y, z, r, h, b = r, n = 16) {
  return mesh(g, new T.CylinderGeometry(r, b, h, n), c, x, y, z);
}
export function texture(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    transparent: false,
    alphaTest: 0.3,
  });
}
// Bake static pieces into one draw per material. Animated joints stay separate.
export function batch(g) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    buckets = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.index
      ? o.geometry.toNonIndexed()
      : o.geometry.clone();
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(geo);
  });
  g.clear();
  for (const [mat, parts] of buckets)
    mesh(g, mergeGeometries(parts), mat, 0, 0, 0);
}
// Relief on the rice, woven band and scales catches grazing light.
function relief(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const c = canvas.getContext("2d");
  c.fillStyle = "#666";
  c.fillRect(0, 0, 512, 256);
  if (type === "fabric") {
    for (let i = 0; i < 512; i += 4) {
      c.fillStyle = "#888";
      c.fillRect(i, 0, 2, 256);
      c.fillStyle = "#999";
      c.fillRect(0, i, 512, 1);
    }
  } else {
    for (let i = 0; i < 2400; i++) {
      const scale = type === "scales";
      c.save();
      c.translate(
        scale ? (i % 40) * 13 + (Math.floor(i / 40) % 2) * 6 : rand() * 512,
        scale ? Math.floor(i / 40) * 8 : rand() * 256,
      );
      if (!scale) c.rotate(rand() * pi);
      c.scale(scale ? 7 : 4, scale ? 6 : 2.2);
      const grain = c.createRadialGradient(0, 0, 0.15, 0, 0, 1);
      grain.addColorStop(0, "#eee");
      grain.addColorStop(0.75, "#aaa");
      grain.addColorStop(1, "#666");
      c.fillStyle = grain;
      c.beginPath();
      c.arc(0, 0, 1, 0, pi * 2);
      c.fill();
      c.restore();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
const grains = relief("rice"),
  cloth = relief("fabric"),
  scales = relief("scales");
const soy = 0x8b4c30,
  rice = 0xfffdf2;
function grainBody(g, giri) {
  const rings = [
    [0.02, 0.13],
    [0.49, 0.13],
    [0.68, 0.19],
    [0.81, 0.35],
    [0.85, 0.57],
    [0.79, 0.95],
    [0.68, 1.27],
    [0.54, 1.52],
    [0.36, 1.66],
    [0, 1.71],
  ];
  const shape = new T.SplineCurve(
    rings.map((p) => new T.Vector2(...p)),
  ).getPoints(50);
  const skin = texture(1024, 512, (c) => {
    c.fillStyle = "#fffcf0";
    c.fillRect(0, 0, 1024, 512);
    function fleck(x, y, r, col) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y, r, r * 1.2, rand() * 3, 0, pi * 2);
      c.fill();
    }
    for (let i = 0; i < 550; i++)
      fleck(rand() * 1024, rand() * 512, rand() * 5 + 1, "#f7eddc");
    if (!giri)
      for (const [u, v] of [
        [0.25, 0.51],
        [0.32, 0.32],
        [0.7, 0.39],
        [0.78, 0.56],
        [0.12, 0.28],
        [0.91, 0.54],
        [0.03, 0.4],
        [0.52, 0.1],
        [0.38, 0.64],
      ]) {
        for (let j = 0; j < 19; j++)
          fleck(
            u * 1024 + rand() * 50 - 25,
            v * 512 + rand() * 43 - 21,
            5 + rand() * 13,
            "#925335",
          );
      }
    for (let i = 0; i < 100; i++) {
      let x = rand() * 1024,
        y = rand() * 512;
      if (Math.abs(x - 512) > 113 || y > 310)
        fleck(x, y, giri ? 4 : 2, giri ? "#c99657" : "#9b5e40");
    }
  });
  skin.bumpMap = grains;
  skin.bumpScale = 0.008;
  skin.roughness = 0.51;
  const body = mesh(g, new T.LatheGeometry(shape, 56), skin, 0, 0, 0);
  body.rotation.y = pi;
  body.scale.z = 0.74;
  for (const s of [-1, 1]) {
    ball(g, rice, s * 0.785, 0.58, 0.19, 0.145, 0.22, 0.15).rotation.z =
      s * 0.27;
    const x = s * 0.23;
    if (giri) {
      ball(g, dark, x, 1.02, 0.546, 0.085, 0.102, 0.046);
      ball(g, 0xffffff, x - 0.021, 1.055, 0.591, 0.026);
      box(g, 0x3c3224, x, 1.21, 0.522, 0.36, 0.127, 0.092, 0.024).rotation.z =
        s * 0.09;
    } else {
      const eye = group(g, x, 1.047, 0.546);
      eye.rotation.y = s * 0.23;
      mesh(
        eye,
        new T.SphereGeometry(0.112, 24, 10, 0, 2 * pi, pi / 2, pi / 2),
        0x6a8643,
        0,
        0,
        0,
      ).scale.set(1, 0.78, 0.47);
      mesh(
        eye,
        new T.SphereGeometry(0.098, 24, 10, 0, 2 * pi, pi / 2, pi / 2),
        0x211c1b,
        0,
        0,
        0.008,
      ).scale.set(1, 0.77, 0.51);
      for (let i = 1; i < 7; i++)
        ball(
          eye,
          0xb1b857,
          0.105 * Math.cos((i * pi) / 7),
          -0.08 * Math.sin((i * pi) / 7),
          0.014,
          0.007,
        );
    }
  }
  if (!giri) {
    box(g, dark, 0, 0.89, 0.596, 0.18, 0.03, 0.033, 0.013);
    const band = texture(1024, 144, (c) => {
      c.fillStyle = "#28232b";
      c.fillRect(0, 0, 1024, 144);
      c.translate(512, 0);
      c.scale(0.47, 1);
      c.translate(-512, 0);
      c.fillStyle = "#eb3e2d";
      c.beginPath();
      c.arc(512, 72, 37, 0, 2 * pi);
      c.fill();
      c.strokeStyle = "#fff4d9";
      c.lineWidth = 7;
      c.lineCap = "round";
      for (const path of [
        "M393 74L435 29L476 72 M414 68H454 M412 112V84H458V112H412",
        "M575 54H605 M590 29V115 M590 55L574 93 M590 61L605 80 M632 29L611 59 M627 39H655L612 84 M620 51L660 84 M619 112V84H651V112H619",
      ]) {
        c.save();
        c.translate(path.startsWith("M393") ? -18 : 0, 0);
        c.stroke(new Path2D(path));
        c.restore();
      }
    });
    band.bumpMap = cloth;
    band.bumpScale = 0.006;
    const b = mesh(
      g,
      new T.CylinderGeometry(0.626, 0.744, 0.25, 64, 1, true, pi),
      band,
      0,
      1.344,
      0,
    );
    b.scale.z = 0.79;
    for (let i = 0; i < 2; i++)
      box(
        g,
        dark,
        -0.73,
        1.23 - i * 0.12,
        -0.08,
        0.44,
        0.12,
        0.095,
        0.03,
      ).rotation.z = 0.34 + i * 0.4;
    const note = texture(220, 356, (c) => {
      c.fillStyle = "#bdd489";
      c.fillRect(0, 0, 220, 356);
      c.lineWidth = 6;
      c.strokeStyle = "#456041";
      c.strokeRect(6, 6, 208, 344);
      c.strokeRect(19, 17, 182, 322);
      for (let y of [0, 356]) {
        c.beginPath();
        c.arc(110, y, 67, 0, pi * 2);
        c.stroke();
      }
      c.rotate(-pi / 2);
      c.fillStyle = "#334e35";
      c.font = "bold 72px serif";
      c.textAlign = "center";
      c.fillText("ONE", -178, 137);
      c.font = "bold 15px monospace";
      c.fillText("RK 010238", -178, 39);
    });
    mesh(g, new T.PlaneGeometry(0.402, 0.65), note, 0, 0.49, 0.634);
  } else {
    mesh(
      g,
      new T.SphereGeometry(0.096, 20, 10, 0, pi * 2, pi / 2, pi / 2),
      dark,
      0,
      0.917,
      0.598,
    ).scale.set(1, 0.93, 0.35);
    ball(g, 0xff7864, 0, 0.857, 0.622, 0.052, 0.026, 0.018);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        box(
          g,
          0xffb320,
          0.227 * i,
          0.504 + 0.196 * j,
          0.62 - 0.02 * i * i,
          0.226,
          0.194,
          0.114,
          0.048,
        );
    tube(g, 0xffbf6a, 0, 1.57, 0, 0.844, 0.31, 0.855, 40).scale.z = 0.86;
    for (const y of [1.424, 1.682])
      tube(g, 0xb76b38, 0, y, 0, 0.86, 0.026, 0.86, 40).scale.z = 0.86;
    for (let i = -6; i <= 6; i++) {
      const angle = i * 0.21;
      box(
        g,
        0xd48a46,
        0.849 * Math.sin(angle),
        1.554,
        0.735 * Math.cos(angle),
        0.009,
        0.222,
        0.014,
      );
    }
    for (let i = 0; i < 6; i++)
      tube(
        g,
        i % 2 ? 0xffc26c : 0xaa5927,
        0,
        1.726 + i * 0.043,
        0,
        0.826 - 0.12 * i,
        0.049,
        0.86 - 0.12 * i,
        32,
      ).scale.z = 0.86;
    for (const s of [-1, 1]) {
      ball(g, 0xffcb71, s * 0.755, 1.292, 0, 0.212, 0.147, 0.134).rotation.z =
        s * 0.47;
      for (let i = -1; i <= 1; i++)
        ball(
          g,
          0xffdd99,
          s * 0.767 + i * 0.068,
          1.323 + s * i * 0.038,
          0.086,
          0.047,
          0.098,
          0.048,
        );
      box(g, 0xb43726, s * 0.675, 1.243, 0.234, 0.045, 0.412, 0.05).rotation.z =
        -s * 0.31;
    }
  }
}
export function hero(scene, giri = false) {
  const root = group(scene),
    body = group(root),
    feet = [];
  grainBody(body, giri);
  for (const s of [-1, 1])
    feet.push(ball(root, rice, s * 0.385, 0.112, 0.055, 0.168, 0.116, 0.193));
  const blade = group(root, 0, 0.72, 0);
  if (!giri) {
    const sheath = group(body, 0, 0.88, -0.48);
    sheath.rotation.z = 0.736;
    tube(sheath, dark, 0, -0.09, 0, 0.083, 1.89);
    tube(sheath, gold, 0, 0.86, 0, 0.16, 0.066);
    tube(sheath, 0x3b2928, 0, 1.14, 0, 0.072, 0.53);
    for (let i = 0; i < 4; i++)
      tube(sheath, gold, 0, 0.99 + i * 0.125, 0, 0.078, 0.036);
    box(blade, 0xc6efff, 0, 0, 1.47, 0.096, 0.074, 1.46, 0.028);
    box(blade, gold, 0, 0, 0.86, 0.32, 0.23, 0.09, 0.035);
    mesh(
      blade,
      new T.RingGeometry(1.68, 2.24, 48, 1, -1.23, 2.13),
      new T.MeshBasicMaterial({
        color: 0xffed95,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.64,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
      0,
      0,
      0,
    ).rotation.set(pi / 2, 0, pi / 2);
    for (let i = 0; i < 3; i++) {
      const edge = mesh(
        blade,
        new T.RingGeometry(
          2.24 + i * 0.058,
          2.264 + i * 0.058,
          48,
          1,
          -1.64 + i * 0.23,
          2.35 - i * 0.36,
        ),
        new T.MeshBasicMaterial({
          color: i ? 0xff972a : 0xfff9c9,
          side: T.DoubleSide,
          transparent: true,
          opacity: 1 - i * 0.24,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
        0,
        0,
        0,
      );
      edge.rotation.set(pi / 2, 0, pi / 2);
    }
    blade.visible = false;
  }
  batch(body);
  return { root, body, feet, blade };
}
export function dino(scene, boss) {
  const root = group(scene),
    body = group(root),
    feet = [];
  const c = paint(boss ? 0xc14729 : 0x26837b);
  c.bumpMap = scales;
  c.bumpScale = 0.018;
  c.roughness = 0.49;
  if (boss) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const plate = box(
          body,
          0x513738,
          s * (0.68 + 0.05 * i),
          1.17 - 0.13 * i,
          0.03,
          0.53,
          0.126,
          0.77,
          0.055,
        );
        plate.rotation.z = -s * 0.25;
        box(
          body,
          gold,
          s * (0.68 + 0.05 * i),
          1.126 - 0.13 * i,
          0.04,
          0.55,
          0.028,
          0.78,
        ).rotation.z = -s * 0.25;
      }
      box(
        body,
        0x82301d,
        s * 0.35,
        1.84,
        0.765,
        0.51,
        0.125,
        0.192,
        0.06,
      ).rotation.z = s * 0.24;
      for (let i = 0; i < 3; i++)
        tube(
          body,
          cream,
          s * (0.282 + 0.106 * i),
          0.108,
          0.468,
          0.067,
          0.164,
          0.012,
          8,
        ).rotation.x = -1.4;
    }
    for (let j = -2; j <= 2; j++)
      ball(body, gold, j * 0.14, 0.965, 0.79 - 0.019 * j * j, 0.057);
  }
  ball(body, c, 0, 0.84, 0, 0.64, 0.72, 0.66);
  ball(body, cream, 0, 0.77, 0.35, 0.51, 0.52, 0.43);
  ball(body, c, 0, 1.52, 0.24, 0.792, 0.67, 0.71);
  box(body, c, 0, 1.32, 0.82, 1.29, 0.52, 0.8, 0.244);
  box(body, cream, 0, 1.12, 0.83, 1.15, 0.26, 0.68, 0.118);
  box(body, dark, 0, 1.212, 1.181, 0.79, 0.048, 0.071);
  for (const s of [-1, 1]) {
    ball(body, dark, s * 0.363, 1.67, 0.833, 0.111, 0.157, 0.068);
    ball(body, 0xffffff, s * 0.35, 1.735, 0.892, 0.035);
    ball(body, dark, s * 0.224, 1.45, 1.201, 0.044, 0.035, 0.031);
    tube(body, cream, s * 0.273, 1.164, 1.225, 0.082, 0.175, 0);
    ball(body, c, s * 0.602, 0.864, 0.334, 0.146, 0.149, 0.247);
    feet.push(ball(root, c, s * 0.401, 0.163, 0.167, 0.261, 0.176, 0.327));
    if (boss)
      tube(body, gold, s * 0.47, 2.092, 0.064, 0.01, 0.594, 0.17).rotation.z =
        -s * 0.47;
  }
  tube(body, c, 0, 0.62, -0.94, 0.04, 1.22, 0.37).rotation.x = -1.38;
  for (let i = 0; i < 6; i++)
    tube(
      body,
      gold,
      0,
      2.17 - 0.268 * i,
      -0.03 - 0.22 * i,
      0.01,
      0.38,
      0.19,
      6,
    );
  batch(body);
  root.scale.setScalar(boss ? 1.49 : 0.74);
  return { root, body, feet };
}
