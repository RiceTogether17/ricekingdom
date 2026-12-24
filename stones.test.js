import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { stone } from "./stones.js";

test("bank stones are smooth, rounded and sit flat", () => {
  for (const seed of [1, 2, 3, 4]) {
    const g = stone(seed, 1);
    assert.ok(g.index, "shared vertices give smooth shading");
    const box = new T.Box3().setFromBufferAttribute(g.attributes.position);
    assert.ok(box.min.y > -0.5, "flat base");
    assert.ok(box.max.y > 0.9 && box.max.x < 1.4);
    for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v));
    assert.ok(g.attributes.uv && g.attributes.normal);
  }
  // Different seeds give different shapes.
  assert.notDeepEqual([...stone(1, 1).attributes.position.array.slice(0, 9)], [...stone(2, 1).attributes.position.array.slice(0, 9)]);
  assert.ok(stone(1, 1).index.count / 3 <= 80);
});
