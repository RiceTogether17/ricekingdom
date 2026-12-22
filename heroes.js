import { coat, soy } from "./pearls.js";
import { pick, quality } from "./quality.js";
import { relief } from "./atmosphere.js";
import * as T from "three";
import {
  mesh,
  group,
  box,
  ball,
  tube,
  batch,
  texture,
  rand,
  pi,
} from "./models.js";
import {
  sculpt,
  line,
  rim,
  finish,
  bronze,
  ink,
  white,
  shine,
  pupil,
  glassEye,
} from "./sculpture.js";
function riceBody(g, body, giri) {
  const skin = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.47,
  });
  finish(skin, 0.33);
  // Warm transmission along the rice silhouette, muted on soy patches.
  const rimLight = skin.onBeforeCompile;
  skin.onBeforeCompile = (shader) => {
    rimLight(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float wrapLight=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float baseShade=smoothstep(-.7,.4,normal.y);
      outgoingLight*=mix(vec3(.51,.49,.65),vec3(1.03,1.,1.),baseShade);
      outgoingLight+=vec3(.39,.18,.044)*wrapLight*diffuseColor.rgb;
      outgoingLight+=pow(1.-facing,4.)*vec3(.25,.84,1.23)*max(.0,normal.x+normal.y);
      #include <opaque_fragment>
    `,
    );
  };
  skin.customProgramCacheKey = () => "rice-wrap";
  const sides = pick(52, 68, 84),
    rows = pick(36, 48, 60);
  const core = sculpt(
    g,
    skin,
    [
      [0.119, 0, 0],
      [0.121, 0.46, 0.34],
      [0.168, 0.708, 0.537],
      [0.3, 0.79, 0.602],
      [0.55, 0.818, 0.633],
      [0.8, 0.768, 0.608],
      [1.06, 0.695, 0.56],
      [1.3, 0.608, 0.495],
      [1.48, 0.507, 0.408],
      [1.62, 0.365, 0.298],
      [1.677, 0.185, 0.16],
      [1.722, 0, 0],
    ],
    sides,
    rows,
    ([x, y, z], a, t) => {
      const r =
        1 +
        0.009 * Math.sin(21 * a + 35 * t) * Math.cos(88 * t - 7 * a) +
        0.005 * Math.sin(43 * a + 14 * t);
      return [x * r, y, z * r];
    },
  );
  const pos = core.geometry.attributes.position;
  const colour = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
  const whiteRice = new T.Color(0xe6cebb),
    sauce = new T.Color(0x672b0c);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const tint = whiteRice.clone().lerp(sauce, giri ? 0 : soy(x, y, z));
    colour.setXYZ(i, tint.r, tint.g, tint.b);
  }
  core.geometry.setAttribute("color", colour);
  return coat(body, core, sides, rows, giri);
}
function rikuFace(g, body, eyes) {
  for (const s of [-1, 1]) {
    const eye = group(body, s * 0.222, 1.057, 0.561);
    eye.rotation.y = s * 0.24;
    eye.rotation.z = s * 0.095;
    for (const [r, c, z] of [
      [0.101, 0x63863b, 0],
      [0.094, pupil, 0.018],
    ]) {
      mesh(
        eye,
        new T.SphereGeometry(r, 28, 12, 0, pi * 2, pi / 2, pi / 2),
        c,
        0,
        0,
        z,
      ).scale.set(1, 0.85, 0.38);
    }
    for (let i = 1; i < 8; i++)
      ball(
        eye,
        0xc2c477,
        0.098 * Math.cos((i * pi) / 8),
        -0.085 * Math.sin((i * pi) / 8),
        0.016,
        0.004,
      );
    line(
      eye,
      pupil,
      [
        [-0.1, 0, 0.005],
        [0, 0, 0.05],
        [0.1, 0, 0.005],
      ],
      0.007,
    );
    batch(eye);
    eyes.push(eye);
  }
  line(
    g,
    ink,
    [
      [-0.085, 0.883, 0.623],
      [0, 0.884, 0.631],
      [0.085, 0.883, 0.623],
    ],
    0.014,
  );
}
function headband(g) {
  const band = texture(1024, 144, (c) => {
    c.fillStyle = "#19151a";
    c.fillRect(0, 0, 1024, 144);
    c.translate(512, 0);
    c.scale(0.54, 1);
    c.translate(-512, 0);
    c.fillStyle = "#eb3e2d";
    c.beginPath();
    c.arc(512, 72, 41, 0, 2 * pi);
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
  finish(band, 0.084);
  const weave = texture(512, 128, (c) => {
    c.fillStyle = "#555";
    c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 512; i += 3) {
      c.fillStyle = "#777";
      c.fillRect(i, 0, 1, 128);
      c.fillStyle = "#999";
      c.fillRect(0, i, 512, 1);
    }
  });
  weave.map.colorSpace = T.NoColorSpace;
  band.normalMap = relief(weave.map, 0.82);
  band.roughness = 1;
  band.roughnessMap = null;
  band.normalMap.repeat.set(4, 1);
  const wrap = sculpt(
    g,
    band,
    [
      [1.178, 0.69, 0.557],
      [1.19, 0.695, 0.569],
      [1.239, 0.68, 0.552],
      [1.323, 0.651, 0.532],
      [1.393, 0.622, 0.499],
      [1.454, 0.59, 0.474],
      [1.458, 0.57, 0.452],
    ],
    80,
    16,
    ([x, y, z], a, t) => {
      const fold =
        1 +
        0.019 * Math.sin(t * 13 + 3 * Math.sin(a * 2)) * Math.abs(Math.sin(a));
      return [x * fold, y + 0.013 * Math.sin(a * 3 + t * 0.45), z * fold];
    },
  );
  const attr = wrap.geometry.attributes;
  for (let i = 0; i < attr.uv.count; i++)
    attr.uv.setY(i, (attr.position.getY(i) - 1.178) / 0.28);
  for (const [y, w, d] of [
    [1.197, 0.69, 0.566],
    [1.439, 0.6, 0.483],
  ]) {
    const path = Array.from({ length: 65 }, (_, i) => {
      const a = (i * pi) / 32 - pi;
      return [Math.sin(a) * w, y + 0.013 * Math.sin(a * 3), Math.cos(a) * d];
    });
    line(g, 0x1c1619, path, 0.009);
  }
  ball(g, ink, -0.14, 1.29, -0.538, 0.123, 0.153, 0.107);
  for (const side of [-1, 1]) {
    const loop = ball(
      g,
      ink,
      -0.14 + side * 0.196,
      1.296,
      -0.534,
      0.176,
      0.11,
      0.075,
    );
    loop.rotation.z = side * 0.32;
  }
}
function banknote(g) {
  const note = texture(420, 360, (c) => {
    c.fillStyle = "#d9d7a3";
    c.fillRect(0, 0, 420, 360);
    for (let i = 0; i < 8200; i++) {
      c.fillStyle = i % 2 ? "#fff7c730" : "#47381312";
      c.fillRect(rand() * 420, rand() * 360, rand() * 3, 1);
    }
    c.lineWidth = 6;
    c.strokeStyle = "#344226";
    c.strokeRect(5, 5, 410, 350);
    c.fillStyle = "#78944f";
    c.beginPath();
    c.moveTo(7, 7);
    c.lineTo(97, 7);
    c.arcTo(97, 87, 7, 87, 60);
    c.lineTo(7, 7);
    c.moveTo(413, 7);
    c.lineTo(323, 7);
    c.arcTo(323, 87, 413, 87, 60);
    c.lineTo(413, 7);
    c.fill();
    c.stroke();
    c.fillStyle = "#efe9bd";
    c.font = "bold 57px serif";
    c.fillText("1", 34, 61);
    c.fillText("1", 354, 61);
    for (const [r, shade] of [
      [128, "#7a9951"],
      [80, "#dee4ad"],
    ]) {
      c.fillStyle = shade;
      c.beginPath();
      c.arc(210, 366, r, pi, 2 * pi);
      c.fill();
      c.stroke();
    }
    c.rotate(-pi / 2);
    c.fillStyle = "#334327";
    c.font = "bold 82px serif";
    c.textAlign = "center";
    c.fillText("ONE", -137, 236);
    c.font = "bold 22px monospace";
    c.fillText("JP1081932", -206, 52);
  });
  finish(note, 0.06);
  const paper = new T.PlaneGeometry(0.703, 0.636, 24, 24);
  const pos = paper.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i);
    pos.setZ(
      i,
      0.683 +
        0.006 * Math.sin(x * 17 + y * 4) -
        0.39 * x * x -
        0.375 * y * y -
        0.066 * Math.pow(Math.max(0, -y) / 0.32, 5),
    );
  }
  paper.computeVertexNormals();
  mesh(g, paper, note, 0, 0.475, 0);
}
function steamer(g) {
  const bamboo = texture(1024, 160, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 160);
    for (const [p, tone] of [
      [0, "#a75924"],
      [0.13, "#ffcc83"],
      [0.45, "#eab777"],
      [0.83, "#ecbb81"],
      [1, "#95421f"],
    ])
      gr.addColorStop(p, tone);
    c.fillStyle = gr;
    c.fillRect(0, 0, 1024, 160);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 2 ? "#75380c24" : "#ffe29442";
      c.fillRect(rand() * 1024, rand() * 160, rand() * 103, rand() * 2);
    }
  });
  finish(bamboo);
  sculpt(
    g,
    bamboo,
    [
      [1.388, 0, 0],
      [1.399, 0.818, 0.651],
      [1.434, 0.858, 0.686],
      [1.683, 0.861, 0.682],
      [1.74, 0.817, 0.665],
    ],
    64,
    20,
  );
  for (const y of [1.432, 1.699]) rim(g, 0xc58243, y, 0.85, 0.681, 0.023);
  // Interlace wide, gently crowned cane strips on a shallow dome.
  // The two directions have opposite phases at every crossing.
  const darkBamboo = 0x955323;
  tube(g, darkBamboo, 0, 1.711, 0, 0.805, 0.04, 0.805, 48).scale.z = 0.81;
  const step = 0.118;
  for (let i = -6; i <= 6; i++) {
    for (let axis = 0; axis < 2; axis++) {
      const strip = new T.PlaneGeometry(1, 1, 4, 54);
      const p = strip.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const u = p.getX(k) * 2,
          v = p.getY(k) * 2;
        const f = step * (i + u * 0.475),
          t = v * Math.sqrt(0.816 ** 2 - f * f);
        const weave = 0.019 * Math.cos((t * pi) / step + (axis + i) * pi);
        const y =
          1.735 +
          0.207 * (1 - (t * t + f * f) / 0.666) +
          weave +
          0.016 * (1 - u * u);
        p.setXYZ(k, axis ? f : t, y, (axis ? -t : f) * 0.808);
      }
      strip.computeVertexNormals();
      mesh(g, strip, axis ? 0xe1a563 : 0xfac58a, 0, 0, 0);
    }
  }
  rim(g, 0xedb673, 1.737, 0.816, 0.661, 0.019);
  ball(g, 0xda9f59, 0, 1.954, 0, 0.116, 0.057, 0.101);
  const dough = new T.MeshStandardMaterial({
    color: 0xffba58,
    roughness: 0.43,
  });
  for (const s of [-1, 1]) {
    const ear = group(g, s * 0.768, 1.26, 0.152);
    ear.rotation.z = s * 0.16;

    const pleat = new T.SphereGeometry(1, 40, 24);
    const p = pleat.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        y = p.getY(k),
        z = p.getZ(k);
      const fold = Math.cos(x * 18) * 0.014 * Math.max(0, y + 0.24);
      p.setXYZ(
        k,
        x * 0.198,
        y * 0.122 + 0.137 * x * x,
        z * (0.13 - 0.032 * y) + fold,
      );
    }
    pleat.computeVertexNormals();
    mesh(ear, pleat, dough, 0, 0, 0);
    for (let j = -2; j <= 2; j++) {
      const f = j * 0.29;
      line(
        ear,
        0xffd186,
        [
          [f * 0.14, 0.03 + 0.08 * f * f, 0.123 - 0.03 * f * f],
          [f * 0.19, 0.09 + 0.1 * f * f, 0.082],
          [f * 0.205, 0.116 + 0.07 * f * f, 0.018],
        ],
        0.011,
      );
    }
    const cord = 0x8e2518;
    line(
      g,
      cord,
      [
        [s * 0.746, 1.46, 0.31],
        [s * 0.78, 1.26, 0.298],
        [s * 0.786, 1.13, 0.17],
        [s * 0.776, 1.23, 0.011],
        [s * 0.76, 1.46, -0.015],
      ],
      0.016,
    );
    ball(g, cord, s * 0.783, 1.156, 0.255, 0.028);
  }
}
function giriFace(g) {
  const nori = texture(128, 48, (c) => {
    c.fillStyle = "#26241a";
    c.fillRect(0, 0, 128, 48);
    for (let i = 0; i < 800; i++) {
      c.fillStyle = i % 2 ? "#91883a40" : "#12100788";
      c.fillRect(rand() * 128, rand() * 48, rand() * 6, 1.4);
    }
  });
  nori.roughness = 0.68;
  nori.normalMap = relief(nori.map, 0.65);
  for (const s of [-1, 1]) {
    const brow = box(
      g,
      nori,
      0.247 * s,
      1.141,
      0.55,
      0.299,
      0.126,
      0.074,
      0.022,
    );
    brow.rotation.set(-0.112, 0.25 * s, 0.062 * s);
  }
  mesh(
    g,
    new T.SphereGeometry(0.097, 20, 12, 0, 2 * pi, pi / 2, pi / 2),
    ink,
    0,
    0.936,
    0.629,
  ).scale.set(1, 0.96, 0.372);
  ball(g, 0xff7563, 0, 0.872, 0.655, 0.059, 0.028, 0.019);
  box(g, 0xd7790e, 0, 0.464, 0.56, 0.743, 0.647, 0.128, 0.062);
  const egg = finish(
    new T.MeshStandardMaterial({ color: 0xffbd1b, roughness: 0.42 }),
  );
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const tile = box(
        g,
        egg,
        0.248 * i,
        0.464 + 0.215 * j,
        0.66 - 0.023 * i * i - 0.012 * j * j,
        0.248,
        0.215,
        0.121,
        0.045,
      );
      // Round the outside corners of the omelette as a single block.
      const pos = tile.geometry.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const dx = pos.getX(k),
          dy = pos.getY(k);
        if (i * dx > 0 && j * dy > 0) {
          const inset =
            0.028 *
            Math.pow(Math.min(1, (((i * dx) / 0.12) * j * dy) / 0.105), 2);
          pos.setXY(k, dx - i * inset, dy - j * inset);
        }
      }
      tile.geometry.computeVertexNormals();
      tile.rotation.y = 0.12 * i;
      tile.rotation.x = -0.07 * j;
    }
  steamer(g);
}
function sword(g, drawn) {
  const h = group(g);
  tube(h, bronze, 0, 0, 0, 0.147, 0.047, 0.147, 32);
  rim(h, ink, 0.014, 0.127, 0.127, 0.009);
  tube(h, ink, 0, 0.272, 0, 0.064, 0.536);
  for (let i = 0; i < 5; i++)
    for (let side of [-1, 1]) {
      const band = group(h, 0, 0.078 + i * 0.093, 0);
      band.rotation.z = side * 0.47;
      rim(band, 0x382631, 0, 0.072, 0.068, 0.012);
    }
  for (const y of [0.049, 0.535]) tube(h, bronze, 0, y, 0, 0.078, 0.072);
  if (drawn) {
    const steel = finish(
      new T.MeshStandardMaterial({
        color: 0xb1d6ea,
        metalness: 0.32,
        roughness: 0.25,
      }),
      0.55,
    );
    sculpt(
      h,
      steel,
      [
        [-1.416, 0.001, 0.001, 0, 0.166],
        [-1.283, 0.062, 0.015, 0, 0.109],
        [-0.824, 0.067, 0.021, 0, 0.041],
        [-0.441, 0.069, 0.024, 0, 0.009],
        [0, 0.072, 0.022, 0, 0],
      ],
      12,
      24,
    );
    line(
      h,
      shine,
      [
        [0.166, -1.416, 0],
        [0.051, -1.256, 0],
        [-0.036, -0.674, 0],
        [-0.065, -0.015, 0],
      ],
      0.009,
    );
  }
  return h;
}
function buildKatana(body, blade) {
  const scabbard = group(body, 0, 0.942, -0.606);
  scabbard.rotation.z = 0.721;
  tube(scabbard, ink, 0, -0.08, 0, 0.083, 1.91, 0.067, 24);
  for (const z of [-0.052, 0.052])
    line(
      scabbard,
      bronze,
      [
        [0.05, -0.915, z],
        [0.059, 0.61, z],
      ],
      0.005,
    );
  tube(scabbard, bronze, 0, -0.995, 0, 0.085, 0.116, 0.079, 24);
  for (const y of [0.02, 0.098, 0.65, 0.83])
    tube(scabbard, bronze, 0, y, 0, 0.089, 0.032, 0.089, 24);
  const grip = sword(scabbard, false);
  grip.position.y = 0.795;
  batch(grip);
  body.attach(grip);
  batch(scabbard);
  const weapon = sword(blade, true);
  weapon.position.z = 0.879;
  weapon.rotation.x = -pi / 2;
  batch(weapon);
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
  return grip;
}
export function hero(scene, giri = false) {
  const root = group(scene),
    body = group(root),
    solid = group(body),
    feet = [],
    hands = [],
    eyes = [],
    tails = [];
  const detail = riceBody(solid, body, giri);
  const blade = group(root, 0, 0.705, 0);
  blade.visible = false;
  let grip;
  if (giri) giriFace(solid);
  else {
    rikuFace(solid, body, eyes);
    headband(solid);
    banknote(solid);
    grip = buildKatana(body, blade);
    for (let i = 0; i < 2; i++) {
      const tie = group(body, -0.14, 1.29, -0.6);
      const strip = sculpt(
        tie,
        ink,
        [
          [0, 0.065, 0.044],
          [0.12, 0.084, 0.034],
          [0.311, 0.07, 0.031],
          [0.45, 0.074, 0.018],
          [0.48, 0.018, 0.014],
        ],
        12,
        16,
        ([x, y, z]) => [x + 0.041 * Math.sin(y * 12), y, z],
      );
      strip.rotation.z = i ? 2.38 : -2.46;
      tails.push(tie);
    }
  }
  batch(solid);
  for (const s of [-1, 1]) {
    if (giri) {
      const eye = glassEye(body, s * 0.24, 1.034, 0.563, 0.089, 0x56382a);
      batch(eye);
      eyes.push(eye);
    }
    const arm = group(body, s * 0.698, 0.788, 0.161);
    const hand = group(arm);
    ball(hand, white, s * 0.055, -0.108, 0.038, 0.12, 0.226, 0.149);
    ball(hand, white, s * 0.011, -0.21, 0.149, 0.069, 0.1, 0.081);
    for (let i = 0; i < 3; i++)
      ball(
        hand,
        white,
        s * (0.028 + i * 0.041),
        -0.26 + 0.014 * i,
        0.089 - 0.065 * i,
        0.069,
        0.088,
        0.068,
      );
    if (!giri) {
      for (let j = 0; j < 6; j++) {
        const a = j * 2.4;
        const spot = ball(
          hand,
          0x773919,
          s * (0.063 + 0.045 * Math.sin(a)),
          -0.09 + 0.057 * Math.cos(a),
          0.15,
          0.036,
          0.064,
          0.039,
        );
        spot.rotation.z = a;
      }
    }
    batch(hand);
    hands.push(arm);
    const foot = group(root, s * 0.425, 0.125, 0.095);
    ball(foot, white, 0, 0, 0, 0.166, 0.111, 0.188);
    for (let j = -1; j <= 1; j++)
      ball(foot, white, j * 0.069, -0.017, 0.128, 0.058, 0.074, 0.082);
    batch(foot);
    feet.push(foot);
  }
  return { root, body, feet, hands, blade, eyes, tails, grip, detail };
}
export function poseHero(actor, q, t, dt) {
  actor.detail(quality.tier);
  const moving = q && q.walk !== actor.lastWalk;
  actor.lastWalk = q?.walk;
  actor.run = T.MathUtils.damp(actor.run ?? 0, moving ? 1 : 0, 18, dt);
  const stride = Math.sin(q?.walk ?? 0) * actor.run;
  const airborne = Math.min(1, (q?.y ?? 0) * 3);
  const strike = q?.swing ? Math.sin((pi * q.swing) / 0.39) : 0;
  actor.body.position.y = 0.016 * Math.sin(t * 3) + 0.062 * Math.abs(stride);
  actor.body.rotation.z = 0.073 * stride - 0.134 * strike;
  actor.body.rotation.y = -0.35 * strike;
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      step = s * stride;
    const foot = actor.feet[i];
    foot.position.z = 0.095 + step * 0.193 + s * 0.136 * airborne;
    foot.position.y = 0.125 + Math.max(0, -step) * 0.125 + 0.042 * airborne;
    foot.rotation.x = -step * 0.52 + s * airborne * 0.45;
    const arm = actor.hands[i];
    arm.rotation.z =
      s *
      (0.094 +
        0.8 * airborne +
        (q === null && i === 0 ? 0.09 + 0.07 * Math.sin(t * 3) : 0));
    arm.rotation.x = step * 0.82 - 1.25 * strike;
  }
  actor.eyes.forEach(
    (e) =>
      (e.scale.y =
        (actor.grip ? 1 : 0.089) *
        (1 -
          0.94 *
            Math.pow(
              Math.max(0, Math.cos(t * 1.91 + (actor.grip ? 2 : 1))),
              pick(76, 100, 120),
            ))),
  );
  if (actor.air && !airborne) actor.landing = 1;
  actor.air = airborne;
  const land = actor.landing ?? 0;
  const press =
    pick(0.08, 0.12, 0.15) * land * Math.cos((1 - land) * 5) - 0.048 * airborne;
  actor.body.scale.set(1 + press * 0.5, 1 - press, 1 + press * 0.5);
  actor.landing = Math.max(0, land - dt * 4);
  actor.tails.forEach((tie, i) => {
    tie.rotation.y =
      (i ? -1 : 1) * (0.22 + 0.46 * actor.run) + 0.11 * Math.sin(t * 5 + i);
    tie.rotation.z =
      pick(0.11, 0.15, 0.19) * Math.sin(t * (6 + actor.run * 6) + i) +
      0.22 * airborne -
      0.28 * land;
  });
}
