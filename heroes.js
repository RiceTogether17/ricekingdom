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
      [0.048, 0, 0],
      [0.055, 0.42, 0.34],
      [0.124, 0.67, 0.504],
      [0.3, 0.802, 0.602],
      [0.55, 0.818, 0.633],
      [0.8, 0.783, 0.608],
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
  const whiteRice = new T.Color(0xe9d8c6),
    sauce = new T.Color(0x76340e);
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
function rikuFace(g, body, eyes, baked = false) {
  for (const s of [-1, 1]) {
    const eye = group(body, s * (baked ? .230 : .255), 1.047, baked ? .532 : .551);
    eye.rotation.x = -0.18;
    eye.rotation.y = s * 0.31;
    eye.rotation.z = s * 0.095;
    for (const [r, c, z] of [
      [0.108, 0x344321, 0],
      [0.103, pupil, 0.013],
    ]) {
      mesh(
        eye,
        new T.SphereGeometry(r, 28, 12, 0, pi * 2, pi / 2, pi / 2),
        c,
        0,
        0,
        z,
      ).scale.set(1, 0.85, 0.45);
    }
    // Speckled tea-green rim follows the upper edge, not an eyebrow.
    // The small irregular dots lie immediately against the eyelid.
    for (let i = 0; i < (baked ? 20 : 24); i++) {
      const f = ((i * .6180339) % 1), u = (f - 0.5) * .232;
      const v = .002 + .009 * Math.sin(f * pi) + .006 * Math.sin(i * 2.4);
      ball(eye, [0x748b43, 0xb0b57d, 0x8b9b5c][i % 3],
        u, v, .013 + .020 * (1-u*u/.014), .003 + .002 * Math.sin(i*8)**2);
    }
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
  if (baked) {
    // A shallow, natural deadpan mouth, never a smile or rectangular bar.
    ball(g, 0x21100e, 0, .883, .614, .086, .0155, .018);
    ball(g, 0x6b3226, 0, .879, .630, .052, .004, .004);
  } else {
  line(
    g,
    ink,
    [
      [-0.094, 0.883, 0.623],
      [0, 0.883, 0.631],
      [0.094, 0.883, 0.623],
    ],
    0.014,
  );
  }
}
function headband(g) {
  const band = texture(1024, 144, (c) => {
    c.fillStyle = "#2a211e";
    c.fillRect(0, 0, 1024, 144);
    // A tightly woven charcoal cloth, with dye variation across folds.
    for (let y = 0; y < 144; y += 2) {
      c.fillStyle = y % 4 ? "#70564b38" : "#140e0e66";
      c.fillRect(0, y, 1024, 1);
    }
    for (let x=0;x<1024;x+=3) {
      c.fillStyle=x%2?"#8b776128":"#100b0b35";
      c.fillRect(x,0,1,144);
    }
    c.translate(512, 0);
    c.scale(0.62, 1);
    c.translate(-512, 0);
    const disk = c.createLinearGradient(0, 28, 0, 116);
    disk.addColorStop(0, "#a11d1c");
    disk.addColorStop(0.55, "#da2e25");
    disk.addColorStop(1, "#861811");
    c.fillStyle = disk;
    c.beginPath();
    c.arc(512, 72, 41, 0, 2 * pi);
    c.fill();
    c.strokeStyle = "#fff4d9";
    c.lineWidth = 6;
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
  band.roughness = 0.86;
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
  band.normalScale.setScalar(0.48);
  band.roughnessMap = null;
  band.normalMap.repeat.set(6, 2);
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
    96,
    32,
    ([x, y, z], a, t) => {
      const fold =
        1 +
        0.029 *
          Math.sin(t * 14 + 1.4 * Math.sin(a * 2)) *
          (0.24 + Math.abs(Math.sin(a)));
      return [
        x * fold,
        y + 0.019 * Math.sin(a * 3 + t * 0.45) + 0.018 * Math.cos(a * 2),
        z * fold,
      ];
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
      return [
        Math.sin(a) * w,
        y +
          0.019 * Math.sin(a * 3 + (y - 1.178) * 1.6) +
          0.018 * Math.cos(a * 2),
        Math.cos(a) * d,
      ];
    });
    line(g, 0x24191a, path, 0.009);
  }
  ball(g, ink, -0.303, 1.29, -0.698, 0.123, 0.153, 0.107);
  for (const side of [-1, 1]) {
    const loop = ball(
      g,
      ink,
      -0.303 + side * 0.196,
      1.296,
      -0.661,
      0.176,
      0.11,
      0.075,
    );
    loop.rotation.z = side * 0.32;
  }
}
function banknote(g, baked = false) {
  const note = texture(420, 360, (c) => {
    const paper = c.createLinearGradient(0, 0, 360, 360);
    paper.addColorStop(0, "#9fa566");
    paper.addColorStop(0.52, "#d3c992");
    paper.addColorStop(1, "#80844b");
    c.fillStyle = paper;
    c.fillRect(0, 0, 420, 360);
    for (let i = 0; i < 8200; i++) {
      c.fillStyle = i % 2 ? "#fff7c730" : "#47381312";
      c.fillRect(rand() * 420, rand() * 360, rand() * 3, 1);
    }
    c.lineWidth = 6;
    c.strokeStyle = "#344226";
    c.strokeRect(5, 5, 410, 350);
    c.save();
    c.lineWidth = 1.5;
    c.strokeRect(14, 14, 392, 332);
    c.strokeStyle = "#50633155";
    for (let y = 18; y < 350; y += 4) {
      c.beginPath();
      for (let x = 14; x <= 406; x += 2)
        c.lineTo(x, y + 3 * Math.sin(x * 0.15 + y * 0.08));
      c.stroke();
    }
    c.restore();
    c.fillStyle = "#667744";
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
    c.save();
    c.lineWidth = 2;
    for (let i = 0; i < 28; i++) {
      c.beginPath();
      c.ellipse(210, 361, 123, 63, (i * pi) / 28, 0, pi * 2);
      c.strokeStyle = "#31441b88";
      c.stroke();
    }
    c.fillStyle = "#a59e66";
    c.fill(
      new Path2D(
        "M136 360Q130 334 159 337Q151 307 182 314Q200 287 217 315Q258 300 262 330Q295 327 283 360Z",
      ),
    );
    c.strokeRect(348, 251, 40, 91);
    c.restore();
    c.rotate(-pi / 2);
    c.fillStyle = "#334327";
    c.font = "bold 82px serif";
    c.textAlign = "center";
    c.fillText("ONE", -137, 236);
    c.font = "bold 22px monospace";
    c.fillText("JP1081932", -206, 52);
  });
  finish(note, 0.06);
  const paper = new T.PlaneGeometry(0.743, 0.64, 36, 28);
  const pos = paper.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i);
    pos.setXY(
      i,
      x * (1 + 0.022 * Math.sin(y * 12)),
      y + 0.012 * Math.cos(16 * x + 2 * y),
    );
    pos.setZ(
      i,
      0.700 + 0.054 * T.MathUtils.smoothstep(y, -0.04, 0.29) + (baked ? 0.029 * T.MathUtils.smoothstep(-y, .17, .32) : 0) +
        0.006 * Math.sin(x * 17 + y * 4) -
        0.49 * x * x -
        0.375 * y * y -
        0.104 * Math.pow(Math.max(0, -y) / 0.32, 5),
    );
  }
  paper.computeVertexNormals();
  mesh(g, paper, note, 0, baked ? .394 : .444, 0);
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
    for (let y=3;y<158;y+=2) {
      c.fillStyle=y%4?"#8a461b45":"#ffdf9d88";
      c.fillRect(0,y,1024,1);
    }
    for (let i=0;i<460;i++) {
      c.fillStyle=i%2?"#8e4d2624":"#fff0bc4d";
      c.fillRect(rand()*1024,rand()*160,30+rand()*200,.65);
    }
    c.fillStyle = "#6f371a99";
    c.fillRect(411, 27, 2, 111);
    for (const y of [39, 123]) {
      c.fillRect(405, y, 4, 6);
      c.fillRect(415, y, 4, 6);
    }
  });
  bamboo.roughness = 0.6;
  bamboo.normalMap = relief(bamboo.map, 0.65);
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
  const cane = texture(64,128,c=>{
    c.fillStyle="#f0cd94";c.fillRect(0,0,64,128);
    for(let x=0;x<64;x+=2){
      c.fillStyle=x%4?"#a7733b4a":"#fff1b97a";
      c.fillRect(x,0,1,128);
    }
  });
  cane.vertexColors=true;
  cane.roughness=.46;
  const step = 0.162;
  for (let i = -4; i <= 4; i++) {
    for (let axis = 0; axis < 2; axis++) {
      const strip = new T.PlaneGeometry(1, 1, 4, 54);
      const p = strip.attributes.position;
      const shades = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
      for (let k = 0; k < p.count; k++) {
        const u = p.getX(k) * 2,
          v = p.getY(k) * 2;
        const f = step * (i + u * 0.475),
          t = v * Math.sqrt(0.816 ** 2 - f * f);
        const weave = 0.012 * Math.cos((t * pi) / step + (axis + i) * pi);
        const y =
          1.735 +
          0.225 * (1 - (t * t + f * f) / 0.666) +
          weave +
          0.006 * (1 - u * u);
        // Shade the underside as each strip passes beneath its neighbour.
        const tint = new T.Color(axis ? 0xe3a259 : 0xffcc8d).multiplyScalar(
          (0.83 + weave * 7) * (1 - 0.19 * u * u),
        );
        shades.setXYZ(k, tint.r, tint.g, tint.b);
        p.setXYZ(k, axis ? f : t, y, (axis ? -t : f) * 0.808);
      }
      strip.computeVertexNormals();
      strip.setAttribute("color", shades);
      mesh(g, strip, cane, 0, 0, 0);
    }
  }
  rim(g, 0xedb673, 1.737, 0.816, 0.661, 0.019);
  ball(g, 0xda9f59, 0, 1.982, 0, 0.092, 0.035, 0.093);
  const dough = new T.MeshStandardMaterial({
    color: 0xffba58,
    roughness: 0.43,
  });
  for (const s of [-1, 1]) {
    const ear = group(g, s * 0.759, 1.223, 0.285);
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
        y * 0.122 + 0.09 * x * x,
        z * (0.13 - 0.032 * y) + fold,
      );
    }
    pleat.computeVertexNormals();
    mesh(ear, pleat, dough, 0, 0, 0);
    line(ear, 0xd2924f, [
      [-.183,.069,.022], [-.115,.094,.09], [0,.084,.126],
      [.115,.094,.09],[.183,.069,.022]
    ], .009, 9);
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
        [s * 0.746, 1.445, 0.394],
        [s * 0.76, 1.223, 0.443],
        [s * 0.763, 1.086, 0.298],
        [s * 0.776, 1.23, 0.141],
        [s * 0.76, 1.46, 0.116],
      ],
      0.016,
    );
    ball(g, cord, s * 0.76, 1.119, 0.391, 0.028);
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
      0.285 * s,
      1.174,
      0.55,
      0.339,
      0.136,
      0.074,
      0.022,
    );
    brow.rotation.set(-0.112, 0.25 * s, 0.062 * s);
  }
  mesh(
    g,
    new T.SphereGeometry(0.116, 28, 12, 0, 2 * pi, pi / 2, pi / 2),
    ink,
    0,
    0.941,
    0.623,
  ).scale.set(1, 0.96, 0.372);
  ball(g, 0xff7563, 0, 0.884, 0.656, 0.081, 0.045, 0.017);
  // Four rows of a single curved omelette. Taper the end
  // rows to round the silhouette without leaving an exposed backing.
  const egg = texture(192, 192, (c) => {
    c.fillStyle = "#ffba0d";
    c.fillRect(0, 0, 192, 192);
    for (let n = 0; n < 1300; n++) {
      c.fillStyle = n % 2 ? "#fff38366" : "#bc67132b";
      c.fillRect((n * 97.1) % 192, (n * n * 13.2) % 192, 2, 1.7);
    }
  });
  egg.normalMap = relief(egg.map, 0.9);
  egg.roughness = 0.34;
  // The tiles are cuts in one omelette, not twelve floating squares.
  const eggCore = new T.MeshStandardMaterial({color:0xe2a922,roughness:.39});
  ball(g, eggCore, 0, .421, .598, .393, .361, .115);
  for (let i = -1; i <= 1; i++)
    for (let j = -1.5; j <= 1.5; j++) {
      const tile = box(
        g,
        egg,
        0.259 * i,
        0.421 + 0.172 * j,
        0.660 - 0.032 * i * i - 0.019 * j * j,
        0.274,
        0.188,
        0.175,
        0.048,
      );
      const pos = tile.geometry.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const x = pos.getX(k),
          y = pos.getY(k);
        const u = (x + i * 0.259) / 0.39,
          v = (y + j * 0.172) / 0.35;
        pos.setXY(k, x - 0.062 * u * v ** 4, y - 0.039 * v * u ** 6);
      }
      tile.geometry.computeVertexNormals();
      tile.rotation.y = 0.158 * i;
      tile.rotation.x = -0.106 * j;
    }
  steamer(g);
}
function sword(g, drawn) {
  const h = group(g);
  tube(h, bronze, 0, 0, 0, 0.147, 0.047, 0.147, 32);
  rim(h, ink, 0.014, 0.127, 0.127, 0.009);
  tube(h, ink, 0, 0.272, 0, 0.064, 0.536);
  for (let i = 0; i < 4; i++)
    for (const side of [-1, 1])
      box(
        h,
        bronze,
        0,
        0.134 + i * 0.093,
        side * 0.063,
        0.039,
        0.039,
        0.008,
      ).rotation.z = pi / 4;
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
function buildKatana(body, blade, baked = false, integrated = false) {
  let grip;
  if (!integrated) {
  const scabbard = group(body, 0, 0.902, -0.587);
  scabbard.rotation.z = 0.706;
  if (baked) { scabbard.position.y = .86; scabbard.scale.setScalar(.86); }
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
  grip = sword(scabbard, false);
  grip.position.y = 0.795;
  grip.scale.y = 0.84;
  batch(grip);
  body.attach(grip);
  batch(scabbard);
  } else { grip = group(body); }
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
export function hero(scene, giri = false, bakedRiku = null) {
  const root = group(scene),
    body = group(root),
    solid = group(body),
    feet = [],
    hands = [],
    eyes = [],
    tails = [];
  if (bakedRiku?.integrated) {
    body.add(bakedRiku.model);
    // Match the reference's slightly broader Giri silhouette; no change to
    // face textures, hat, ears or arm weights. Scale the entire skin/rig.
    if(giri)bakedRiku.model.scale.x=1.04;
    const blade = group(root, 0, 0.705, 0);
    blade.visible = false;
    const grip = giri ? undefined : buildKatana(body, blade, false, true);
    return {root, body, blade, grip, gripBone:bakedRiku.gripBone,
      feet:bakedRiku.feet, hands:bakedRiku.hands, restFeet:bakedRiku.restFeet,
      eyes:[], tails:[], detail:bakedRiku.detail, baked:true, integrated:true};
  }
  const baked = !giri && bakedRiku;
  const detail = baked ? baked.detail : riceBody(solid, body, giri);
  // The authored torso and cloth use the same animated body pivot as the
  // procedural hands, eyes, feet, blade, knot tails and banknote.
  if (baked) body.add(baked.model);
  const blade = group(root, 0, 0.705, 0);
  blade.visible = false;
  let grip;
  if (giri) giriFace(solid);
  else {
    rikuFace(solid, body, eyes, !!baked);
    if (!baked) headband(solid);
    if (!baked) banknote(solid, false);
    grip = buildKatana(body, blade, !!baked);
    const tieMaterial = baked ? baked.tieMaterial : ink;
    for (let i = 0; i < 2; i++) {
      const tie = group(body, baked ? -.37 : -.303, 1.29, -0.702);
      const strip = sculpt(
        tie,
        tieMaterial,
        baked ? [
          [0,.042,.029],[.10,.082,.026],[.29,.104,.018],[.435,.098,.014],[.455,.012,.006]
        ] : [
          [0, 0.065, 0.044],
          [0.12, 0.084, 0.034],
          [0.311, 0.07, 0.031],
          [0.45, 0.074, 0.018],
          [0.48, 0.018, 0.014],
        ],
        12,
        16,
        ([x, y, z]) => [x + 0.041 * Math.sin(y * 12), y, z + (baked ? .012*Math.sin(x*52+y*9)*Math.sin(Math.PI*y/.46) : 0)],
      );
      strip.rotation.z = i ? 2.38 : -2.46;
      tails.push(tie);
    }
  }
  batch(solid);
  const armSkin = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
  });
  for (const s of [-1, 1]) {
    if (giri) {
      const eye = glassEye(body, s * 0.277, 1.054, 0.558, 0.098, 0x241514);
      batch(eye);
      eyes.push(eye);
    }
    const arm = group(body, s * (baked ? .684 : .723), 0.742, baked ? .22 : .238);
    const hand = group(arm);
    if (baked) {
      // The voxel-fused Blender hands extend from the same animated arm
      // pivots. Keep their quantized mesh transforms unbatched.
      hand.add(baked.hands[s < 0 ? 0 : 1]);
      hand.scale.set(1.05,1.14,1.04);
    } else {
    // Carry the glaze down the inside of each arm, leaving the fingers white.
    const armMesh = new T.SphereGeometry(1, 32, 22);
    const pos = armMesh.attributes.position;
    const tint = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
    for (let j = 0; j < pos.count; j++) {
      const x = s * pos.getX(j),
        y = pos.getY(j),
        z = pos.getZ(j);
      const drip =
        -x +
        0.41 * y +
        0.19 * Math.sin(12 * y + 4 * z + s) +
        0.09 * Math.cos(17 * x + 8 * y);
      const glaze = giri ? 0 : T.MathUtils.smoothstep(drip, 0.07, 0.36);
      const c = new T.Color(0xfff5e7).lerp(new T.Color(0xa64c0e), glaze);
      tint.setXYZ(j, c.r, c.g, c.b);
      const bump = 1 + 0.025 * Math.sin(14 * y + 4 * x) * Math.cos(z * 9);
      pos.setXYZ(
        j,
        s * (0.054 - 0.052 * y + x * 0.119 * bump),
        -0.108 + y * 0.216,
        0.038 + 0.148 * z * bump,
      );
    }
    armMesh.setAttribute("color", tint);
    armMesh.computeVertexNormals();
    mesh(hand, armMesh, armSkin, 0, 0, 0);
    ball(hand, white, s * 0.001, -0.205, 0.114, 0.064, 0.088, 0.071);
    for (let i = 0; i < 3; i++)
      ball(
        hand,
        white,
        s * (0.018 + i * 0.039),
        -0.252 + 0.011 * i,
        0.095 - 0.044 * i,
        0.069,
        0.088,
        0.068,
      );
    }
    if (!baked) batch(hand);
    hands.push(arm);
    const foot = group(root, s * (baked ? .409 : .452), 0.125, baked ? .273 : .298);
    if (baked) foot.scale.set(.76,.63,.82);
    ball(foot, baked ? 0xeed6b9 : white, 0, -0.021, 0, 0.115, 0.101, 0.147);
    for (let j = -1; j <= 1; j++)
      ball(foot, baked ? 0xeed6b9 : white, j * 0.053, -0.061, 0.105, 0.042, 0.036, 0.059);
    batch(foot);
    feet.push(foot);
  }
  return { root, body, feet, hands, blade, eyes, tails, grip, detail, baked: !!baked };
}
export function poseHero(actor, q, t, dt) {
  actor.detail(quality.tier);
  const moving = q && q.walk !== actor.lastWalk;
  actor.lastWalk = q?.walk;
  actor.run = T.MathUtils.damp(actor.run ?? 0, moving ? 1 : 0, 18, dt);
  const stride = Math.sin(q?.walk ?? 0) * actor.run;
  const airborne = Math.min(1, (q?.y ?? 0) * 3);
  const strike = q?.strike ? Math.sin(pi * Math.min(1,q.strike.elapsed / (q.strike.elapsed + q.swing || 1))) : q?.swing ? Math.sin((pi * q.swing) / .39) : 0;
  actor.body.position.y = 0.016 * Math.sin(t * 3) + 0.062 * Math.abs(stride);
  actor.body.rotation.z = 0.073 * stride - 0.134 * strike;
  actor.body.rotation.y = -0.35 * strike;
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      step = s * stride;
    const foot = actor.feet[i];
    if (actor.integrated) {
      const rest=actor.restFeet[i];
      foot.position.z=rest.z+step*.095+s*.052*airborne;
      foot.position.y=rest.y+Math.max(0,-step)*.072+.026*airborne;
      foot.rotation.x=-step*.30+s*airborne*.24;
      const arm=actor.hands[i];
      arm.rotation.z=s*(.04+.34*airborne+(q===null&&i===0 ? .14+.08*Math.sin(t*3) : 0));
      arm.rotation.x=step*.48-.84*strike;
      continue;
    }
    foot.position.z = (actor.baked ? .273 : .298) + step * 0.193 + s * 0.136 * airborne;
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
        (actor.grip ? 1 : 0.098) *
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
  actor.body.scale.set(
    (actor.integrated ? 1 : actor.baked ? 0.92 : actor.grip ? 0.98 : 1) * (1 + press * 0.5),
    1 - press,
    1 + press * 0.5,
  );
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
