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
} from "./models.js";
const red = 0xd53922,
  wood = 0x904837,
  roof = 0x284659,
  grass = 0x90c947;
function sakura(g, x, z, s) {
  const t = group(g, x, 0, z);
  t.scale.setScalar(s);
  tube(t, wood, 0, 1.41, 0, 0.177, 2.95, 0.35, 7).rotation.z = 0.14;
  for (let i = -1; i <= 1; i++)
    tube(t, wood, i * 0.65, 2.31, 0, 0.094, 1.91, 0.19, 7).rotation.z =
      i * -0.767;
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i) * 0.61;
    ball(
      t,
      [0xff879d, 0xffabc0, 0xffc6cb][i % 3],
      r * Math.cos(a),
      4.54 - r * 0.52 + rand() * 0.49,
      r * Math.sin(a),
      1.37,
      1.02,
      1.27,
      true,
    );
  }
}
function lantern(g, x, z) {
  tube(g, wood, x, 0.782, z, 0.064, 1.6);
  tube(g, dark, x, 1.312, z, 0.33, 0.114);
  tube(g, 0xffc552, x, 1.645, z, 0.31, 0.586, 0.31, 8);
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
    box(h, cream, 0, 1.48, 0, 4.62, 2.96, 3.5);
    for (let j = -2; j <= 2; j++)
      box(h, wood, j * 1.15, 1.47, 1.762, 0.13, 2.975, 0.155);
    for (const j of [-1, 1]) {
      box(h, wood, j * 2.31, 1.48, 0, 0.134, 2.94, 0.174);
      box(h, gold, j * 1.73, 1.46, 1.778, 0.876, 1.36, 0.069);
      for (let k = 0; k < 4; k++)
        box(h, wood, j * 1.73, 0.82 + k * 0.44, 1.85, 0.91, 0.069, 0.07);
      ball(h, red, j * 2.4, 2.25, 2.12, 0.338, 0.478, 0.338, true);
    }
    box(h, wood, 0, 1.14, 1.8, 1.98, 2.28, 0.137);
    for (let j = -3; j <= 3; j++)
      box(h, 0x5f3740, j * 0.261, 1.145, 1.877, 0.065, 2.29, 0.07);
    box(h, red, 0, 2.72, 0, 5.43, 0.274, 4.156);
    for (let j = 0; j < 6; j++)
      box(
        h,
        j % 2 ? roof : 0x396079,
        0,
        2.971 + j * 0.212,
        0,
        6.2 - j * 0.685,
        0.242,
        4.78 - j * 0.776,
      );
    for (const j of [-1, 1])
      box(h, roof, j * 2.81, 3.104, 0, 1.19, 0.18, 4.871).rotation.z =
        j * 0.235;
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
  scene.background = new T.Color(0x91dafa);
  scene.fog = new T.FogExp2(0xfff1ca, 0.023);
  const sky = mesh(
    scene,
    new T.SphereGeometry(110, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying float h;void main(){h=position.y/110.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying float h; void main(){gl_FragColor=vec4(mix(vec3(1.,.9,.7),vec3(.18,.69,.97),smoothstep(-.12,.42,h)),1.);}",
    }),
    0,
    0,
    0,
  );
  sky.renderOrder = -1;
  for (let i = 0; i < 35; i++) {
    let a = i * 2.4,
      r = 46 + rand() * 18;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r - 10,
      h = 10 + rand() * 19;
    tube(g, 0x477c86, x, h / 2 - 3, z, 1, h, 13, 7);
    tube(g, cream, x, h * 0.87 - 3, z, 1, h * 0.264, 4.25, 7);
  }
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 4; j++)
      ball(
        g,
        0xfffbe0,
        (i - 6) * 9 + j * 2,
        10 + (i % 4) * 2,
        -41,
        4,
        rand() * 2 + 1,
        3,
        true,
      );
  box(g, 0x3dbac2, 0, -0.53, -7, 90, 0.18, 90);
  for (const z of [6, -22]) {
    box(g, 0xbb7b43, 0, -1.04, z, 20, 1.88, 22);
    box(g, grass, 0, -0.13, z, 20.1, 0.26, 22);
    box(g, 0xf2c77b, 0, -0.032, z, 5.15, 0.09, 22);
    for (let i = 0; i < 150; i++) {
      const x = rand() * 11 - 5.5;
      ball(
        g,
        Math.abs(x) < 2.52 ? 0xe4ae66 : 0x71ac39,
        x,
        0.013,
        z + rand() * 21.7,
        0.12 + rand() * 0.24,
        0.014,
        0.114,
        true,
      );
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) lantern(g, s * 3.34, z - 9 + j * 4.5);
      for (let i = 0; i < 3; i++)
        sakura(g, s * (7.4 + rand() * 2), z - 10 + i * 8, 0.79 + rand() * 0.51);
      for (let i = 0; i < 4; i++) {
        const x = s * (12.54 + i * 4.81),
          y = i * 0.74;
        box(g, 0x68a840, x, y - 0.68, z, 4.83, 1.26, 22);
        box(g, 0x65c8bd, x, y - 0.07, z, 4.31, 0.088, 21.5);
        for (let j = 0; j < 96; j++)
          tube(
            g,
            j % 2 ? 0xe6ca34 : 0x98bf31,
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
      i % 2 ? 0xa85231 : 0xc06a43,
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
  tube(g, 0xe3ba7b, 0, 0.009, -22, 5.49, 0.057, 5.49, 48);
  for (let i = 0; i < 25; i++)
    box(
      g,
      0x72dbe2,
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
        j === 1 ? 0x559546 : 0xb6dc48,
        x + j * 0.052,
        0.105,
        z,
        0.007,
        0.28,
        0.053,
        3,
      ).rotation.z = (1 - j) * 0.43;
    if (i % 3 === 0)
      ball(g, i % 2 ? cream : 0xff7694, x, 0.31, z, 0.1, 0.09, 0.1, true);
  }
  batch(g);
  const petals = new T.InstancedMesh(
    new T.CircleGeometry(0.063, 6),
    new T.MeshBasicMaterial({ color: 0xffb3c2, side: T.DoubleSide }),
    230,
  );
  scene.add(petals);
  const p = new T.Object3D();
  const petalsAt = (t) => {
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
