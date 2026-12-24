// Rounded river stones for the banks. Each is an icosphere pushed out by a
// few smooth bumps and flattened underneath, so it sits on the ground and
// shades smoothly instead of looking like a faceted gem. Pure geometry, so
// it can be tested in Node.
import * as T from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export function stone(seed = 1, detail = 2) {
  let geo = new T.IcosahedronGeometry(1, detail);
  geo.deleteAttribute("normal");
  geo.deleteAttribute("uv");
  geo = mergeVertices(geo);
  const p = geo.attributes.position,
    v = new T.Vector3();
  // Three soft bumps in fixed directions per seed give each stone its shape.
  const bumps = [0, 1, 2].map((i) => {
    const a = seed * 2.399 + i * 2.1,
      b = seed * 1.7 + i * 0.9;
    return new T.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b) * 0.6, Math.sin(a) * Math.cos(b)).normalize();
  });
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let r = 1;
    bumps.forEach((d, k) => (r += (0.16 - k * 0.04) * Math.max(0, v.dot(d)) ** 2));
    r += 0.035 * Math.sin(v.x * 5.1 + seed) * Math.sin(v.z * 4.3 - seed);
    v.multiplyScalar(r);
    // A flat, slightly sunken base so the stone rests on the bank.
    if (v.y < -0.35) v.y = -0.35 + (v.y + 0.35) * 0.1;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  // uv keeps the stone mergeable with the other static meshes.
  geo.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(p.count * 2), 2));
  return geo;
}
