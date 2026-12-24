// Swept temple roofs: one hipped roof surface with a concave fall from the
// ridge, eaves that lift towards the corners and rows of tile ribs running
// from ridge to eave. A thin underside and fascia close it, so the eaves read
// from below as well as above. Pure geometry, so it can be tested in Node.
import * as T from "three";

// The roof's height above the eave at a point. v runs 0 at the eave to 1 at
// the ridge; ax and az are |x|/w and |z|/d, so lift grows towards each corner.
export function roofHeight({ rise, lift }, v, ax, az) {
  const fall = rise * (0.3 * v + 0.7 * v * v);
  const corner = (ax ** 4 * az ** 2 + az ** 4 * ax ** 2) / 2;
  return fall + lift * corner * (1 - v) ** 2;
}

export function sweptRoof({
  width = 6.6, // eave to eave along x
  depth = 4.9, // eave to eave along z
  rise = 1.25, // ridge height above the eave line
  lift = 0.42, // extra rise at the four corners
  tile = 0.3, // spacing of the tile ribs
  rib = 0.028, // rib height
  thick = 0.11, // eave thickness
  rows = 8, // segments from eave to ridge
  hip = 0.55, // how far the hips cut in: 1 is 45 degrees, 0 is a gable
} = {}) {
  const w = width / 2,
    d = depth / 2,
    ridge = Math.max(0, w - d * hip);
  const opts = { rise, lift };
  const pos = [],
    uv = [],
    index = [];
  const at = (x, z, v, y0 = 0) => [
    x,
    y0 + roofHeight(opts, v, Math.abs(x) / w, Math.abs(z) / d),
    z,
  ];
  // Each face is a strip of quads from eave (v=0) to ridge (v=1).
  const faces = [
    // eave A, eave B, ridge A, ridge B
    [[-w, d], [w, d], [-ridge, 0], [ridge, 0]],
    [[w, -d], [-w, -d], [ridge, 0], [-ridge, 0]],
    [[w, d], [w, -d], [ridge, 0], [ridge, 0]],
    [[-w, -d], [-w, d], [-ridge, 0], [-ridge, 0]],
  ];
  function face([a, b, ra, rb], under) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ribs = Math.max(2, Math.round(len / tile));
    // The underside is plain, so it needs far fewer segments.
    const cols = under ? Math.ceil(ribs / 2) : ribs * 2;
    const n = under ? Math.ceil(rows / 2) : rows;
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const v = i / n;
      for (let j = 0; j <= cols; j++) {
        const u = j / cols;
        const ex = a[0] + (b[0] - a[0]) * u,
          ez = a[1] + (b[1] - a[1]) * u;
        const rx = ra[0] + (rb[0] - ra[0]) * u,
          rz = ra[1] + (rb[1] - ra[1]) * u;
        const x = ex + (rx - ex) * v,
          z = ez + (rz - ez) * v;
        const p = at(x, z, v, under ? -thick : 0);
        // Ribs: every other column is a crest. They fade out at the hips
        // and the ridge, so neighbouring faces still meet cleanly.
        if (!under && j % 2 && j < cols && v < 1)
          p[1] += rib * Math.min(1, (1 - v) * 4);
        pos.push(...p);
        uv.push(u * len / 2, v * 1.5);
      }
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < cols; j++) {
        const k = base + i * (cols + 1) + j,
          m = k + cols + 1;
        // Upper faces point up; the underside is wound the other way.
        if (under) index.push(k, m, k + 1, k + 1, m, m + 1);
        else index.push(k, k + 1, m, k + 1, m + 1, m);
      }
    // Fascia along the eave edge, joining the top and underside.
    if (!under) {
      const f = pos.length / 3;
      for (let j = 0; j <= cols; j++) {
        const u = j / cols;
        const x = a[0] + (b[0] - a[0]) * u,
          z = a[1] + (b[1] - a[1]) * u;
        const top = at(x, z, 0);
        pos.push(...top, top[0], top[1] - thick, top[2]);
        uv.push(u * len / 2, 0, u * len / 2, 0.1);
      }
      for (let j = 0; j < cols; j++) {
        const k = f + j * 2;
        index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
  }
  for (const f of faces) {
    face(f, false);
    face(f, true);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  geo.userData.ridge = { half: ridge, height: rise, w, d, lift };
  return geo;
}

// Plain silhouette version for far houses and distant pagodas.
export const farRoof = (o = {}) => sweptRoof({ tile: 1.1, rib: 0, rows: 3, ...o });

// A beam whose ends sweep upwards, like the top rail of a temple gate.
export function bentBeam(length, height, depth, bend, segments = 24) {
  const geo = new T.BoxGeometry(length, height, depth, segments, 1, 1);
  const p = geo.attributes.position,
    half = length / 2;
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i) / half;
    p.setY(i, p.getY(i) + bend * t * t * (0.35 + 0.65 * t * t));
  }
  geo.computeVertexNormals();
  return geo;
}
