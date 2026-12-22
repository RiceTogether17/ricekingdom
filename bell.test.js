import test from "node:test";
import assert from "node:assert/strict";
import { strikerSwing, dropHeight, STRIKE, ENDING, BELL } from "./bell.js";
import { RIKU_TOP } from "./camera.js";

test("the striker draws back, meets the bell once and settles", () => {
  assert.equal(strikerSwing(0), 0);
  assert.ok(strikerSwing(0.45) > 0.5, "draws back first");
  assert.ok(strikerSwing(STRIKE) < 0, "touches the bell at the strike");
  let contact = 0;
  for (let e = 0; e <= ENDING; e += 1 / 120)
    if (strikerSwing(e) < -0.02 && strikerSwing(e - 1 / 120) >= -0.02) contact++;
  assert.equal(contact, 1);
  assert.ok(Math.abs(strikerSwing(ENDING)) < 0.01, "at rest when the panel opens");
});

test("the ending leaves time to hear and see the bell ring", () => {
  assert.ok(ENDING - STRIKE >= 2);
});

test("the bell drops into its frame and stays there", () => {
  assert.ok(dropHeight(0) > 4);
  for (let t = 0; t < 0.9; t += 0.05) assert.ok(dropHeight(t + 0.05) < dropHeight(t));
  for (let t = 1.25; t < 5; t += 0.25) assert.equal(dropHeight(t), 0);
});

test("Riku fits under the bell", () => {
  assert.ok(BELL.lip > RIKU_TOP + 0.1);
});
