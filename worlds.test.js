import test from "node:test";
import assert from "node:assert/strict";
import { create, step, open, retry } from "./quest.js";
import { capture, restore, writeProgress, readProgress } from "./progress.js";
import { stars, lightStars, trail, worldStorage, realms } from "./worlds.js";
function clear(realm) {
  const q = create({ chapter: true, realm });
  q.foes.forEach((e) => (e.hp = 0));
  q.bridgeCheckpoint = q.lanternCheckpoint = true;
  q.collected = new Set([0, 1, 2, 3, 4]);
  return q;
}
test("Blossom Vale needs the garden seal even after five grains", () => {
  const q = clear("bloom");
  assert.ok(!open(q));
  q.x = 11.5;
  q.z = 7.2;
  step(q, {}, 0.01, () => {});
  assert.ok(open(q));
  const resumed = retry(q);
  assert.ok(resumed.relic);
  assert.ok(!open(resumed)); // The bridge retry still requires the captain.
  resumed.foes[6].hp = 0;
  assert.ok(open(resumed));
});
test("Frost stars need a jump, light once, and survive checkpoints", () => {
  const q = clear("frost");
  for (const [x, z] of stars) {
    Object.assign(q, { x, z, y: 0 });
    assert.ok(!lightStars(q));
    assert.ok(!open(q));
    q.y = 1;
    assert.ok(lightStars(q));
    assert.ok(!lightStars(q));
  }
  assert.ok(open(q));
  assert.equal(
    restore(create({ chapter: true, realm: "frost" }), capture(q)).stars,
    7,
  );
  assert.equal(retry(q).stars, 7);
});
test("three independent records, eight unique grains per route", () => {
  const m = new Map(),
    store = { getItem: (k) => m.get(k), setItem: (k, v) => m.set(k, v) };
  for (const [i, w] of realms.entries()) {
    assert.equal(new Set(trail(w.id).map(String)).size, 8);
    writeProgress(worldStorage(store, w.id), { record: { seconds: 55 + i } });
  }
  realms.forEach((w, i) =>
    assert.equal(
      readProgress(worldStorage(store, w.id)).record.seconds,
      55 + i,
    ),
  );
});

test("both lily paths carry Riku and Giri to the far bank and back", () => {
  for (const side of [-1, 1]) {
    const q = clear("bloom");
    Object.assign(q, { relic: true, x: side * 0.3, z: -4.2 });
    for (const z of [-1, 1]) {
      for (let i = 0; i < 155; i++) {
        step(q, { z }, 1 / 90, () => {});
        if (q.z < -6 && q.z > -10) assert.ok(q.x * side >= 0.82);
        if (q.giri.z < -6 && q.giri.z > -10)
          assert.ok(Math.abs(q.giri.x) >= 0.82);
      }
      assert.ok(z < 0 ? q.z < -11.52 : q.z > -4.48);
    }
  }
});
