import {pick} from "./quality.js";
import * as T from "three";
import {
  group,
  box,
  ball,
  tube,
  mesh,
  pi,
  rand,
  dark,
  cream,
  gold,
  batch,
  paint,
  texture,
} from "./models.js";
import { paving, fibres, glowMap,weathered } from "./atmosphere.js";
const red = 0x8f2718,
  wood = 0x542d23,
  roof = 0x203341,
  grass = 0x314234;
const bark = fibres();
const timber=weathered("bark")
for (const colour of [wood, roof, red, 0x623124, 0x773c28]) {
  const m = paint(colour);
  Object.assign(m,colour===red?weathered("red"):colour===roof?weathered("roof"):timber);
  if(colour===roof)m.color.set(0x466069)
}
const paper = new T.MeshBasicMaterial({ color: 0xffcb64 });
const halos = glowMap();
const flame = new T.SpriteMaterial({
  map: halos,
  color: 0xff8424,
  transparent: true,
  opacity: 0.96,
  blending: T.AdditiveBlending,
  depthWrite: false,
});
const pool = new T.MeshBasicMaterial({
  map: halos,
  color: 0xff8732,
  transparent: true,
  opacity: 0.67,
  blending: T.AdditiveBlending,
  depthWrite: false,
});
const leaves = texture(256, 256, (c) => {
  for (let i = 0; i < 800; i++) {
    const angle = rand() * pi * 2,
      r = rand() ** 0.65 * 117;
    c.fillStyle = ["#ba321a", "#f48031", "#8e2318", "#da4723", "#ffb333"][
      i % 5
    ];
    c.beginPath();
    c.ellipse(
      128 + Math.cos(angle) * r,
      128 + Math.sin(angle) * r,
      3 + rand() * 5,
      2 + rand() * 2,
      angle + rand(),
      0,
      pi * 2,
    );
    c.fill();
  }
});
leaves.side = T.DoubleSide;
leaves.transparent = false;
leaves.alphaTest = 0.42;
function maple(g, x, z, s) {
  const t = group(g, x, 0, z);
  t.scale.setScalar(s);
  const lean = -Math.sign(x);
  const knots = [0, 1, 2, 3, 4].map(
    (i) => new T.Vector3(lean * i * 0.47, i * 1.1, Math.sin(i * 2) * 0.3),
  );
  for (let i = 0; i < 4; i++) {
    const a = knots[i],
      b = knots[i + 1],
      mid = a.clone().lerp(b, 0.5);
    const m = tube(
      t,
      wood,
      mid.x,
      mid.y,
      mid.z,
      0.36 - i * 0.083,
      a.distanceTo(b) + 0.19,
      0.46 - i * 0.08,
      9,
    );
    m.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 1 + rand() * 2.2;
    const end = new T.Vector3(
      lean * 2.45 + r * Math.cos(a),
      4.1 + rand() * 2.5,
      r * Math.sin(a),
    );
    // Keep low branches clear of the combat camera in both orientations.
    end.x = lean * Math.min(lean * end.x, (Math.abs(x) - 3.9) / s);
    const base = knots[2 + (i % 3)];
    const twig = tube(t, wood, 0, 0, 0, 0.036, end.distanceTo(base), 0.141, 7);
    twig.position.lerpVectors(base, end, 0.5);
    twig.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      end.clone().sub(base).normalize(),
    );
    for (let j = 0; j < 3; j++) {
      const plane = mesh(
        t,
        new T.PlaneGeometry(3.1, 2.12),
        leaves,
        end.x + rand() - 0.5,
        end.y + rand() - 0.4,
        end.z + rand() - 0.5,
      );
      plane.position.y = Math.max(plane.position.y, 5.5 / s);
      plane.rotation.set(rand() * 2 - 0.9, rand() * pi, rand() - 0.5);
    }
  }
}
function lantern(g, x, z) {
  tube(g, wood, x, 0.782, z, 0.064, 1.6);
  tube(g, dark, x, 1.312, z, 0.33, 0.114);
  tube(g, paper, x, 1.645, z, 0.31, 0.586, 0.31, 8);
  const halo = new T.Sprite(flame);
  halo.position.set(x, 1.645, z + 0.42);
  halo.scale.setScalar(2.85);
  g.parent.add(halo);
  mesh(g, new T.PlaneGeometry(5.8, 5.8), pool, x, 0.045, z).rotation.x =
    -pi / 2;
  for (let i = 0; i < 4; i++)
    tube(g, wood, x, 1.42 + i * 0.13, z, 0.312, 0.017, 0.312, 8);
  tube(g, roof, x, 2.046, z, 0.081, 0.266, 0.49, 8);
  for (let j = 0; j < 4; j++)
    tube(
      g,
      dark,
      x + 0.23 * Math.sin(0.78 + (j * pi) / 2),
      1.64,
      z + 0.23 * Math.cos(0.78 + (j * pi) / 2),
      0.025,
      0.68,
    );
}
function house(g, x, z, floors) {
  for (let i = 0; i < floors; i++) {
    const h = group(g, x, i * 2.69, z);
    h.scale.setScalar(1 - i * 0.079);
    box(h, 0x8a6a52, 0, 1.48, 0, 4.62, 2.96, 3.5);
    for (let j = -2; j <= 2; j++)
      box(h, wood, j * 1.15, 1.47, 1.762, 0.13, 2.975, 0.155);
    for (const j of [-1, 1]) {
      box(h, wood, j * 2.31, 1.48, 0, 0.134, 2.94, 0.174);
      box(h, paper, j * 1.73, 1.46, 1.778, 0.876, 1.36, 0.069);
      for (let k = 0; k < 4; k++)
        box(h, wood, j * 1.73, 0.82 + k * 0.44, 1.85, 0.91, 0.069, 0.07);
      ball(h, 0xc03b18, j * 2.4, 2.25, 2.12, 0.338, 0.478, 0.338, true);
    }
    box(h, wood, 0, 1.14, 1.8, 1.98, 2.28, 0.137);
    for (let j = -3; j <= 3; j++)
      box(h, 0x5f3740, j * 0.261, 1.145, 1.877, 0.065, 2.29, 0.07);
    box(h, red, 0, 2.72, 0, 5.43, 0.274, 4.156);
    for (const dir of [-1, 1]) {
      for (let j = -6; j <= 6; j++) {
        box(h, wood, dir * 2.36, 1.51, j * 0.25, 0.116, 2.51, 0.059);
      }
      box(h, 0xd3803a, dir * 2.32, 1.41, 0, 0.05, 1.49, 3.12);
      for (let j = 0; j < 6; j++)
        box(h, wood, dir * 2.39, 0.66 + j * 0.3, 0, 0.11, 0.064, 3.21);
    }
    // Flared tiled eaves. Each ridge follows a curved section of the roof.
    for (let j = -10; j <= 10; j++) {
      const lift = 0.52 * (j / 10) ** 6;
      for (const dir of [-1, 1]) {
        const panel = group(h, j * 0.312, 3.46 + lift, dir * 1.19);
        panel.rotation.x = dir * (0.47 - lift * 0.26);
        box(panel, roof, 0, 0, 0, 0.325, 0.134, 2.74);
        tube(panel, 0x304550, 0, 0.064, 0, 0.061, 2.79, 0.076, 6).rotation.x =
          pi / 2;
        if (j % 3 === 0)
          tube(
            panel,
            gold,
            0,
            0,
            dir * 1.383,
            0.085,
            0.103,
            0.085,
            8,
          ).rotation.x = pi / 2;
      }
    }
    box(h, roof, 0, 4.08, 0, 6.43, 0.218, 0.32);
  }
  tube(g, gold, x, 2.69 * floors + 1.82, z, 0.02, 1.74, 0.153);
}
function gate(g, z) {
  for (const s of [-1, 1]) {
    tube(g, red, s * 2.89, 2.731, z, 0.182, 5.46, 0.25);
    tube(g, dark, s * 2.89, 0.41, z, 0.262, 0.82, 0.303);
    box(g, roof, s * 3.91, 5.71, z, 1.31, 0.249, 0.839).rotation.z = s * 0.23;
  }
  box(g, red, 0, 4.24, z, 7.62, 0.27, 0.29);
  box(g, red, 0, 5.264, z, 8.03, 0.399, 0.47);
  box(g, roof, 0, 5.573, z, 7.32, 0.276, 0.84);
  box(g, gold, 0, 4.87, z, 0.997, 1.37, 0.43);
  box(g, dark, 0, 4.87, z, 0.827, 1.19, 0.491);
  for (let i = -1; i <= 1; i++)
    ball(
      g,
      gold,
      i * 0.207,
      4.91 - Math.abs(i) * 0.201,
      z + 0.25,
      0.088,
      0.259,
      0.044,
    ).rotation.z = -i * 0.57;
}
export function village(scene) {
  const g = group(scene);
  const pavingMat = paving();
  for (let i = 0; i < 38; i++) {
    const x = ((i % 19) - 9) * 4.7,
      z = -43 - rand() * 15;
    const peak = new T.ConeGeometry(6 + rand() * 6, 15 + rand() * 21, 13, 15);
    const pos = peak.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const y = pos.getY(j);
      pos.setX(j, pos.getX(j) + Math.sin(y * 0.44 + i) * 1.26 + rand() * 0.69);
      pos.setZ(j, pos.getZ(j) + Math.cos(y * 0.64) * 0.76);
    }
    peak.computeVertexNormals();
    mesh(g, peak, 0x233644, x, 1, z);
  }
  const water = new T.MeshStandardMaterial({
    color: 0x1e4c54,
    bumpMap: bark,
    bumpScale: 0.097,
    roughness: 0.21,
  });
  box(g, water, 0, -0.53, -7, 90, 0.18, 90);
  for (const z of [6, -22]) {
    box(g, 0x413634, 0, -1.04, z, 20, 1.88, 22);
    box(g, grass, 0, -0.13, z, 20.1, 0.26, 22);
    box(g, pavingMat, 0, -0.032, z, 5.15, 0.09, 22);
    for (let j = 0; j < 245; j++) {
      const x = (rand() - 0.5) * 10;
      const m = mesh(
        g,
        new T.OctahedronGeometry(1),
        [0xac411c, 0xdb712e, 0xa32713][j % 3],
        x,
        0.036,
        z + rand() * 22,
      );
      m.scale.set(0.034, 0.009, 0.083);
      m.rotation.y = rand() * pi;
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 33; i++) {
        box(
          g,
          0x565455,
          side * 2.61,
          0.015,
          z - 10.66 + i * 0.666,
          0.26,
          0.13,
          0.64,
        );
        ball(
          g,
          0x404a40,
          side * (4.9 + rand() * 0.51),
          0,
          z - 10.66 + i * 0.666,
          0.56,
          0.21 + rand() * 0.76,
          0.53,
          true,
        );
      }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) lantern(g, s * 3.34, z - 9 + j * 4.5);
      for (let i = 0; i < 3; i++)
        maple(g, s * (5.7 + rand()), z - 10 + i * 8, 0.86 + rand() * 0.27);
      for (let i = 0; i < 4; i++) {
        const x = s * (12.54 + i * 4.81),
          y = i * 0.74;
        box(g, 0x30432d, x, y - 0.68, z, 4.83, 1.26, 22);
        box(g, 0x21474d, x, y - 0.07, z, 4.31, 0.088, 21.5);
        for (let j = 0; j < 96; j++)
          tube(
            g,
            j % 2 ? 0xb6893a : 0x756b28,
            x + (j % 4) - 1.54,
            y + 0.307,
            z - 10 + Math.floor(j / 4) * 0.866,
            0.02,
            0.81,
            0.21,
            4,
          );
      }
    }
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      house(g, s * 7.66, [11, 2, -15, -25][i], 1 + (i % 2));
  house(g, 0, -32, 4);
  for (let i = 0; i < 18; i++)
    box(
      g,
      i % 2 ? 0x623124 : 0x773c28,
      0,
      -0.061,
      -5.17 - i / 3,
      4.6,
      0.21,
      0.324,
    );
  for (let s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      box(g, red, s * 2.25, 0.48, -5 - i * 1.5, 0.154, 1.06, 0.154);
    box(g, red, s * 2.25, 0.838, -8, 0.197, 0.152, 6.15);
  }
  const arch = group(scene);
  gate(arch, -4.8);
  batch(arch);
  gate(g, -28);
  tube(g, 0x5d5149, 0, 0.009, -22, 5.49, 0.057, 5.49, 48);
  for (let i = 0; i < 25; i++)
    box(
      g,
      0x7b979f,
      rand() * 32 - 16,
      -0.425,
      -5 - rand() * 6,
      0.34 + rand() * 1.6,
      0.024,
      0.083,
    );
  for (let i = 0; i < 190; i++) {
    const x = (rand() < 0.5 ? 1 : -1) * (2.76 + rand() * 3.01),
      z = rand() * 16 - 4.6;
    for (let j = 0; j < 3; j++)
      tube(
        g,
        j === 1 ? 0x435138 : 0x73723e,
        x + j * 0.052,
        0.105,
        z,
        0.007,
        0.28,
        0.053,
        3,
      ).rotation.z = (1 - j) * 0.43;
    if (i % 3 === 0)
      ball(g, i % 2 ? cream : 0xaf4c26, x, 0.31, z, 0.1, 0.09, 0.1, true);
  }
  for (let i = 0; i < 5; i++) {
    const ring = mesh(
      g,
      new T.RingGeometry(3.7 + i * 0.37, 3.725 + i * 0.37, 90),
      0xd89a53,
      0,
      0.041,
      -22,
    );
    ring.rotation.x = -pi / 2;
  }
  for (let j = 0; j < 36; j++) {
    const a = (2 * pi * j) / 36;
    box(
      g,
      gold,
      4.27 * Math.sin(a),
      0.044,
      -22 + 4.27 * Math.cos(a),
      0.09,
      0.012,
      0.39,
    ).rotation.y = a;
  }
  // Moonlit silvergrass at the outer edges of each safe path.
  const blade = new T.ConeGeometry(0.043, 1, 3);
  for (const z of [6, -22])
    for (const side of [-1, 1]) {
      for (let i = 0; i < 190; i++) {
        const x = side * (2.92 + rand() * 2.46),
          pz = z + rand() * 22 - 11;
        const height = 0.21 + rand() * 0.48;
        for (let j = -1; j <= 1; j++) {
          const m = mesh(
            g,
            blade,
            j ? 0x6d7139 : 0x979153,
            x,
            height * 0.39,
            pz + j * 0.04,
          );
          m.scale.y = height;
          m.rotation.z = j * 0.43 + rand() * 0.4;
        }
        if (i % 3 === 0) {
          const plume = mesh(g, blade, 0xead29f, x + 0.14, height, pz);
          plume.scale.set(0.67, 0.33, 0.67);
          plume.rotation.z = -0.27;
        }
      }
    }
  batch(g);
  for (const o of g.children) {
    o.castShadow =
      o.material !== pool && o.material !== paper && o.material !== water;
    o.receiveShadow = true;
  }
  // A single point cloud adds drifting fireflies along the banks.
  const motes = new T.BufferGeometry(),
    positions = [];
  for (let i = 0; i < 380; i++) {
    positions.push((rand() - 0.5) * 13, rand() ** 2 * 4, rand() * 43 - 31);
  }
  motes.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xffcb78,
      size: 0.156,
      map: halos,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  const petals = new T.InstancedMesh(
    new T.CircleGeometry(0.044, 6),
    new T.MeshBasicMaterial({ color: 0xff963c, side: T.DoubleSide }),
    230,
  );
  scene.add(petals);
  const p = new T.Object3D();
  const petalsAt = (t) => {
    const warmth=1+pick(.025,.06,.1)*(Math.sin(t*4.7)+.37*Math.sin(t*10.1))
    pool.opacity=.67*warmth
    flame.opacity=.91*warmth
    paper.color.setRGB(2.7*warmth,1.05*warmth,.21)

    dust.position.set(
      0.43 * Math.cos(t * 0.32),
      0.15 + 0.15 * Math.sin(t * 0.77),
      Math.sin(t * 0.38),
    );
    for (let i = 0; i < 230; i++) {
      p.position.set(
        ((i * 7.7 + t * 0.8) % 24) - 12,
        8 - ((i * 1.32 + t * 0.65) % 8),
        ((i * 7.319) % 44) - 31 + Math.sin(i + t),
      );
      p.rotation.set(t + i, i + t * 0.8, i);
      p.scale.set(1.65, 1, 1);
      p.updateMatrix();
      petals.setMatrixAt(i, p.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
  };
  return { petals: petalsAt, arch };
}
