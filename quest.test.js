import test from "node:test";
import assert from "node:assert/strict";
import { create, step, open } from "./quest.js";
function play(q, n, input = {}) {
  for (let i = 0; i < n; i++)
    step(q, { x: 0, z: 0, ...input }, 1 / 60, () => {});
}
test("a full journey can be won through movement and sword attacks", () => {
  const q = create();
  play(q, 540, { z: -1, attack: true });
  assert.equal(q.collected.size, 5);
  assert.ok(open(q));
  assert.ok(q.won);
  assert.ok(q.hp > 0);
  const end = structuredClone(q);
  play(q, 20, { x: 1 });
  assert.deepEqual(q, end);
});
test("the gate needs both the grains and the little dino", () => {
  const q = create();
  q.x = 3.8;
  play(q, 360, { z: -1 });
  assert.ok(q.z >= -15.9);
  assert.equal(open(q), false);
  q.foes[0].hp = 0;
  play(q, 20, { z: -1 });
  assert.equal(open(q), false);
  assert.ok(q.z >= -15.9);
});
test("a timed jump avoids a stomp, standing still costs a heart", () => {
  for (const jump of [false, true]) {
    const q = create();
    q.z = 1;
    play(q, 53);
    play(q, 1, { jump });
    play(q, 19);
    assert.equal(q.hp, jump ? 5 : 4);
  }
});
test("a grain is collected once and a fresh attempt resets the village", () => {
  const q = create();
  play(q, 20, { z: -1 });
  play(q, 50);
  assert.equal(q.collected.size, 1);
  q.z = 1;
  play(q, 900);
  assert.equal(q.hp, 0);
  const fresh = create();
  assert.equal(fresh.hp, 5);
  assert.equal(fresh.collected.size, 0);
});
