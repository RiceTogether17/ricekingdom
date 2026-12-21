import * as T from "three";
import { poseHero } from "./heroes.js";
import { poseDino } from "./dinosaurs.js";
import { group, mesh, tube, pi } from "./models.js";
import { glowMap } from "./atmosphere.js";

// Show the actual gameplay rigs under fixed studio lighting. Return them to
// the village when leaving so we never allocate a second set of meshes.
export function gallery(actors, scene, present) {
  const stage = new T.Scene(),
    cam = new T.PerspectiveCamera(31, 1, 0.05, 40);
  const turntable = group(stage);
  const el = (id) => document.getElementById(id);
  const panel = el("gallery");
  const names = ["Riku", "Giri", "Village Dino", "Shrine Guardian"];
  const sun = new T.DirectionalLight(0xffe0bc, 2.2);
  sun.position.set(-3, 4, 4);
  const rim = new T.DirectionalLight(0x94dfff, 4.5);
  rim.position.set(2, 3, -3);
  stage.add(sun, rim, new T.HemisphereLight(0xc0ddff, 0xffc59e, 1.12));
  const bg = document.createElement("canvas");
  bg.width = bg.height = 256;
  const c = bg.getContext("2d"),
    gradient = c.createRadialGradient(133, 105, 9, 128, 128, 167);
  gradient.addColorStop(0, "#52605e");
  gradient.addColorStop(0.56, "#20323e");
  gradient.addColorStop(1, "#090c17");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 256, 256);
  stage.background = new T.CanvasTexture(bg);
  stage.background.colorSpace = T.SRGBColorSpace;
  tube(stage, 0x1e2029, 0, -0.125, 0, 1.43, 0.235, 1.485, 96);
  tube(stage, 0xdfa644, 0, -0.052, 0, 1.45, 0.015, 1.45, 96);
  const shade = mesh(
    stage,
    new T.PlaneGeometry(2.8, 2.3),
    new T.MeshBasicMaterial({
      map: glowMap(),
      color: 0x020205,
      transparent: true,
    }),
    0,
    0.001,
    0,
  );
  shade.rotation.x = -pi / 2;
  let index = 0,
    start = null,
    yaw = 0,
    tilt = 0;
  function detach() {
    const root = actors[index].root;
    scene.add(root);
  }
  function show(i) {
    if (turntable.children.length) detach();
    index = (i + actors.length) % actors.length;
    el("castName").textContent = names[index];
    const root = actors[index].root;
    turntable.add(root);
    root.visible = true;
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    turntable.scale.setScalar([1, 0.956, 1.16, 0.495][index]);
    yaw = -0.29;
    tilt = 0.12;
  }
  panel.onpointerdown = (e) => {
    if (e.target.closest("button")) return;
    start = { x: e.clientX, y: e.clientY, yaw, tilt, id: e.pointerId };
    panel.setPointerCapture(e.pointerId);
  };
  panel.onpointermove = (e) => {
    if (start?.id !== e.pointerId) return;
    yaw = start.yaw + (e.clientX - start.x) * 0.014;
    tilt = T.MathUtils.clamp(
      start.tilt + (e.clientY - start.y) * 0.006,
      0,
      0.66,
    );
  };
  panel.onlostpointercapture = () => (start = null);
  el("prevCast").onclick = () => show(index - 1);
  el("nextCast").onclick = () => show(index + 1);
  return {
    open() {
      panel.hidden = false;
      show(0);
    },
    close() {
      detach();
      start = null;
      panel.hidden = true;
    },
    key(code) {
      if (code === "ArrowLeft") show(index - 1);
      if (code === "ArrowRight") show(index + 1);
    },
    draw(t, dt) {
      const actor = actors[index];
      turntable.rotation.y = yaw;
      if (index < 2) {
        poseHero(actor, index ? null : { walk: 0, y: 0, swing: 0 }, t, dt);
        actor.blade.visible = false;
      } else {
        poseDino(
          actor,
          {
            x: 0,
            z: 0,
            phase: Math.sin(t * 1.4) > 0.62 ? "charge" : "idle",
            flash: 0,
          },
          t,
          dt,
        );
      }
      cam.aspect = innerWidth / innerHeight;
      const distance = Math.max(5.25, 4.8 / cam.aspect);
      cam.position.set(
        0,
        0.872 + distance * Math.sin(tilt),
        distance * Math.cos(tilt),
      );
      cam.lookAt(0, 0.872, 0);
      cam.updateProjectionMatrix();
      present(stage,cam,t,distance);
    },
  };
}
