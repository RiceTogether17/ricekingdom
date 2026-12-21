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
