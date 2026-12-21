export const coins = [
  [0, 6],
  [-1.7, 4],
  [0.92, 2],
  [0, -2],
  [0, -6],
  [0, -9],
  [-1.6, -12],
  [1.7, -14],
];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const enemy = (z, hp) => ({
  x: 0,
  z,
  home: z,
  hp,
  max: hp,
  phase: "idle",
  time: 0,
  flash: 0,
});
export function create() {
  return {
    x: 0,
    y: 0,
    z: 8,
    vy: 0,
    angle: 0,
    hp: 5,
    inv: 0,
    swing: 0,
    walk: 0,
    collected: new Set(),
    foes: [enemy(-0.5, 2), enemy(-22, 5)],
    won: false,
    tip: "",
    tipTime: 0,
  };
}
export const open = (q) => q.collected.size >= 5 && !q.foes[0].hp;
export function grainCount(q) {
  const n = q.collected.size;
  return open(q) ? `◆ ${n}/8 bonus` : `◆ ${Math.min(5, n)}/5`;
}
export function goal(q) {
  if (q.foes[1].hp === 0) return "Ring the bell";
  if (!q.foes[0].hp)
    return open(q) ? "Beat the big dino" : "Find 5 grains";
  return q.z > 3 ? "Find 5 grains" : "Hit the little dino twice";
}
export function step(q, input, dt, emit) {
  if (!q.hp || q.won) return;
  const tell = (msg) => {
    q.tip = msg;
    q.tipTime = 2.3;
  };
  for (const k of ["tipTime", "inv", "swing"]) q[k] = Math.max(0, q[k] - dt);
  let { x, z } = input;
  const speed = Math.hypot(x, z);
  if (speed > 0.08) {
    x /= Math.max(speed, 1);
    z /= Math.max(speed, 1);
    q.angle = Math.atan2(x, z);
    q.walk += dt * 12;
    q.z = clamp(q.z + z * dt * 5.55, open(q) ? -27 : -15.9, 10.4);
    const limit = q.z < -4.48 && q.z > -11.52 ? 1.74 : 4.68;
    if (limit < 2 && Math.abs(q.x) > 1.74) {
      q.z = q.z > -8 ? -4.48 : -11.52;
    }
    const edge = q.z < -4.48 && q.z > -11.52 ? 1.74 : 4.68;
    q.x = clamp(q.x + x * dt * 5.55, -edge, edge);
  }
  if (input.jump && q.y === 0) {
    q.vy = 7.5;
    emit("jump", q);
  }
  q.vy -= 19 * dt;
  q.y = Math.max(0, q.y + q.vy * dt);
  if (!q.y) q.vy = 0;
  if (distance(q, { x: 2, z: 6.4 }) < 1.63)
    tell("Giri  •  Jump over the red ring!");
  coins.forEach(([cx, cz], i) => {
    if (!q.collected.has(i) && Math.hypot(q.x - cx, q.z - cz) < 1.16) {
      q.collected.add(i);
      emit("coin", { x: cx, z: cz });
      if (q.collected.size === 5)
        tell(
          q.foes[0].hp
            ? "Beat the little dino to open the gate!"
            : "You got 5! Go to the gate.",
        );
    }
  });
  if (q.z <= -15.8 && !open(q))
    tell(
      q.foes[0].hp
        ? "Go back and beat the little dino!"
        : "Find five grains to open the gate.",
    );
  const attack = input.attack && !q.swing;
  if (attack) {
    q.swing = 0.39;
    emit("swing", q);
  }
  for (const e of q.foes) {
    if (e.hp <= 0) continue;
    const boss = e.max === 5;
    const d = distance(q, e),
      reach = boss ? 3.07 : 2.44;
    e.flash = Math.max(0, e.flash - dt);
    if (attack && d < reach) {
      q.angle = Math.atan2(e.x - q.x, e.z - q.z);
      e.hp--;
      e.flash = 0.21;
      emit("hit", e);
      if (!e.hp) {
        tell(boss ? "The bell is free!" : "Cross the red bridge!");
        continue;
      }
    }
    e.time -= dt;
    const active = boss ? q.z < -16.02 : q.z < 4.6 && q.z > -4.5;
    if (!active) {
      e.phase = "idle";
      e.x = 0;
      e.z = e.home;
      continue;
    }
    const radius = boss ? 4.5 : 3.2;
    // Keep the two silhouettes apart, including when Riku runs straight at a foe.
    const separation = boss ? 1.94 : 1.21;
    if (d < separation && q.y < 1.18) {
      const nx = d ? (q.x - e.x) / d : 0,
        nz = d ? (q.z - e.z) / d : 1;
      q.x = clamp(e.x + nx * separation, -4.68, 4.68);
      q.z = clamp(
        e.z + nz * separation,
        boss ? -27 : -4.45,
        boss ? -16.05 : 4.59,
      );
    }
    if (e.phase === "idle") {
      if (d < reach + 0.8) {
        e.phase = "charge";
        e.time = boss ? 0.88 : 1.16;
        emit("warn", e);
      } else {
        e.x += ((q.x - e.x) / d) * dt * 2.55;
        e.z += ((q.z - e.z) / d) * dt * 2.55;
      }
    } else if (e.phase === "charge" && e.time <= 0) {
      e.phase = "recover";
      e.time = 0.91;
      emit("stomp", e);
      if (d < radius && q.y < 0.42 && !q.inv) {
        q.hp--;
        q.inv = 1.24;
        emit("hurt", q);
        tell("Jump over the red ring!");
      }
    } else if (e.phase === "recover" && e.time <= 0) e.phase = "idle";
  }
  if (q.hp && !q.foes[1].hp && Math.hypot(q.x, q.z + 26) < 1.65) {
    q.won = true;
    emit("win", q);
  }
}
