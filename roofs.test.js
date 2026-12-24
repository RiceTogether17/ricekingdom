import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { sweptRoof, farRoof, roofHeight } from "./roofs.js";

test("the roof falls in a concave curve and lifts at the corners", () => {
  const o = { rise: 1.2, lift: 0.4 };
  // Flatter at the eave than near the ridge.
  const low = roofHeight(o, 0.1, 0, 1) - roofHeight(o, 0, 0, 1);
  const high = roofHeight(o, 1, 0, 1) - roofHeight(o, 0.9, 0, 1);
  assert.ok(high > low * 2);
  // Eave middle stays level; corners rise.
  assert.equal(roofHeight(o, 0, 0, 1), 0);
  assert.ok(roofHeight(o, 0, 1, 1) > 0.35);
});

for (const [name, geo] of [["swept", sweptRoof()], ["far", farRoof()]]) {
  test(`${name} roof is finite, faces up on top and keeps to its footprint`, () => {
    const p = geo.attributes.position;
    assert.ok(geo.attributes.uv && geo.attributes.normal);
    let up = 0, top = 0;
    for (let i = 0; i < p.count; i++) {
      for (const v of [p.getX(i), p.getY(i), p.getZ(i)]) assert.ok(Number.isFinite(v));
      assert.ok(Math.abs(p.getX(i)) <= 3.3 + 1e-6 && Math.abs(p.getZ(i)) <= 2.45 + 1e-6);
      const n = geo.attributes.normal;
      if (p.getY(i) > 0.9) { top++; if (n.getY(i) > 0) up++; }
    }
    // Near the ridge the top surface dominates and should point upwards.
    assert.ok(up / top > 0.4);
    const box = new T.Box3().setFromBufferAttribute(p);
    assert.ok(box.max.y > 1.2 && box.max.y < 1.8);
  });
}

test("far roofs are much lighter than near roofs", () => {
  const tris = (g) => g.index.count / 3;
  assert.ok(tris(farRoof()) * 4 < tris(sweptRoof()));
  assert.ok(tris(sweptRoof()) < 4000);
});

test("gate beams rise at the ends and stay level in the middle", async () => {
  const { bentBeam } = await import("./roofs.js");
  const p = bentBeam(8, 0.4, 0.5, 0.4).attributes.position;
  let mid = -Infinity, end = -Infinity;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getX(i)) < 0.2) mid = Math.max(mid, p.getY(i));
    if (Math.abs(p.getX(i)) > 3.9) end = Math.max(end, p.getY(i));
  }
  assert.ok(Math.abs(mid - 0.2) < 0.01);
  assert.ok(end > 0.55);
});
