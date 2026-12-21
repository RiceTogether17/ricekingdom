import {pick} from "./quality.js";
import {relief} from "./atmosphere.js"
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
  grainMap,
} from "./sculpture.js";
const grains = grainMap(false);
function riceBody(g, giri) {
  const skin = texture(1024, 512, (c) => {
    const gradient = c.createLinearGradient(0, 0, 0, 512);
    for (const [p, s] of [
      [0, "#fff5da"],
      [0.17, "#fff8ee"],
      [0.27, "#d5bda1"],
      [0.36, "#fff9ef"],
      [0.59, "#fffcec"],
      [0.84, "#ebd8c4"],
      [1, "#99715c"],
    ])
      gradient.addColorStop(p, s);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 1024, 512);
    function fleck(x, y, r, color) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, r * 0.76, r * 1.18, rand() * pi, 0, 2 * pi);
      c.fill();
    }
    for (let i = 0; i < 2500; i++)
      fleck(
        rand() * 1024,
        rand() * 512,
        1 + rand() * 5,
        i % 2 ? "#fffdfa77" : "#c38f4812",
      );
    if (!giri)
      for (const [x, y] of [
        [44, 336],
        [169, 159],
        [289, 241],
        [329, 325],
        [386, 291],
        [374, 386],
        [647, 251],
        [724, 322],
        [842, 189],
        [974, 271],
        [570, 88],
        [108, 404],
      ]) {
        for (let i = 0; i < 30; i++)
          fleck(
            x + rand() * 51 - 27,
            y + rand() * 43 - 20,
            4 + rand() * 12,
            i % 2 ? "#884023" : "#954821",
          );
      }
    for (let i = 0; i < (giri ? 280 : 135); i++) {
      const x = rand() * 1024,
        y = rand() * 512;
      if (Math.abs(x - 512) > 95 || y < 168)
        fleck(x, y, giri ? 3 + rand() * 3 : 2, giri ? "#be864d" : "#ad6945");
    }
    // Occlusion around the note and tamago.
    const shadow = c.createRadialGradient(
      512,
      332,
      34,
      512,
      332,
      giri ? 110 : 91,
    );
    shadow.addColorStop(0, "#714827b0");
    shadow.addColorStop(1, "#71482700");
    c.fillStyle = shadow;
    c.fillRect(390, 239, 244, 220);
  });
  skin.normalMap=relief(grains,.53);skin.roughnessMap=grains;skin.emissive.set(0x291912);
  skin.bumpScale = 0.024;
  skin.roughness = 0.54;
  finish(skin, 0.33);
  // Warm transmission along the rice silhouette, muted on soy patches.
  const rimLight=skin.onBeforeCompile
  skin.onBeforeCompile=shader=>{
    rimLight(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float wrapLight=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float baseShade=smoothstep(-.7,.4,normal.y);
      outgoingLight*=mix(vec3(.51,.49,.65),vec3(1.03,1.,1.),baseShade);
      outgoingLight+=vec3(.39,.18,.044)*wrapLight*diffuseColor.rgb;
      outgoingLight+=pow(1.-facing,4.)*vec3(.25,.84,1.23)*max(.0,normal.x+normal.y);
      #include <opaque_fragment>
    `)
  }
  skin.customProgramCacheKey=()=>"rice-wrap"
  sculpt(
    g,
    skin,
    [
      [0.119, 0, 0],
      [0.121, 0.46, 0.34],
      [0.168, 0.708, 0.537],
      [0.3, 0.821, 0.602],
      [0.55, 0.849, 0.633],
      [0.8, 0.807, 0.608],
      [1.06, 0.753, 0.56],
      [1.3, 0.664, 0.502],
      [1.48, 0.546, 0.427],
      [1.62, 0.365, 0.298],
      [1.677, 0.185, 0.16],
      [1.692, 0, 0],
    ],
    pick(60,88,116),
    pick(42,64,80),
    ([x, y, z], a, t) => {
      const r =
        1 +
        0.009 * Math.sin(21 * a + 35 * t) * Math.cos(88 * t - 7 * a) +
        0.005 * Math.sin(43 * a + 14 * t);
      return [x * r, y, z * r];
    },
  );
}
function rikuFace(g,body,eyes) {
  for (const s of [-1, 1]) {
    const eye = group(body, s * 0.222, 1.043, 0.547);
    eye.rotation.y = s * 0.24;
    for (const [r, c, z] of [
      [0.104, 0x688144, 0],
      [0.089, pupil, 0.011],
    ]) {
      mesh(
        eye,
        new T.SphereGeometry(r, 28, 12, 0, pi * 2, pi / 2, pi / 2),
        c,
        0,
        0,
        z,
      ).scale.set(1, 0.77, 0.48);
    }
    for (let i = 1; i < 8; i++)
      ball(
        eye,
        0xc2c477,
        0.097 * Math.cos((i * pi) / 8),
        -0.075 * Math.sin((i * pi) / 8),
        0.023,
        0.005,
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
    batch(eye); eyes.push(eye);
  }
  line(
    g,
    ink,
    [
      [-0.085, 0.884, 0.599],
      [0, 0.884, 0.605],
      [0.085, 0.884, 0.599],
    ],
    0.014,
  );
}
function headband(g) {
  const band = texture(1024, 144, (c) => {
    c.fillStyle = "#28232b";
    c.fillRect(0, 0, 1024, 144);
    c.translate(512, 0);
    c.scale(0.47, 1);
    c.translate(-512, 0);
    c.fillStyle = "#eb3e2d";
    c.beginPath();
    c.arc(512, 72, 36, 0, 2 * pi);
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
  weave.map.colorSpace=T.NoColorSpace;band.normalMap=relief(weave.map,.4);band.roughnessMap=weave.map;
  band.bumpScale = 0.002;
  const wrap = sculpt(
    g,
    band,
    [
      [1.178, 0.736, 0.552],
      [1.19, 0.748, 0.569],
      [1.239, 0.73, 0.552],
      [1.323, 0.683, 0.532],
      [1.393, 0.654, 0.499],
      [1.454, 0.612, 0.474],
      [1.458, 0.593, 0.452],
    ],
    80,
    16,
    ([x, y, z], a, t) => [x, y + 0.013 * Math.sin(a * 3 + t * 0.45), z],
  );
  const attr = wrap.geometry.attributes;
  for (let i = 0; i < attr.uv.count; i++)
    attr.uv.setY(i, (attr.position.getY(i) - 1.178) / 0.28);
  for (const [y, w, d] of [
    [1.197, 0.745, 0.566],
    [1.439, 0.623, 0.483],
  ]) {
    const path = Array.from({ length: 65 }, (_, i) => {
      const a = (i * pi) / 32 - pi;
      return [Math.sin(a) * w, y + 0.013 * Math.sin(a * 3), Math.cos(a) * d];
    });
    line(g, ink, path, 0.012);
  }
  ball(g, ink, -0.621, 1.263, -0.204, 0.143, 0.133, 0.142);
}
function banknote(g) {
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
  finish(note, 0.06);
  const paper = new T.PlaneGeometry(0.54, 0.64, 18, 24);
  const pos = paper.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i);
    pos.setZ(
      i,
      0.651 -
        0.39 * x * x -
        0.375 * y * y -
        0.066 * Math.pow(Math.max(0, -y) / 0.32, 5),
    );
  }
  paper.computeVertexNormals();
  mesh(g, paper, note, 0, 0.503, 0);
}
function steamer(g) {
  const bamboo = texture(1024, 160, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 160);
    for (const [p, tone] of [
      [0, "#a75924"],
      [0.13, "#ffcc83"],
      [0.45, "#e9994f"],
      [0.83, "#ffc577"],
      [1, "#95421f"],
    ])
      gr.addColorStop(p, tone);
    c.fillStyle = gr;
    c.fillRect(0, 0, 1024, 160);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 2 ? "#75380c24" : "#ffe29442";
      c.fillRect(rand() * 1024, rand() * 160, rand() * 103, rand() * 2);
    }
    for (let x = 0; x < 1024; x += 128) {
      c.fillStyle = "#602516ad";
      c.fillRect(x, 11, 2, 139);
      for (const y of [25, 135]) {
        c.fillRect(x - 9, y, 19, 6);
        c.fillStyle = "#88441c";
      }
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
  for (const y of [1.432, 1.699]) rim(g, 0x994919, y, 0.85, 0.681, 0.023);
  for (let i = -8; i <= 8; i++) {
    const f = i * 0.09,
      r = Math.sqrt(0.69 - f * f);
    for (let axis = 0; axis < 2; axis++) {
      const linePoints = Array.from({ length: 27 }, (_, j) => {
        const t = (j / 13 - 1) * r;
        const y =
          1.74 +
          0.177 * (1 - (f * f + t * t) / 0.69) +
          0.012 * Math.cos((t * pi) / 0.09 + i * pi + axis * pi);
        return axis ? [f, y, t * 0.802] : [t, y, f * 0.802];
      });
      line(g, axis ? 0xef9f53 : 0xffbe6b, linePoints, 0.047, 6);
    }
  }
  for (const s of [-1, 1]) {
    const ear = group(g, s * 0.762, 1.304, 0.12);
    ear.rotation.z = s * 0.46;
    ball(ear, 0xf4aa52, 0, 0, 0, 0.232, 0.122, 0.15);
    for (let j = -2; j <= 2; j++) {
      const fold = ball(
        ear,
        0xffcf81,
        0.069 * j,
        0.025 + 0.009 * j * j,
        0.078,
        0.057,
        0.097,
        0.094,
      );
      fold.rotation.z = -0.26 * j;
    }
    line(
      g,
      0xb62e10,
      [
        [s * 0.757, 1.442, 0.321],
        [s * 0.695, 1.218, 0.294],
        [s * 0.558, 1.085, 0.366],
      ],
      0.023,
    );
  }
}
function giriFace(g) {
  for (const s of [-1, 1]) {
    const brow = box(
      g,
      0x302719,
      0.247 * s,
      1.195,
      0.53,
      0.375,
      0.135,
      0.074,
      0.022,
    );
    brow.rotation.set(-0.112, 0.25 * s, -0.036 * s);
  }
  mesh(
    g,
    new T.SphereGeometry(0.097, 20, 12, 0, 2 * pi, pi / 2, pi / 2),
    ink,
    0,
    0.916,
    0.607,
  ).scale.set(1, 0.96, 0.372);
  ball(g, 0xff7563, 0, 0.853, 0.63, 0.059, 0.028, 0.019);
  box(g, 0xd7790e, 0, 0.48, 0.583, 0.712, 0.626, 0.156, 0.07);
  const egg = finish(
    new T.MeshStandardMaterial({ color: 0xffbd1b, roughness: 0.42 }),
  );
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const tile = box(
        g,
        egg,
        0.231 * i,
        0.484 + 0.202 * j,
        0.643 - 0.023 * i * i - 0.012 * j * j,
        0.227,
        0.198,
        0.121,
        0.045,
      );
      tile.rotation.y = 0.13 * i;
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
      rim(band, 0x976338, 0, 0.072, 0.068, 0.012);
    }
  for (const y of [0.049, 0.535]) tube(h, bronze, 0, y, 0, 0.076, 0.044);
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
  const scabbard = group(body, 0, 0.877, -0.621);
  scabbard.rotation.z = 0.792;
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
  for (let i = 0; i < 6; i++)
    rim(
      scabbard,
      i % 2 ? ink : 0x7a2b25,
      0.315 + i * 0.047,
      0.079,
      0.079,
      0.018,
    );
  line(
    scabbard,
    0x8a2a1c,
    [
      [-0.062, 0.385, -0.024],
      [-0.203, 0.245, -0.077],
      [-0.206, 0.036, -0.12],
      [-0.336, -0.088, -0.11],
    ],
    0.016,
  );
  ball(scabbard, bronze, -0.336, -0.088, -0.11, 0.044);
  for (let i = -2; i <= 2; i++)
    line(
      scabbard,
      0xb3321d,
      [
        [-0.336, -0.093, -0.11],
        [-0.392 + i * 0.013, -0.159, -0.124],
        [-0.466 + i * 0.025, -0.224, -0.121],
      ],
      0.012,
    );

  for (const y of [-1.02, -0.915, 0.621, 0.683, 0.826])
    tube(scabbard, bronze, 0, y, 0, y < 0 ? 0.074 : 0.09, 0.033);
  const grip = sword(scabbard, false);
  grip.position.y = 0.881;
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
  riceBody(solid, giri);
  const blade = group(root, 0, 0.705, 0);
  blade.visible = false;
  let grip;
  if (giri) giriFace(solid);
  else {
    rikuFace(solid,body,eyes);
    headband(solid);
    banknote(solid);
    grip = buildKatana(body, blade);
    for (let i = 0; i < 2; i++) {
      const tie = group(body, -0.664, 1.249, -0.22);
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
      strip.rotation.z = 1.86 + i * 0.52;
      tails.push(tie);
    }
  }
  batch(solid);
  for (const s of [-1, 1]) {
    if (giri) {
      const eye = glassEye(body, s * 0.24, 1.017, 0.552, 0.089, 0x56382a);
      batch(eye);
      eyes.push(eye);
    }
    const arm = group(body, s * 0.762, 0.696, 0.142);
    const hand = group(arm);
    ball(hand, white, s * 0.056, -0.116, 0.057, 0.145, 0.212, 0.141);
    ball(hand, white, s * 0.012, -0.155, 0.143, 0.084, 0.092, 0.091);
    batch(hand);
    hands.push(arm);
    const foot = group(root, s * 0.387, 0.125, 0.061);
    ball(foot, white, 0, 0, 0, 0.166, 0.111, 0.188);
    for (let j = -1; j <= 1; j++)
      ball(foot, white, j * 0.069, -0.017, 0.128, 0.058, 0.074, 0.082);
    batch(foot);
    feet.push(foot);
  }
  return { root, body, feet, hands, blade, eyes, tails, grip };
}
export function poseHero(actor, q, t, dt) {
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
    foot.position.z = 0.061 + step * 0.193 + s * 0.136 * airborne;
    foot.position.y = 0.125 + Math.max(0, -step) * 0.125 + 0.042 * airborne;
    foot.rotation.x = -step * 0.52 + s * airborne * 0.45;
    const arm = actor.hands[i];
    arm.rotation.z =
      s *
      (0.25 +
        0.8 * airborne +
        (q === null && i === 0 ? 0.95 + 0.4 * Math.sin(t * 4) : 0));
    arm.rotation.x = step * 0.82 - 1.25 * strike;
  }
  actor.eyes.forEach(
    (e) =>
      (e.scale.y =
        (actor.grip ? 1 : 0.089) * (1 - 0.94 * Math.pow(Math.max(0, Math.cos(t * 1.91 + (actor.grip ? 2 : 1))), pick(76,100,120)))),
  );
  if(actor.air && !airborne) actor.landing=1;
  actor.air=airborne;
  const land=actor.landing??0;
  const press=pick(.08,.12,.15)*land*Math.cos((1-land)*5)-.048*airborne;
  actor.body.scale.set(1+press*.5,1-press,1+press*.5);
  actor.landing=Math.max(0,land-dt*4);
  actor.tails.forEach((tie, i) => {
    tie.rotation.y = -0.63 - 0.46 * actor.run + 0.11 * Math.sin(t * 5 + i);
    tie.rotation.z = pick(.11,.15,.19) * Math.sin(t * (6+actor.run*6) + i) + .22*airborne - .28*land;
  });
}
