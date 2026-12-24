import test from "node:test";
import assert from "node:assert/strict";
import { effects } from "./audio.js";
import { soundtrack, drums } from "./soundtrack.js";

// A stand-in for the browser's audio engine that records what is built and
// enforces the rules a real one throws on.
class Param {
  constructor(value = 0) {
    this.value = value;
    this.events = [];
  }
  setValueAtTime(v, t) {
    this.events.push(["set", v, t]);
  }
  exponentialRampToValueAtTime(v, t) {
    if (!(v > 0)) throw RangeError("exponential ramp to a value that is not above zero");
    this.events.push(["exp", v, t]);
  }
  linearRampToValueAtTime(v, t) {
    this.events.push(["lin", v, t]);
  }
  setTargetAtTime(v, t) {
    this.events.push(["target", v, t]);
  }
}
class Node {
  constructor(ctx, kind) {
    this.kind = kind;
    this.outputs = [];
    ctx.nodes.push(this);
  }
  connect(target) {
    this.outputs.push(target);
    return target.gain && target.kind === "param" ? undefined : target;
  }
}
class Fake {
  constructor() {
    this.currentTime = 1;
    this.sampleRate = 8000;
    this.nodes = [];
    this.destination = new Node(this, "destination");
  }
  createGain() {
    return Object.assign(new Node(this, "gain"), { gain: new Param(1) });
  }
  createOscillator() {
    return Object.assign(new Node(this, "osc"), {
      frequency: new Param(440),
      type: "sine",
      start(t = 0) {
        this.started = t;
      },
      stop(t) {
        this.stopped = t;
      },
    });
  }
  createBufferSource() {
    return Object.assign(new Node(this, "noise"), {
      start(t = 0) {
        this.started = t;
      },
      stop(t) {
        this.stopped = t;
      },
    });
  }
  createBiquadFilter() {
    return Object.assign(new Node(this, "filter"), { frequency: new Param(350), Q: new Param(1), type: "lowpass" });
  }
  createBuffer(channels, length) {
    const data = new Float32Array(length);
    return { getChannelData: () => data, length };
  }
}
const sources = (ctx) => ctx.nodes.filter((n) => n.kind === "osc" || n.kind === "noise");
// Follow connections from a node and report whether it reaches the target.
function reaches(node, target, seen = new Set()) {
  if (node === target) return true;
  if (seen.has(node)) return false;
  seen.add(node);
  return node.outputs.some((n) => reaches(n, target, seen));
}

test("every sound effect reaches the speakers and stops by itself", () => {
  for (const name of ["swing", "hit", "block", "hurt", "stomp", "dodge", "jump", "drum", "gong"]) {
    const ctx = new Fake(),
      out = ctx.createGain();
    const play = effects(ctx, out);
    const kinds = name === "swing" ? ["cut", "sweep", "finish", "heavy"] : [undefined];
    for (const kind of kinds) play[name](kind);
    const made = sources(ctx);
    assert.ok(made.length > 0, name);
    for (const s of made) {
      assert.ok(reaches(s, out), `${name} has a sound that goes nowhere`);
      assert.ok(s.stopped > s.started && s.stopped - ctx.currentTime < 4, `${name} does not stop within 4 seconds`);
    }
  }
});

test("each sword cut sounds different", () => {
  const sweeps = {};
  for (const kind of ["cut", "sweep", "finish", "heavy"]) {
    const ctx = new Fake();
    effects(ctx, ctx.createGain()).swing(kind);
    const filter = ctx.nodes.find((n) => n.kind === "filter");
    sweeps[kind] = filter.frequency.events.map((e) => e[1]).join(">");
  }
  assert.equal(new Set(Object.values(sweeps)).size, 4);
});

test("fights get drums, the shrine a slower beat, the village none", () => {
  assert.ok(drums.village.every((b) => !b));
  assert.ok(drums.combat.filter(Boolean).length > drums.shrine.filter(Boolean).length);
  const beats = (scene) => {
    const ctx = new Fake(),
      score = soundtrack(ctx);
    for (let i = 0; i < 400; i++) {
      score.tick("play", scene, false);
      ctx.currentTime += 0.05;
    }
    // A drum is an oscillator sliding down from over 60 Hz.
    return ctx.nodes.filter((n) => n.kind === "osc" && n.frequency.events[0]?.[1] > 60 && n.frequency.events.some((e) => e[0] === "exp")).length;
  };
  assert.equal(beats("village"), 0);
  assert.ok(beats("combat") > beats("shrine"));
  assert.ok(beats("shrine") > 0);
});

test("the night sounds start once, and muting silences the whole score", () => {
  const ctx = new Fake(),
    score = soundtrack(ctx);
  for (let i = 0; i < 200; i++) {
    score.tick("play", "village", false);
    ctx.currentTime += 0.05;
  }
  const loops = ctx.nodes.filter((n) => n.kind === "noise" && n.loop);
  assert.equal(loops.length, 1);
  const made = ctx.nodes.length;
  score.tick("play", "combat", true);
  ctx.currentTime += 1;
  score.tick("play", "combat", true);
  assert.equal(ctx.nodes.length, made, "nothing new is played while muted");
  const last = score.bus.gain.events.at(-1);
  assert.deepEqual([last[0], last[1]], ["target", 0]);
});
