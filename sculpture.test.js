import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { sculpt } from "./sculpture.js";
import { batch } from "./models.js";

test("a curved horn closes its seam and keeps matching normals", () => {
  const sides = 18,
    steps = 12;
  const { geometry } = sculpt(
    new Group(),
    0xffffff,
    [
      [0, 0.12, 0.12, 0, 0],
      [0.18, 0.08, 0.08, -0.07, 0.12],
      [0.43, 0, 0, -0.16, 0.17],
    ],
    sides,
    steps,
  );
  const { position, normal, uv } = geometry.attributes;
  assert.equal(geometry.index.count, sides * steps * 6);
  for (let j = 0; j <= steps; j++) {
    const a = j * (sides + 1),
      b = a + sides;
    for (const attr of [position, normal]) {
      const first = new Vector3().fromBufferAttribute(attr, a);
      const last = new Vector3().fromBufferAttribute(attr, b);
      assert.ok(first.distanceTo(last) < 0.00001);
    }
    assert.equal(uv.getX(a), 0);
    assert.equal(uv.getX(b), 1);
  }
  assert.ok(position.getX(steps * (sides + 1)) > 0.16);
});

test("batching preserves a nested rig’s pivot, scale and world-space surface", () => {
  const parent = new Group(),
    part = new Group();
  parent.add(part);
  parent.position.set(0, 1.5, -0.6);
  parent.scale.setScalar(1.4);
  part.rotation.z = 0.74;
  part.position.z = 0.68;
  const shape = sculpt(part, 0x111111, [
    [0, 0.17, 0.12],
    [0.14, 0.13, 0.1],
    [0.21, 0.01, 0.01],
  ]);
  const first = (obj) =>
    obj.localToWorld(
      new Vector3().fromBufferAttribute(obj.geometry.attributes.position, 0),
    );
  const before = first(shape);
  batch(part);
  assert.ok(first(part.children[0]).distanceTo(before) < 0.00001);
});
