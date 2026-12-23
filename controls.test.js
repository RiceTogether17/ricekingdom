import test from "node:test";
import assert from "node:assert/strict";
import { stickVector, touchStick, pressButton, holdButton } from "./controls.js";

class Fake extends EventTarget {
  constructor(rect = { left: 0, top: 0, width: 0, height: 0 }) {
    super();
    this.rect = rect;
    this.style = {};
    const names = new Set();
    this.classList = { add: (n) => names.add(n), remove: (n) => names.delete(n), has: (n) => names.has(n) };
    this.captured = null;
  }
  getBoundingClientRect() {
    return this.rect;
  }
  setPointerCapture(id) {
    this.captured = id;
  }
}
const touch = (type, id, x, y) =>
  Object.assign(new Event(type), { pointerId: id, clientX: x, clientY: y, detail: 1 });

function setup() {
  // A 120px pad, 40px from the left and bottom of an 800x400 landscape phone.
  const frame = new Fake({ left: 0, top: 0, width: 800, height: 400 });
  const pad = new Fake({ left: 40, top: 240, width: 120, height: 120 });
  const zone = new Fake({ left: 0, top: 128, width: 352, height: 272 });
  const knob = new Fake();
  const stick = { x: 0, z: 0, id: null };
  const release = touchStick({ zone, pad, knob, stick, frame });
  return { frame, pad, zone, knob, stick, release };
}

test("the stick gives full speed a little under a third of the pad out", () => {
  assert.deepEqual(stickVector(0, 0, 120), { x: 0, z: 0 });
  const half = stickVector(18.6, 0, 120);
  assert.ok(Math.abs(half.x - 0.5) < 1e-9);
  const far = stickVector(0, -500, 120);
  assert.ok(Math.abs(far.z + 1) < 1e-9);
  const corner = stickVector(80, 80, 120);
  assert.ok(Math.abs(Math.hypot(corner.x, corner.z) - 1) < 1e-9);
});

test("pressing on the pad and dragging up moves Riku forward", () => {
  const { zone, stick, knob } = setup();
  zone.dispatchEvent(touch("pointerdown", 7, 100, 300));
  assert.equal(stick.id, 7);
  assert.equal(zone.captured, 7);
  zone.dispatchEvent(touch("pointermove", 7, 100, 240));
  assert.ok(stick.z < -0.99 && Math.abs(stick.x) < 1e-9);
  assert.match(knob.style.transform, /translate/);
  zone.dispatchEvent(touch("pointerup", 7, 100, 240));
  assert.deepEqual([stick.x, stick.z, stick.id], [0, 0, null]);
  assert.equal(knob.style.transform, "none");
});

test("a touch away from the pad brings the pad to the finger", () => {
  const { zone, pad, stick } = setup();
  zone.dispatchEvent(touch("pointerdown", 1, 250, 200));
  assert.equal(pad.style.left, "190px");
  assert.equal(pad.style.top, "140px");
  assert.ok(pad.classList.has("held"));
  assert.deepEqual([stick.x, stick.z], [0, 0]);
  zone.dispatchEvent(touch("pointermove", 1, 290, 200));
  assert.ok(stick.x > 0.99);
  zone.dispatchEvent(touch("pointercancel", 1, 290, 200));
  assert.equal(pad.style.left, "");
  assert.ok(!pad.classList.has("held"));
  assert.equal(stick.x, 0);
});

test("a second finger does not take over the stick", () => {
  const { zone, stick } = setup();
  zone.dispatchEvent(touch("pointerdown", 1, 100, 300));
  zone.dispatchEvent(touch("pointermove", 1, 160, 300));
  zone.dispatchEvent(touch("pointerdown", 2, 60, 300));
  zone.dispatchEvent(touch("pointermove", 2, 60, 200));
  assert.equal(stick.id, 1);
  assert.ok(stick.x > 0.99 && Math.abs(stick.z) < 1e-9);
  zone.dispatchEvent(touch("pointerup", 2, 60, 200));
  assert.equal(stick.id, 1);
});

test("losing the touch, or pausing the game, lets go of the stick", () => {
  const { zone, stick, release } = setup();
  zone.dispatchEvent(touch("pointerdown", 3, 100, 300));
  zone.dispatchEvent(touch("pointermove", 3, 100, 200));
  zone.dispatchEvent(touch("lostpointercapture", 3, 100, 200));
  assert.equal(stick.id, null);
  zone.dispatchEvent(touch("pointerdown", 4, 100, 300));
  zone.dispatchEvent(touch("pointermove", 4, 100, 200));
  release();
  assert.deepEqual([stick.x, stick.z, stick.id], [0, 0, null]);
});

test("Jump and Slash act once per tap, and still work from the keyboard", () => {
  const button = new Fake();
  let presses = 0;
  pressButton(button, () => presses++);
  button.dispatchEvent(touch("pointerdown", 9, 0, 0));
  button.dispatchEvent(Object.assign(new Event("click"), { detail: 1 }));
  assert.equal(presses, 1);
  button.dispatchEvent(Object.assign(new Event("click"), { detail: 0 }));
  assert.equal(presses, 2);
});

test("Slash distinguishes taps and charged holds and never fires a cancelled press",()=>{
  const b=new Fake(), hits=[];let t=0;
  const cancel=holdButton(b,h=>hits.push(h),()=>{},()=>t);
  b.dispatchEvent(touch("pointerdown",1,0,0)); t=100; b.dispatchEvent(touch("pointerup",1,0,0));
  t=200; b.dispatchEvent(touch("pointerdown",2,0,0)); t=680; b.dispatchEvent(touch("pointerup",2,0,0));
  t=700; b.dispatchEvent(touch("pointerdown",3,0,0)); cancel(); t=1500; b.dispatchEvent(touch("pointerup",3,0,0));
  b.dispatchEvent(touch("pointerdown",4,0,0)); b.dispatchEvent(touch("pointercancel",4,0,0));
  b.dispatchEvent(Object.assign(new Event("click"),{detail:0})); assert.deepEqual(hits,[false,true,false]);
});
