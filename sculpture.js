import * as T from "three";
import { group, mesh, ball, pi, texture, rand } from "./models.js";

// Cross sections are [height, half width, half depth, forward offset, side offset].
// Smooth interpolation allows snouts, cheekbones and curved horns to share a surface.
export function sculpt(
  parent,
  material,
  sections,
  sides = 32,
  steps = 24,
  warp = null,
) {
  const cols = sections[0].map(
    (_, i) =>
      new T.SplineCurve(sections.map((r, k) => new T.Vector2(k, r[i] ?? 0))),
  );
  const vertices = [],
    uv = [],
    indices = [];
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    const [y, w, d, z = 0, x = 0] = cols.map((curve) => curve.getPoint(t).y);
    for (let i = 0; i <= sides; i++) {
      const u = i / sides,
        a = (u - 0.5) * 2 * pi;
      const v = [
        x + Math.sin(a) * Math.max(0.0001, w),
        y,
        z + Math.cos(a) * Math.max(0.0001, d),
      ];
      vertices.push(...(warp ? warp(v, a, t) : v));
      uv.push(u, t);
      if (i < sides && j < steps) {
        const k = j * (sides + 1) + i;
        indices.push(
          k,
          k + 1,
          k + sides + 1,
          k + 1,
          k + sides + 2,
          k + sides + 1,
        );
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const normals = geo.attributes.normal;
  for (let j = 0; j <= steps; j++) {
    const k = j * (sides + 1);
    const normal = new T.Vector3()
      .fromBufferAttribute(normals, k)
      .add(new T.Vector3().fromBufferAttribute(normals, k + sides))
      .normalize();
    for (const i of [k, k + sides])
      normals.setXYZ(i, normal.x, normal.y, normal.z);
  }
  return mesh(parent, geo, material, 0, 0, 0);
}
export function line(g, mat, points, r, sides = 7) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return mesh(
    g,
    new T.TubeGeometry(path, Math.max(9, points.length * 2), r, sides, false),
    mat,
    0,
    0,
    0,
  );
}
export function rim(g, mat, y, w, d, wire) {
  const m = mesh(g, new T.TorusGeometry(w, wire, 8, 56), mat, 0, y, 0);
  m.rotation.x = pi / 2;
  m.scale.y = d / w;
  return m;
}
// A broad, cool edge light and warm underside keep small faces legible against foliage.
export function finish(mat, power = 0.19) {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 float edge = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 outgoingLight += ${power.toFixed(3)}*edge*mix(vec3(.44,.17,.07),vec3(.61,.89,1.),smoothstep(-.75,.32,normal.y));
 outgoingLight += vec3(.08,.29,.52)*edge*max(0.,normal.y+.23);
 outgoingLight += diffuseColor.rgb * (.07 + .075*max(0.,normal.y));
 #include <opaque_fragment>`,
    );
  };
  mat.customProgramCacheKey = () => String(power);
  return mat;
}
export const bronze = finish(
  new T.MeshStandardMaterial({
    color: 0xe7a038,
    roughness: 0.29,
    metalness: 0.36,
  }),
  0.48,
);
export const ink = finish(
  new T.MeshStandardMaterial({ color: 0x161322, roughness: 0.5 }),
  0.064,
);
export const bone = finish(
  new T.MeshStandardMaterial({ color: 0xffe4ae, roughness: 0.46 }),
);
export const white = finish(
  new T.MeshStandardMaterial({ color: 0xfff9ea, roughness: 0.52 }),
);
export const pupil = new T.MeshStandardMaterial({
  color: 0x130f14,
  roughness: 0.18,
});
export const shine = new T.MeshBasicMaterial({ color: 0xfffcf2 });
export function grainMap(scale) {
  const m = texture(512, 256, (c) => {
    c.fillStyle = "#444";
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 1300; i++) {
      c.save();
      c.translate(
        scale ? (i % 32) * 16 + (Math.floor(i / 32) % 2) * 8 : rand() * 512,
        scale ? Math.floor(i / 32) * 10 : rand() * 256,
      );
      if (!scale) c.rotate(rand() * pi);
      c.scale(scale ? 8.4 : 6.2, scale ? 7 : 3.2);
      const grad = c.createRadialGradient(-0.22, -0.22, 0.1, 0, 0, 1);
      grad.addColorStop(0, "#eee");
      grad.addColorStop(0.73, "#aaa");
      grad.addColorStop(1, "#555");
      c.fillStyle = grad;
      c.beginPath();
      c.arc(0, 0, 1, 0, 2 * pi);
      c.fill();
      c.restore();
    }
  });
  m.map.colorSpace = T.NoColorSpace;
  m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
  return m.map;
}
export function glassEye(g, x, y, z, size, iris) {
  const e = group(g, x, y, z);
  e.scale.setScalar(size);
  ball(e, ink, 0, 0, 0, 1, 1.08, 0.54);
  ball(e, iris, 0, -0.045, 0.134, 0.86, 0.93, 0.49);
  ball(e, pupil, 0, 0.049, 0.226, 0.67, 0.78, 0.49);
  ball(e, shine, -0.28, 0.39, 0.67, 0.199, 0.211, 0.085);
  ball(e, shine, 0.34, -0.32, 0.659, 0.079, 0.079, 0.055);
  return e;
}
