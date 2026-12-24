import * as T from "three";
import { poseHero } from "./heroes.js";
import { poseDino } from "./dinosaurs.js";
import { group, mesh, tube, pi } from "./models.js";

// Show the actual gameplay rigs under fixed studio lighting. Return them to
// the village when leaving so we never allocate a second set of meshes.
export function gallery(actors, scene, present, hdr=true) {
  const stage = new T.Scene(),
    cam = new T.PerspectiveCamera(31, 1, 0.05, 40);
  const turntable = group(stage);
  const el = (id) => document.getElementById(id);
  const panel = el("gallery");
  const names = ["Riku", "Giri", "Little Dino", "Big Dino"];
  const sun = new T.DirectionalLight(0xfff0e5, 1.75);
  sun.position.set(-3, 4, 4);
  const rim = new T.DirectionalLight(0xfff1e8, 1.40);
  rim.position.set(2, 3, -3);
  stage.add(sun, rim, new T.HemisphereLight(0xfff6ed, 0xcdb8ac, .54));
  // Original studio softboxes in a tiny equirectangular lighting map.
  // High rice kernels now reflect broad highlights like the reference
  // photos, with no image fetch or fake baked highlight painted on them.
  const w=256,h=128,px=new Float32Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h,idx=(j*w+i)*4;
    const box=(x,y,a,b)=>Math.exp(-Math.pow((u-x)/a,8)-Math.pow((v-y)/b,8));
    const key=box(.59,.69,.070,.12)*5.5,rim=box(.11,.70,.043,.085)*3.7;
    const fill=box(.89,.53,.092,.12)*1.4;
    px[idx]=.15+key+rim*.82+fill;px[idx+1]=.12+key*.88+rim*.96+fill*.97;
    px[idx+2]=.10+key*.73+rim+fill*.94;px[idx+3]=1;
  }
  const studio=new T.DataTexture(px,w,h,T.RGBAFormat,T.FloatType);
  studio.mapping=T.EquirectangularReflectionMapping;studio.needsUpdate=true;
  if(hdr){stage.environment=studio;stage.environmentIntensity=.67;}
  stage.userData.studio=true;
  const bg = document.createElement("canvas");
  bg.width = bg.height = 256;
  const c = bg.getContext("2d"),
    gradient = c.createRadialGradient(133, 105, 9, 128, 128, 167);
  gradient.addColorStop(0, "#e8cfc1");
  gradient.addColorStop(0.56, "#ccbab4");
  gradient.addColorStop(1, "#a99594");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 256, 256);
  stage.background = new T.CanvasTexture(bg);
  stage.background.colorSpace = T.SRGBColorSpace;
  tube(stage, 0xb99e95, 0, -0.125, 0, 1.43, 0.235, 1.485, 96);
  tube(stage, 0xe0a661, 0, -0.052, 0, 1.45, 0.015, 1.45, 96);
  const contact = document.createElement("canvas");
  contact.width = contact.height = 128;
  const ctx = contact.getContext("2d");
  const falloff = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [stop, alpha] of [
    [0, 0.98],
    [0.41, 0.94],
    [0.58, 0.66],
    [0.74, 0.18],
    [1, 0],
  ])
    falloff.addColorStop(stop, "rgba(255,255,255," + alpha + ")");
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, 128, 128);
  const shade = mesh(
    stage,
    new T.PlaneGeometry(2.58, 1.92),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(contact),
      color: 0x291311,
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
    // Display both reference-derived rice balls at the same studio height,
    // independent of Giri’s smaller in-world presentation scale.
    turntable.scale.setScalar(index<2&&actors[index].integrated ? 1/root.scale.x : [1,0.956,1.16,0.495][index]);
    yaw = 0;
    tilt = 0.025;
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
        // A single close-up reference model is worth full geometry even in Low.
        if(actor.integrated)actor.detail(2);
        actor.blade.visible = false;
        if (actor.integrated) actor.gripBone.scale.setScalar(1);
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
      cam.fov = index < 2 ? 16 : 31;
      const distance =
        index < 2
          ? Math.max(9.2, 7.85 / cam.aspect)
          : Math.max(5.25, 4.8 / cam.aspect);
      cam.position.set(
        0,
        0.945 + distance * Math.sin(tilt),
        distance * Math.cos(tilt),
      );
      cam.lookAt(0, 0.945, 0);
      cam.updateProjectionMatrix();
      present(stage, cam, t, distance);
    },
  };
}
