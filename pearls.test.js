import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { sculpt } from "./sculpture.js";
import { coat, surfaceSamples } from "./pearls.js";

const sides = 52,
  rows = 36;
const core = sculpt(
  new Group(),
  0xffffff,
  [
    [0.12, 0, 0],
    [0.18, 0.72, 0.54],
    [0.58, 0.81, 0.63],
    [1.04, 0.7, 0.56],
    [1.4, 0.57, 0.44],
    [1.72, 0, 0],
  ],
  sides,
  rows,
);

test("the rice surface has complete coverage and intact face and hat regions", () => {
  for (const giri of [false, true]) {
    const { kernels, seeds } = surfaceSamples(core.geometry, sides, rows, giri);
    assert.ok(kernels.length > 500 && kernels.length < 1700);
    assert.ok(giri ? seeds.length > 15 : !seeds.length);
    const quadrants = new Set();
    for (const { m } of kernels) {
      assert.ok(m.elements.every(Number.isFinite));
      const p = new Vector3().setFromMatrixPosition(m);
      quadrants.add(Math.sign(p.x) + "," + Math.sign(p.z));
      assert.ok(giri ? p.y < 1.39 : p.y < 1.18 || p.y > 1.46);
    }
    assert.equal(quadrants.size, 4);
    for (const { m } of seeds) {
      const p = new Vector3().setFromMatrixPosition(m);
      assert.ok(p.z < 0.42 || Math.abs(p.x) > 0.37 || p.y < 0.8 || p.y > 1.21);
    }
  }
});

test("changing rice detail preserves the pattern and bounds the number of draws", () => {
  const body = new Group();
  const change = coat(body, core, sides, rows, true);
  assert.equal(body.children.length, 2);
  const [rice] = body.children;
  const matrices = rice.instanceMatrix.array.slice();
  const lowCount = rice.geometry.index.count;
  change(2);
  assert.ok(rice.geometry.index.count > lowCount);
  change(0, false);
  assert.equal(rice.visible, false);
  change(1);
  assert.equal(rice.visible, true);
  assert.deepEqual(rice.instanceMatrix.array, matrices);
});

test("rounded grain refinements preserve a bounded mobile geometry budget", () => {
  for (const giri of [false, true]) {
    const body = new Group();
    const change = coat(body, core, sides, rows, giri);
    const triangles = () => body.children.reduce(
      (sum, mesh) => sum + mesh.count * mesh.geometry.index.count / 3, 0);
    change(0);
    assert.ok(triangles() < 50000, "mobile rice layer remains under 50k triangles");
    const low = triangles();
    change(2);
    assert.ok(triangles() > low);
    assert.ok(triangles() < 260000, "studio detail remains bounded");
    change(0);
    assert.equal(triangles(), low);
  }
});
