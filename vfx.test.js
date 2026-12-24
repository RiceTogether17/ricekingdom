import test from "node:test";
import assert from "node:assert/strict";
import { BRAZIERS } from "./layout.js";

test("braziers stand in the shrine court corners, outside where anyone walks", () => {
  for (const [x, z] of BRAZIERS) {
    assert.ok(Math.abs(x) > 4.68 + 0.4, "clear of Riku's walkable edge");
    assert.ok(Math.abs(x) < 5.95 - 0.3, "on the court paving");
    assert.ok(z < -16.1 && z > -27.6, "inside the court");
  }
});
