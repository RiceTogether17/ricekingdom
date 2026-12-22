import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { create, coins } from "./quest.js";
import { followCamera, duelWeight, RIKU_TOP, DINO_HEAD } from "./camera.js";
import { ropes, ropePoint, ropeShown } from "./festival.js";

const screens = [
  { name: "laptop", aspect: 1.6, portrait: false },
  { name: "wide phone", aspect: 2.16, portrait: false },
  { name: "tall phone", aspect: 0.46, portrait: true },
];
const options = (portrait) => ({
  portrait,
  pick: (low, mid) => mid,
  reveal: 0,
  ending: 0,
  impact: 0,
  time: 0,
});
function settle(q, s, frames = 150) {
  const cam = new T.PerspectiveCamera(s.portrait ? 56 : 46, s.aspect, 0.1, 145);
  let f = null;
  for (let i = 0; i < frames; i++) f = followCamera(f, cam, q, 1 / 60, options(s.portrait));
  cam.updateMatrixWorld();
  return cam;
}
const project = (cam, x, y, z) => new T.Vector3(x, y, z).project(cam);

test("the little dino and its red ring stay in view above Riku's head", () => {
  for (const s of screens)
    for (const gap of [1.25, 1.8, 2.5, 3.2])
      for (const side of [-0.6, 0, 0.6]) {
        const q = create();
        const dino = q.foes[0];
        dino.x = side;
        dino.z = -0.5;
        q.x = side;
        q.z = dino.z + gap;
        assert.ok(duelWeight(q) > 0.99);
        const cam = settle(q, s);
        const top = project(cam, q.x, RIKU_TOP, q.z).y;
        const head = project(cam, dino.x, DINO_HEAD, dino.z).y;
        const ring = project(cam, dino.x, 0, dino.z - 3.2).y;
        const where = `${s.name}, gap ${gap}, x ${side}`;
        assert.ok(head > top + 0.02, `dino hidden behind Riku: ${where}`);
        assert.ok(ring > top + 0.02, `red ring hidden behind Riku: ${where}`);
        assert.ok(ring < 0.8, `red ring under the top bar: ${where}`);
      }
});

test("the camera settles back to the usual view after the dino is beaten", () => {
  const near = create();
  near.z = 1.5;
  const beaten = create();
  beaten.z = 1.5;
  beaten.foes[0].hp = 0;
  const away = create();
  away.z = 8;
  for (const s of screens) {
    assert.ok(Math.abs(settle(beaten, s).position.y - settle(away, s).position.y) < 0.01);
    assert.ok(settle(near, s).position.y > settle(beaten, s).position.y + 0.5);
  }
});

test("no lantern rope crosses the view close to the camera", () => {
  const problems = new Set();
  for (const s of screens)
    for (let z = 10; z >= -26; z -= 0.5) {
      const q = create();
      q.z = z;
      if (z < -15.9) {
        for (let i = 0; i < 5; i++) q.collected.add(i);
        q.foes[0].hp = 0;
        q.foes[1].z = Math.max(-26, z - 2.5);
      }
      if (z < -4.5 && z > -15.9) q.foes[0].hp = 0;
      const cam = settle(q, s, 90);
      for (const rope of ropes)
        if (ropeShown(rope[0], cam.position))
        for (let u = -1; u <= 1; u += 0.02) {
          const p = ropePoint(rope, u);
          const d = p.distanceTo(cam.position);
          const v = p.clone().project(cam);
          const seen = Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1;
          if (seen && d < 3) problems.add(`rope at z ${rope[0]} (${s.name}, Riku at z ${z})`);
        }
    }
  assert.deepEqual([...problems], []);
});

test("every grain sits on the lane the camera follows", () => {
  for (const [x] of coins) assert.ok(Math.abs(x) < 3.64);
});

test("the ending shot shows both Riku and the bell", async () => {
  const { BELL } = await import("./bell.js");
  for (const s of screens)
    for (const x of [-0.8, 0, 0.8]) {
      const q = create();
      for (let i = 0; i < 5; i++) q.collected.add(i);
      q.foes[0].hp = q.foes[1].hp = 0;
      q.x = x;
      q.z = -26 + Math.sqrt(1.6 ** 2 - x * x);
      const cam = new T.PerspectiveCamera(s.portrait ? 56 : 46, s.aspect, 0.1, 145);
      let f = null;
      for (let i = 0; i < 200; i++)
        f = followCamera(f, cam, q, 1 / 60, { ...options(s.portrait), ending: i / 60 });
      cam.updateMatrixWorld();
      const inside = (v) => Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95 && v.z < 1;
      const where = `${s.name}, Riku at x ${x}`;
      for (const y of [0.05, 1.8]) assert.ok(inside(project(cam, q.x, y, q.z)), `Riku cut off: ${where}`);
      for (const y of [BELL.lip, BELL.crown]) assert.ok(inside(project(cam, BELL.x, y, BELL.z)), `bell cut off: ${where}`);
      // The middle of the bell is not covered by Riku.
      const bell = project(cam, BELL.x, (BELL.lip + BELL.crown) / 2, BELL.z);
      const left = project(cam, q.x - 0.85, 1, q.z),
        right = project(cam, q.x + 0.85, 1, q.z),
        top = project(cam, q.x, 1.8, q.z);
      const covered =
        bell.x > Math.min(left.x, right.x) && bell.x < Math.max(left.x, right.x) && bell.y < top.y;
      assert.ok(!covered, `Riku stands in front of the bell: ${where}`);
    }
});
