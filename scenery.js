import * as T from "three";
import { group, mesh, batch, pi } from "./models.js";
import { pick } from "./quality.js";
import { stars, frost, bloom } from "./worlds.js";

export function scenery(scene) {
  const field = group(scene);
  const gold = new T.MeshStandardMaterial({
    color: 0xffbb42,
    metalness: 0.56,
    roughness: 0.36,
    emissive: 0x643014,
  });
  const luminous = new T.MeshBasicMaterial({
    color: frost ? 0xa6ffff : bloom ? 0xffd6df : 0xffda8e,
  });
  const enamel = new T.MeshStandardMaterial({
    color: frost ? 0x568dd5 : bloom ? 0xbe387d : 0x802517,
    roughness: 0.35,
    metalness: 0.19,
  });
  // Lantern court inlays and banks of crystals or lotus flowers outside the path.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 25; i++) {
      const z = 23 - i * 1.52;
      if (z < -4.45 && z > -11.55) continue;
      const x = side * (4.75 + 0.6 * Math.sin(i * 3.4) ** 2);
      if (side > 0 && z > 4 && z < 10) continue;
      const plant = group(field, x, 0, z);
      if (frost) {
        for (let j = -1; j <= 1; j++) {
          const h =
            (1 + 0.7 * Math.sin(i * 3.13 + side * i) ** 2) *
            (1 - 0.44 * Math.abs(j));
          const shard = mesh(
            plant,
            new T.OctahedronGeometry(1),
            j ? enamel : luminous,
            j * 0.29,
            0.2,
            0,
          );
          shard.scale.set(0.23, h, 0.24);
          shard.rotation.z = -0.39 * j;
        }
      } else if (bloom) {
        mesh(plant, new T.IcosahedronGeometry(0.13), luminous, 0, 0.34, 0);
        for (let j = 0; j < 8; j++) {
          const a = (j * pi) / 4;
          const petal = mesh(
            plant,
            new T.SphereGeometry(1, 7, 4),
            j % 2 ? enamel : luminous,
            0.24 * Math.sin(a),
            0.25,
            0.24 * Math.cos(a),
          );
          petal.scale.set(0.15, 0.074, 0.28);
          petal.rotation.order = "YXZ";
          petal.rotation.set(-0.23 - (j % 2) * 0.31, a, 0);
        }
      }
      const tile = mesh(
        field,
        new T.RingGeometry(0.085, 0.108, 4),
        gold,
        side * 2.51,
        0.047,
        z,
      );
      tile.rotation.x = -pi / 2;
    }
  }
  // Thin double rings with a radial grain crest, flush with the starting lane.
  for (const z of [19, 7]) {
    for (const r of [1.66, 1.72]) {
      mesh(
        field,
        new T.RingGeometry(r, r + 0.027, 72),
        gold,
        0,
        0.046,
        z,
      ).rotation.x = -pi / 2;
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * pi) / 8;
      const petal = mesh(
        field,
        new T.CircleGeometry(1, 12),
        gold,
        Math.sin(a) * 1.13,
        0.047,
        z + Math.cos(a) * 1.13,
      );
      petal.scale.set(0.067, 0.35, 1);
      petal.rotation.order = "YXZ";
      petal.rotation.set(-pi / 2, a, 0);
    }
  }
  batch(field);
  const markers = frost
    ? stars.map(([x, z]) => {
        const g = group(scene, x, 0.1, z);
        const mat = new T.MeshBasicMaterial({
          color: 0x49ddff,
          side: T.DoubleSide,
        });
        const shape = new T.Shape();
        for (let i = 0; i < 10; i++) {
          const a = (i * pi) / 5,
            r = i % 2 ? 0.31 : 0.69;
          shape[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
        }
        mesh(g, new T.ShapeGeometry(shape), mat, 0, 0, 0).rotation.x = -pi / 2;
        mesh(g, new T.RingGeometry(0.85, 0.92, 48), mat, 0, 0, 0).rotation.x =
          -pi / 2;
        batch(g);
        return { g, mat };
      })
    : [];
  // Pinpricks of light carried by the breeze. One draw, no per-frame buffers.
  const points = new T.BufferGeometry(),
    pos = [];
  for (let i = 0; i < 260; i++)
    pos.push(
      5 * Math.sin(19 * i),
      0.17 + 3 * Math.sin(i * 7) ** 4,
      24 - i * 0.164,
    );
  points.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const motes = new T.Points(
    points,
    new T.PointsMaterial({
      size: 0.049,
      color: luminous.color,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(motes);
  return (time, q, title, arena, reduced) => {
    const t = reduced ? 0 : time;
    motes.visible = !arena;
    points.setDrawRange(0, pick(65, 150, 260));
    motes.position.set(0.5 * Math.sin(t * 0.45), 0.13 * Math.sin(t * 1.3), 0);
    markers.forEach(({ g, mat }, i) => {
      g.visible = !title && !arena;
      mat.color.setHex(q.stars & (1 << i) ? 0xffc446 : 0x48dbff);
      g.scale.setScalar(1 + 0.046 * Math.sin(t * 3));
    });
  };
}
