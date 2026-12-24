import {pick} from "./quality.js";
import {relief} from "./atmosphere.js"
import {pearlEnvironment} from "./visualMaterials.js"
import * as T from "three";
import { ball, group, box, batch, texture, pi, rand, mesh, tube } from "./models.js";
import {
  sculpt,
  line,
  finish,
  glassEye,
  grainMap,
  ink,
  bronze,
  bone,
} from "./sculpture.js";
const scales = grainMap(true);
const red = finish(
  new T.MeshStandardMaterial({ color: 0x962117, roughness: 0.42 }),
);
const enamel = finish(
  new T.MeshStandardMaterial({
    color: 0x242334,
    roughness: 0.3,
    metalness: 0.26,
  }),
);
function hide(boss) {
  const m = texture(512, 256, (c) => {
    const tint = c.createLinearGradient(0, 0, 0, 256);
    const tones = boss
      ? ["#581629", "#a5261c", "#ed6024", "#94332a"]
      : ["#053846", "#00877f", "#35cbb4", "#117876"];
    tones.forEach((tone, i) => tint.addColorStop(i / 3, tone));
    c.fillStyle = tint;
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 46; i++) {
      const x = rand() * 512,
        y = rand() * 145;
      c.fillStyle = "#260b2923";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + rand() * 44, y + rand() * 73);
      c.lineTo(x + 32, y);
      c.fill();
    }
    for (let i = 0; i < 640; i++) {
      c.fillStyle = i % 2 ? "#ebbd6940" : "#100a2224";
      c.beginPath();
      c.arc(rand() * 512, rand() * 256, rand() * 3, 0, 2 * pi);
      c.fill();
    }
  });
  m.normalMap=relief(scales,.68);m.roughnessMap=scales;
  m.bumpScale = 0.021;
  m.roughness = boss?.65:.72;
  m.envMap=pearlEnvironment();m.envMapIntensity=boss?.26:.18;
  return finish(m, 0.29);
}
function fang(g, x, y, z, dir, size) {
  const tooth = sculpt(
    g,
    bone,
    [
      [0, 0.005, 0.005, -0.025],
      [0.07, 0.042, 0.04, -0.006],
      [0.152, 0.058, 0.058, 0],
      [0.188, 0.044, 0.045, 0],
    ],
    12,
    8,
  );
  tooth.position.set(x, y - dir * 0.166 * size, z);
  tooth.scale.set(size, size * dir, size);
}
function crown(g, s) {
  const horn = sculpt(
    g,
    bone,
    [
      [0, 0.143, 0.153, 0, 0],
      [0.135, 0.125, 0.126, -0.061, s * 0.073],
      [0.29, 0.101, 0.102, -0.128, s * 0.158],
      [0.44, 0.054, 0.068, -0.175, s * 0.189],
      [0.602, 0, 0, -0.131, s * 0.168],
    ],
    pick(20,28,36),
    pick(18,24,32),
  );
  horn.position.set(0.496 * s, 2.017, 0.094);
  const cuff = sculpt(
    g,
    bronze,
    [
      [0, 0.175, 0.165, 0, 0],
      [0.062, 0.177, 0.169, -0.03, s * 0.031],
      [0.128, 0.154, 0.153, -0.061, s * 0.068],
    ],
    22,
    10,
  );
  cuff.position.copy(horn.position);
  for (let j = 0; j < 3; j++) {
    const fin = sculpt(
      g,
      red,
      [
        [0, 0.116, 0.141, 0, 0],
        [0.144, 0.151, 0.174, -0.089, s * 0.07],
        [0.32, 0.094, 0.107, -0.169, s * 0.122],
        [0.51, 0, 0, -0.35, s * 0.147],
      ],
      18,
      12,
    );
    fin.position.set(s * 0.638, 1.35 + j * 0.165, 0.048);
    fin.rotation.z = -s * (1.82 - j * 0.39);
  }
}
function armour(g, s) {
  for (let i = 0; i < 3; i++) {
    const pad = group(g, s * (0.678 + i * 0.077), 1.128 - i * 0.13, -0.009);
    pad.rotation.z = -s * (0.17 + i * 0.14);
    const shape = [
      [0, 0.251, 0.354],
      [0.052, 0.293, 0.385],
      [0.141, 0.234, 0.32],
      [0.187, 0.098, 0.184],
      [0.19, 0, 0],
    ];
    sculpt(pad, i === 1 ? red : enamel, shape, 24, 14);
    sculpt(
      pad,
      bronze,
      [
        [-0.014, 0.244, 0.36],
        [0.018, 0.284, 0.385],
        [0.042, 0.292, 0.391],
      ],
      24,
      6,
    );
    for (let j = -1; j < 2; j++)
      ball(pad, bronze, j * 0.126, 0.082, 0.361 - 0.045 * j * j, 0.032);
  }
}
function face(head, boss, skin, eyes) {
  // One continuous cheek, muzzle and cranial vault, widening towards the nose.
  sculpt(
    head,
    skin,
    [
      [1.176, 0, 0, 0.59],
      [1.18, 0.49, 0.69, 0.536],
      [1.237, 0.641, 0.82, 0.462],
      [1.364, 0.719, 0.838, 0.443],
      [1.511, 0.754, 0.78, 0.378],
      [1.595, 0.781, 0.66, 0.257],
      [1.812, 0.736, 0.624, 0.161],
      [2.015, 0.616, 0.54, 0.074],
      [2.144, 0.366, 0.365, 0.047],
      [2.18, 0, 0, 0.054],
    ],
    pick(44,64,88),
    pick(36,52,72),
  );
  for (const s of [-1, 1]) {
    const side = group(head, s * 0.389, 1.74, 0.699);
    side.rotation.y = s * 0.31;
    ball(
      side,
      boss ? 0x551429 : 0x094047,
      0,
      0.014,
      -0.034,
      0.204,
      0.222,
      0.081,
    );
    const eye = glassEye(
      side,
      0,
      0,
      0,
      boss ? 0.166 : 0.19,
      boss ? 0xff7c19 : 0xe3bd49,
    );
    eyes.push(eye);
    line(
      side,
      skin,
      [
        [-s * 0.208, boss ? 0.089 : 0.179, 0.057],
        [s * 0.008, boss ? 0.162 : 0.237, 0.053],
        [s * 0.204, boss ? 0.174 : 0.146, -0.014],
      ],
      boss ? 0.066 : 0.041,
      12,
    );
    ball(head, ink, s * 0.242, 1.457, 1.203, 0.062, 0.038, 0.031).rotation.z =
      s * 0.33;
    line(
      head,
      skin,
      [
        [s * 0.19, 1.465, 1.202],
        [s * 0.243, 1.494, 1.195],
        [s * 0.294, 1.466, 1.164],
      ],
      0.017,
    );
    for (let j = 0; j < 4; j++) {
      ball(
        head,
        boss ? 0xff9a4c : 0xa2ecaf,
        s * (0.418 + j * 0.047),
        1.355 + 0.036 * (j % 2),
        1.132 - j * 0.061,
        0.027 - j * 0.003,
      );
    }
    if (boss) crown(head, s);
  }
  if (boss) {
    const crest = sculpt(
      head,
      bronze,
      [
        [1.74, 0, 0, 0.862],
        [1.944, 0.108, 0.049, 0.731],
        [2.12, 0.196, 0.093, 0.494],
        [2.235, 0.094, 0.134, 0.142],
        [2.304, 0, 0, -0.034],
      ],
      24,
      18,
    );
    crest.rotation.x = -0.012;
    ball(head, red, 0, 2.068, 0.65, 0.066, 0.08, 0.047);
  } else {
    for (let i = -1; i <= 1; i++) {
      const plume = sculpt(
        head,
        0xf9ac30,
        [
          [0, 0.083, 0.094, 0],
          [0.174, 0.104, 0.131, -0.095],
          [0.36, 0, 0, -0.28],
        ],
        16,
        10,
      );
      plume.position.set(0.264 * i, 2.1 - 0.067 * Math.abs(i), 0.09);
      plume.scale.y = 1 - 0.37 * Math.abs(i);
    }
  }
}
export function dino(scene, boss) {
  const root = group(scene),
    body = group(root),
    chest = group(body),
    head = group(body, 0, 1.22, 0),
    skull = group(head, 0, -1.22, 0);
  const jaw = group(head, 0, 0, 0.235),
    tail = group(body, 0, 0.58, -0.38),
    feet = [],
    eyes = [],
    arms = [];
  const skin = hide(boss);
  sculpt(chest, skin, [
    [0.179, 0, 0, 0],
    [0.266, 0.446, 0.479, 0],
    [0.617, 0.649, 0.683, -0.076],
    [0.87, 0.621, 0.624, -0.065],
    [1.127, 0.51, 0.495, 0.046],
    [1.451, 0.38, 0.353, 0.066],
    [1.495, 0, 0, 0.066],
  ]);
  sculpt(chest, bone, [
    [0.224, 0, 0, 0.25],
    [0.357, 0.348, 0.27, 0.33],
    [0.63, 0.469, 0.291, 0.412],
    [0.927, 0.417, 0.216, 0.426],
    [1.161, 0.239, 0.137, 0.381],
    [1.21, 0, 0, 0.366],
  ]);
  for (let i = 0; i < 3; i++) {
    const z = [0.631, 0.698, 0.679][i],
      y = 0.45 + i * 0.17;
    line(
      chest,
      0xb47743,
      [
        [-0.29, y + 0.043, z - 0.082],
        [-0.16, y + 0.01, z - 0.014],
        [0, y, z + 0.009],
        [0.16, y + 0.01, z - 0.014],
        [0.29, y + 0.043, z - 0.082],
      ],
      0.011,
    );
  }
  face(skull, boss, skin, eyes);
  // Pivot the lower jaw at the back of the mouth.
  ball(jaw, bone, 0, -0.14, 0.481, 0.592, 0.156, 0.549);
  ball(jaw, 0x401227, 0, -0.047, 0.51, 0.584, 0.072, 0.55);
  // Join the lower jaw to the cheek at the hinge, even at full roar.
  ball(skull, skin, 0, 1.159, 0.294, 0.514, 0.276, 0.327);
  ball(skull, 0x391325, 0, 1.118, 0.489, 0.428, 0.211, 0.264);
  ball(jaw, skin, 0, -0.102, 0.115, 0.473, 0.17, 0.274);
  ball(jaw, 0xc74b56, 0, -0.013, 0.61, 0.381, 0.052, 0.318);
  line(
    jaw,
    0x92354b,
    [
      [0, 0.039, 0.51],
      [0, 0.041, 0.636],
      [0, 0.03, 0.763],
    ],
    0.009,
  );
  ball(skull, 0x4e1826, 0, 1.19, 0.731, 0.586, 0.075, 0.552);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      fang(
        skull,
        s * (0.169 + i * 0.145),
        1.216,
        1.252 - i * 0.049,
        1,
        i === 1 ? 1.13 : 0.55,
      );
      fang(jaw, s * (0.108 + i * 0.149), -0.034, 1.013 - i * 0.046, -1, 0.48);
    }
    const arm = group(body, s * 0.563, 0.937, 0);
    const limb = group(arm);
    ball(limb, skin, s * 0.085, -0.211, 0.13, 0.157, 0.281, 0.196).rotation.x =
      -0.585;
    ball(limb, skin, s * 0.121, -0.358, 0.333, 0.156, 0.121, 0.16);
    for (let j = 0; j < 2; j++)
      fang(limb, s * (0.072 + j * 0.097), -0.353, 0.445, 1, 0.51);
    batch(limb);
    arms.push(arm);
    const foot = group(root, 0.427 * s, 0.177, 0);
    ball(foot, skin, 0, 0.237, -0.08, 0.266, 0.364, 0.35);
    ball(foot, skin, 0, 0, 0.099, 0.269, 0.182, 0.382);
    for (let j = -1; j <= 1; j++) {
      const toe = group(foot, j * 0.136, -0.037, 0.312 - 0.05 * Math.abs(j));
      toe.rotation.y = j * 0.19;
      ball(toe, skin, 0, 0, 0, 0.112, 0.126, 0.178);
      sculpt(
        toe,
        bone,
        [
          [0, 0.077, 0.078],
          [0.111, 0.061, 0.048],
          [0.202, 0, 0],
        ],
        12,
        9,
      ).rotation.x = 1.87;
      toe.children[1].position.z = 0.136;
    }
    batch(foot);
    feet.push(foot);
    if (boss) armour(chest, s);
  }
  const tip = sculpt(
    tail,
    skin,
    [
      [0, 0.35, 0.32, 0],
      [0.431, 0.287, 0.229, -0.102],
      [0.811, 0.172, 0.153, -0.051],
      [1.221, 0.107, 0.089, 0.103],
      [1.56, 0, 0, 0.39],
    ],
    28,
    24,
  );
  tip.rotation.x = -pi / 2;
  for (let j = 0; j < 5; j++) {
    const spine = sculpt(
      tail,
      boss ? red : bronze,
      [
        [0, 0.108, 0.174, 0],
        [0.156, 0.071, 0.126, -0.05],
        [0.327, 0, 0, -0.19],
      ],
      12,
      8,
    );
    spine.position.set(
      0,
      0.199 + 0.013 * j * j - 0.062 * j,
      -0.216 - j * 0.249,
    );
    spine.scale.setScalar(1 - 0.086 * j);
  }
  for (const part of [tail, skull, jaw, chest]) batch(part);
  root.scale.setScalar(boss ? 1.4 : 0.731);
  return { root, body, head, jaw, feet, arms, tail, eyes, boss };
}
export function poseDino(f, e, t, dt) {
  const recoil=(e.flash||0)/.21;
  f.body.rotation.z=.18*recoil*Math.sin(recoil*5);
  f.body.position.z=-recoil*pick(.14,.23,.31);
  const charging = e.phase === "charge";
  const speed = Math.min(
    1,
    Math.hypot(e.x - f.root.position.x, e.z - f.root.position.z) /
      Math.max(0.01, dt * 2.45),
  );
  f.stride = (f.stride || 0) + speed * dt * 10;
  const step = Math.sin(f.stride) * speed;
  f.crouch = T.MathUtils.damp(f.crouch ?? 0, charging ? 1 : 0, 11, dt);
  const wind = f.crouch;
  f.body.position.y =
    0.027 * Math.sin(t * 3) + 0.065 * Math.abs(step) - 0.088 * wind;
  f.body.rotation.x = 0.06 * wind + e.flash * 0.65;
  f.head.rotation.x = (e.pattern==="rush"||e.pattern==="shield"?-.43:-.25)*wind + .035*Math.sin(t*3+.34);
  f.jaw.rotation.x =
    0.033 + 0.046 * (1 + Math.sin(t * 3)) + 0.34 * wind + 0.42 * e.flash;
  f.tail.rotation.y = e.pattern === "tail" && charging ? -1.1 * wind : e.pattern === "tail" && e.phase === "recover" ? 1.5 * Math.min(1,e.time*2) : 0.47 * Math.sin(t * 2.82);
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    f.arms[i].rotation.x = 0.46 * step * s - 0.73 * wind;
    f.feet[i].position.z = 0.161 * step * s;
    f.feet[i].position.y = 0.177 + 0.116 * Math.max(0, -step * s);
    f.eyes[i].scale.y =
      (f.boss ? 0.166 : 0.19) *
      (1 - 0.9 * Math.pow(Math.max(0, Math.cos(1.65 * t + 0.8)), 100));
  }
}

// Squad actors use compact, batched meshes with the same rounded dino
// silhouette as the original. Strong silhouettes distinguish tactical roles
// without adding another large downloaded model for every enemy.
export function troopDino(scene, role) {
  const root=group(scene),body=group(root),chest=group(body),
    head=group(body,0,1.16,0),jaw=group(head,0,-.03,.30),
    tail=group(body,0,.56,-.43),feet=[],arms=[],eyes=[];
  const palette={scout:0x339e95,shield:0x67894a,runner:0xdea259,captain:0x8661ac};
  const skin=palette[role]||palette.scout, belly=0xffe0a2, horn=0xf9c763, dark=0x272739;
  ball(chest,skin,0,.72,0,.58,.67,.51);
  ball(chest,belly,0,.66,.39,.43,.46,.22);
  for(let i=0;i<3;i++)ball(chest,0xb98455,0,.45+i*.13,.57-i*.015,.28,.014,.022);
  ball(head,skin,0,.07,.22,.61,.47,.54);
  ball(head,skin,0,-.10,.60,.51,.26,.37);
  ball(jaw,belly,0,-.15,.20,.47,.15,.37);
  ball(jaw,dark,0,-.05,.27,.40,.04,.32);
  for(const sign of [-1,1]){
    ball(head,belly,.34*sign,.14,.55,.23,.25,.13);
    const eye=ball(head,dark,.34*sign,.14,.65,.157,.19,.065);
    eyes.push(eye);ball(head,0xffffff,.29*sign,.20,.70,.047,.047,.026);
    ball(head,0x8b4b55,.19*sign,-.07,.91,.041,.032,.02);
    const arm=group(body,sign*.48,.94,0);
    ball(arm,skin,sign*.09,-.16,.14,.16,.26,.16);arms.push(arm);
    const foot=group(root,.31*sign,.177,0);
    ball(foot,skin,0,.12,.10,.25,.20,.31);
    for(let i=-1;i<=1;i++)ball(foot,belly,i*.11,-.03,.33,.05,.05,.08);
    batch(foot);feet.push(foot);
  }
  for(let i=0;i<3;i++){
    const crest=mesh(head,new T.ConeGeometry(.145,.32,7),horn,0,.49,.05-i*.2);
    crest.rotation.x=-.27;
  }
  ball(tail,skin,0,-.04,-.27,.25,.22,.48);
  ball(tail,skin,0,.04,-.65,.17,.15,.31);
  for(let i=0;i<3;i++){const m=mesh(tail,new T.ConeGeometry(.085,.19,7),horn,0,.15,-.17-i*.21);m.rotation.x=-.36;}
  if(role==="shield"||role==="captain"){
    const plate=group(chest,0,.73,.57);
    const disk=tube(plate,role==="captain"?0x704b9d:0x546829,0,0,0,.42,.11,.42,12);disk.rotation.x=pi/2;
    const rim=tube(plate,horn,0,0,.065,.32,.06,.32,12);rim.rotation.x=pi/2;
    ball(plate,dark,0,0,.12,.14,.14,.07);
    if(role==="captain"){
      const crest=mesh(head,new T.ConeGeometry(.23,.57,9),horn,0,.56,.03);crest.rotation.x=-.25;
      for(const sign of [-1,1]){ball(chest,horn,sign*.49,.93,0,.24,.20,.23);}
    }
  }
  if(role==="runner"){
    for(const sign of [-1,1]){const fin=mesh(head,new T.ConeGeometry(.10,.36,7),0xad5423,.41*sign,.37,-.05);fin.rotation.z=-sign*.55;}
  }
  batch(chest);batch(jaw);batch(tail);
  // Eye joints remain movable; merge the rest of the head once.
  const keep=group(head);for(const child of [...head.children])if(child!==keep&&!eyes.includes(child))keep.add(child);batch(keep);
  root.scale.setScalar(role==="captain"?.96:role==="runner"?.68:.72);
  return{root,body,head,jaw,feet,arms,tail,eyes,boss:false,role};
}
