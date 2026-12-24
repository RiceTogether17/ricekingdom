import test from "node:test";
import assert from "node:assert/strict";
import { create, step, active, guarded, exposed, currentThreat, captainClear, coins } from "./quest.js";
import { nextCard, CARDS } from "./cards.js";

// The same skilled player as chapter.test.js, reduced to what this test needs.
function play(onFrame, dt = 1 / 60) {
  const q = create({ chapter: true });
  let nextTap = 0;
  for (let i = 0; i < 240 / dt && q.hp && !q.won; i++) {
    const t = i * dt,
      u = { x: 0, z: 0 },
      threat = currentThreat(q);
    const dist = (e) => Math.hypot(e.x - q.x, e.z - q.z);
    const target = q.foes.filter((e) => e.hp && active(q, e)).sort((a, b) => dist(a) - dist(b))[0];
    if (!target) {
      if (q.x > 4.1) u.x = -1;
      else {
        u.z = -1;
        if (q.z < -3.6 && q.z > -12) u.x = -q.x;
        if (q.z < -12 && captainClear(q) && q.collected.size < 5) {
          const c = coins
            .filter((_, idx) => !q.collected.has(idx))
            .sort((a, b) => Math.hypot(a[0] - q.x, a[1] - q.z) - Math.hypot(b[0] - q.x, b[1] - q.z))[0];
          u.x = c[0] - q.x;
          u.z = c[1] - q.z;
        }
      }
    } else {
      const d = dist(target),
        dx = (target.x - q.x) / Math.max(d, 0.01),
        dz = (target.z - q.z) / Math.max(d, 0.01);
      if (d > (target.boss ? 2.4 : target.role === "captain" ? 2.1 : 1.85)) {
        u.x = dx;
        u.z = dz;
      }
      if (threat?.phase === "charge") {
        const jump = ["stomp", "quake", "captain"].includes(threat.pattern);
        if (jump && threat.time <= 0.3 && threat.time > 0.13) u.jump = true;
        if (!jump && threat.time <= 0.21 && threat.time > 0.1 && !q.dodgeCooldown) {
          u.dodge = true;
          u.x = u.z = 0;
        }
      }
      if (d < 3.1 && t >= nextTap) {
        if (
          (target.role === "shield" && !exposed(target) && target.phase !== "charge") ||
          ((target.role === "captain" || target.boss) && target.phase === "recover" && !exposed(target))
        )
          u.heavy = true;
        else if (!guarded(target) || (exposed(target) && target.time > 0.45)) u.attack = true;
        if (u.attack || u.heavy) nextTap = t + 0.27;
      }
    }
    step(q, u, dt, () => {});
    onFrame(q);
  }
  return q;
}

test("each big fight gets its name card once, in the order they are met", () => {
  const shown = new Set(),
    order = [];
  const q = play((q) => {
    const card = nextCard(q, shown);
    if (card) order.push(card);
  });
  assert.ok(q.won);
  assert.deepEqual(order, ["squad", "captain", "guardian", "rage"]);
  for (const key of order) assert.ok(CARDS[key].title && CARDS[key].line);
});

test("no card while walking the lantern path, and none after the bell", () => {
  const q = create({ chapter: true });
  const shown = new Set();
  assert.equal(nextCard(q, shown), null);
  q.won = true;
  q.foes[1].hp = 0;
  assert.equal(nextCard(q, shown), null);
});

test("a new attempt shows the cards again", () => {
  const first = new Set(),
    second = new Set();
  play((q) => nextCard(q, first));
  const again = [];
  play((q) => {
    const c = nextCard(q, second);
    if (c) again.push(c);
  });
  assert.equal(again[0], "squad");
});
