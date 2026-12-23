// Touch movement for phones and tablets. A finger anywhere in the lower left of
// the screen becomes the centre of the move pad, so small hands do not have to
// find the pad first. Kept free of the game so it can be tested in Node.

// Turn a finger offset from the pad centre into a direction for Riku.
// Full speed is reached a little under a third of the pad's width out.
export function stickVector(dx, dy, size) {
  const n = Math.max(size * 0.31, Math.hypot(dx, dy));
  return { x: dx / n, z: dy / n };
}

// zone: the touch area. pad: the visible ring. knob: the thumb inside it.
// stick: { x, z, id } read by the game every frame.
export function touchStick({ zone, pad, knob, stick, frame }) {
  let centre = null,
    size = 0;
  const draw = () => {
    knob.style.transform =
      stick.id == null ? "none" : `translate(${stick.x * 65}%,${stick.z * 65}%)`;
  };
  function release() {
    stick.id = null;
    stick.x = stick.z = 0;
    centre = null;
    pad.classList.remove("held");
    pad.style.left = pad.style.top = pad.style.bottom = "";
    draw();
  }
  function aim(e) {
    const v = stickVector(e.clientX - centre.x, e.clientY - centre.y, size);
    stick.x = v.x;
    stick.z = v.z;
    draw();
  }
  zone.addEventListener("pointerdown", (e) => {
    if (stick.id != null) return;
    e.preventDefault?.();
    const rect = pad.getBoundingClientRect(),
      area = frame.getBoundingClientRect();
    size = rect.width;
    stick.id = e.pointerId;
    zone.setPointerCapture?.(e.pointerId);
    // A press on the pad itself keeps the pad where it is. Anywhere else, the pad comes to the finger.
    const onPad = Math.hypot(e.clientX - (rect.left + size / 2), e.clientY - (rect.top + rect.height / 2)) < size / 2;
    centre = onPad
      ? { x: rect.left + size / 2, y: rect.top + rect.height / 2 }
      : { x: e.clientX, y: e.clientY };
    if (!onPad) {
      pad.style.left = `${centre.x - area.left - size / 2}px`;
      pad.style.top = `${centre.y - area.top - rect.height / 2}px`;
      pad.style.bottom = "auto";
    }
    pad.classList.add("held");
    aim(e);
  });
  zone.addEventListener("pointermove", (e) => {
    if (e.pointerId === stick.id) aim(e);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    zone.addEventListener(type, (e) => {
      if (e.pointerId === stick.id) release();
    });
  return release;
}

// Jump and Slash fire on touch-down, which feels quicker than a click. A click
// from the keyboard or a switch device still works.
export function pressButton(button, act) {
  button.addEventListener("pointerdown", (e) => {
    e.preventDefault?.();
    act();
  });
  button.addEventListener("click", (e) => {
    if (!e.detail) act();
  });
}

// A short release is a light cut; holding for 450 ms is a charged cut.
// Capture the initiating pointer so dragging off the button still releases,
// but cancel on lost capture, rotation or pause without firing a phantom cut.
export const CHARGE_MS = 450;
export function holdButton(button, act, show = () => {}, now = () => performance.now()) {
  let id = null, start = 0;
  const cancel = () => { id = null; show(false); };
  button.addEventListener("pointerdown", e => {
    if (id != null || e.button > 0) return;
    e.preventDefault?.(); id = e.pointerId; start = now();
    button.setPointerCapture?.(id); show(true);
  });
  button.addEventListener("pointerup", e => {
    if (e.pointerId !== id) return;
    e.preventDefault?.();
    const heavy = now() - start >= CHARGE_MS;
    cancel(); act(heavy);
  });
  for (const type of ["pointercancel", "lostpointercapture"])
    button.addEventListener(type, e => { if (e.pointerId === id) cancel(); });
  button.addEventListener("click", e => { if (!e.detail) act(false); });
  return cancel;
}
