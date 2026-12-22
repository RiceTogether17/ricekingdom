import {cinema} from "./cinema.js";
import {quality,levels,pick,detect,select,adapt,textures} from "./quality.js";
import { gallery } from "./gallery.js";
import { dino, poseDino } from "./dinosaurs.js";
import { hero, poseHero } from "./heroes.js";
import { loadRikuSculpt, loadGiriSculpt } from "./rikuSculpt.js";
import { lighting, glowMap } from "./atmosphere.js";
import * as T from "three";
import { group, tube, mesh, ball, box, pi, gold, dark, batch } from "./models.js";
import { village } from "./village.js";
import { create, goal, grainCount, step, coins, open, clamp } from "./quest.js";
const el = (id) => document.getElementById(id);
const canvas = el("view");
const progress=async value=>{el('progress').value=value;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}
async function launch(){
await progress(14)
const context = canvas.getContext("webgl2", { antialias: false, alpha: false });
if (!context) {
  el("loading").textContent = "Use a browser with WebGL 2.";
  throw Error("WebGL 2 unavailable");
}
detect(context);
const renderer = new T.WebGLRenderer({ canvas, context });
const present=cinema(renderer)
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(46, 1, 0.1, 145);
const illuminate = lighting(scene, renderer);
await progress(32);
const { petals, arch } = village(scene);
await progress(62);
const [bakedRiku,bakedGiri] = await Promise.all([loadRikuSculpt(),loadGiriSculpt()]);
const riku = hero(scene, false, bakedRiku),
  giri = hero(scene, true, bakedGiri),
  foes = [dino(scene, false), dino(scene, true)];
giri.root.position.set(2, 0, 6.4);
giri.root.rotation.y = -0.62;
giri.root.scale.setScalar(0.86);
function circle(color, alpha = 1) {
  return new T.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: alpha,
    depthWrite: false,
    side: T.DoubleSide,
  });
}
function ring(parent, c, r, w) {
  const m = mesh(parent, new T.RingGeometry(r - w, r, 64), c, 0, 0.076, 0);
  m.rotation.x = -pi / 2;
  return m;
}
function shadow(x, z, r) {
  const m = ring(
    scene,
    new T.MeshBasicMaterial({
      map: contactMap,
      color: 0x090409,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    }),
    r * 1.48,
    r * 1.48,
  );
  m.position.set(x, 0.062, z);
  m.scale.y = 0.71;
  return m;
}
const amber = new T.SpriteMaterial({
  map: glowMap(),
  color: 0xff800d,
  opacity: 0.7,
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
});
const contactMap = glowMap();
// Use a broad opaque core under the feet and a soft penumbra on the stones.
const contact=contactMap.image.getContext("2d")
const falloff=contact.createRadialGradient(64,64,0,64,64,64)
for(const [p,a] of [[0,1],[.46,.99],[.64,.66],[.81,.19],[1,0]])
  falloff.addColorStop(p,`rgba(255,255,255,${a})`)
contact.clearRect(0,0,128,128)
contact.fillStyle=falloff
contact.fillRect(0,0,128,128)
contactMap.needsUpdate=true
const giriShadow = shadow(2, 6.4, 0.79);
const shade = shadow(0, 8, 0.88);
const rings = foes.map((f, i) => {
  const g = group(scene),
    r = i ? 4.5 : 3.2;
  ring(g, circle(0xff4810, 0.26), r, r);
  ring(g, circle(0xff2626), r, 0.085);
  const inner = ring(g, circle(0xffe8a1), r, 0.12);
  return { g, inner, shadow: shadow(0, 0, i ? 1.48 : 0.72) };
});
// Three shared draws for all the turning grains.
const grainModel=new T.Group()
{
  const g=grainModel;
  // Echo the three rice kernels in the gate crest. Even at the edge of
  // the turn the reward stays legible, with a warm rim and a pearl core.
  const husk=new T.MeshStandardMaterial({color:0xff9009,metalness:.52,roughness:.25})
  for(const side of [-1,0,1]){
    const stalk=group(g,side*.162,side?-.042:.084,0)
    stalk.rotation.z=-side*.58
    const length=side?.18:.221
    ball(stalk,husk,0,0,0,.087,length,.089)
    ball(stalk,0xffef9a,0,.015,.041,.064,length*.84,.064)
  }
  mesh(g,new T.OctahedronGeometry(.056),0xfff9dc,.23,.24,.025).scale.y=1.78
  batch(g)
}
const grainParts=grainModel.children.map(o=>{
  const m=new T.InstancedMesh(o.geometry,o.material,coins.length)
  m.frustumCulled=false
  scene.add(m)
  return m
})
const grains=coins.map(([x,z])=>{
  const g=group(scene,x,1,z)
  const light = new T.Sprite(amber);
  light.scale.setScalar(2.43);
  g.add(light);
  return g;
});
const bell = group(scene, 0, 1.6, -26);
tube(bell, gold, 0, 0.02, 0, 0.34, 0.76, 0.57);
ball(bell, gold, 0, 0.37, 0, 0.347, 0.24, 0.347);
tube(bell, 0xffdc33, 0, -0.37, 0, 0.592, 0.11);
ball(bell, dark, 0, -0.51, 0, 0.168);
for(const g of [...grainParts,bell]){
  g.traverse(o=>{
    if(!o.material?.emissive)return
    o.material=o.material.clone()
    o.material.emissive.copy(o.material.color).multiplyScalar(g===bell?.48:.84)
  })
}
const gate = group(scene, 0, 0, -16.72);
for (let i = -5; i <= 5; i++) box(gate, 0x9e3320, i, 1.2, 0, 0.36, 2.4, 0.29);
for (let i of [0.58, 1.96]) box(gate, 0x572731, 0, i, 0, 11, 0.27, 0.38);
batch(gate);
const sparkMaterial = new T.MeshBasicMaterial({ color: 0xffdf85 });
const sparks = Array.from({ length: 32 }, () => {
  const m = new T.Object3D();
  m.visible = false;
  return m;
});
const embers=new T.InstancedMesh(new T.OctahedronGeometry(1),sparkMaterial,sparks.length)
embers.frustumCulled=false
scene.add(embers)
let impact = 0, hold=0, ending=0, reveal=0, seen=false;
const dustCloud=Array.from({length:10},()=>{
 const puff=new T.Sprite(new T.SpriteMaterial({map:amber.map,color:0xc69b72,transparent:true,depthWrite:false}))
 scene.add(puff)
 puff.visible=false
 return puff
})
function puffAt(pos){
 dustCloud.forEach((p,i)=>{
   p.position.set(pos.x+.58*Math.cos(i*2.4),.13,pos.z+.58*Math.sin(i*2.4))
   p.visible=i<pick(3,6,10)
   p.userData.life=.42
 })
}
let seed = 0,
  ac,
  muted = false,
  mode = "title",
  q = create(),
  time = 0,
  previous = performance.now(),
  portrait;
const keys = new Set(),
  stick = { x: 0, z: 0 };
let jump = false,
  slash = false;
function emit(type, pos) {
  if (type === "hit" || type === "win") impact = 1;
  if(type==="hit"||type==="hurt")hold=pick(.06,.07,.08)
  if(type==="stomp"||type==="hit")puffAt(pos)
  const notes = {
    jump: [370, 540],
    coin: [784, 1175],
    swing: [240, 100],
    warn: [147],
    hit: [108, 73],
    hurt: [190, 135, 105],
    stomp: [72],
    win: [523, 659, 784, 1046, 1318],
  };
  if (ac && !muted)
    notes[type].forEach((hz, i) => {
      const o = ac.createOscillator(),
        v = ac.createGain(),
        at = ac.currentTime + i * 0.083;
      o.type = hz < 300 ? "triangle" : "sine";
      o.frequency.value = hz;
      v.gain.setValueAtTime(0.001, at);
      v.gain.exponentialRampToValueAtTime(0.112, at + 0.012);
      v.gain.exponentialRampToValueAtTime(0.001, at + 0.245);
      o.connect(v).connect(ac.destination);
      o.start(at);
      o.stop(at + 0.25);
    });
  if (["coin", "hit", "stomp", "win"].includes(type))
    for (let i = 0; i < pick(7,12,16); i++) {
      const p = sparks[seed++ % sparks.length];
      p.visible = true;
      p.scale.set(0.025, 0.125, 0.025);
      p.rotation.z = i * 2.4;
      p.position.set(pos.x, type === "stomp" ? 0.16 : 1, pos.z);
      p.userData = {
        life: 0.52,
        dx: Math.sin(i * 2.4) * 2.4,
        dz: Math.cos(i * 2.4) * 2.4,
        dy: 2 + (i % 4),
      };
    }
}
let applied=-1
function resize() {
 if(applied!==quality.tier){
 applied=quality.tier
 textures(scene)
 el("settings").options[0].textContent="Auto · "+levels[applied]
 }
  cam.aspect = innerWidth / innerHeight;
  portrait = cam.aspect < 1;
  cam.fov = portrait ? 56 : 46;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(
    quality.scale *
      Math.min(
        1.6,
        devicePixelRatio,
        Math.sqrt(pick(quality.software?220000:520000,950000,1600000) / (innerWidth * innerHeight)),
      ),
  );
  renderer.setSize(innerWidth, innerHeight, false);
}
await progress(78)
el("settings").onchange=e=>{select(e.target.value,context);resize()}
resize();
addEventListener("resize", () => {
  resize();
  if(!document.hidden)draw(0);
});
function resetInput() {
  keys.clear();
  jump = slash = false;
  stick.x = stick.z = 0;
  stick.id = null;
  el("stick").style.transform = "none";
}
const cast = gallery([riku, giri, ...foes], scene, present);
el("meet").onclick = () => {
  screen("cast");
  cast.open();
};
el("backCast").onclick = () => {
  cast.close();
  screen("title");
  el("meet").focus();
};
function screen(to) {
  resetInput();
  mode = to;
  el("cover").hidden = to !== "title";
  el("hud").hidden = to !== "play";
  el("panel").hidden = to === "title" || to === "play" || to === "cast";
  if (to === "pause" || to === "lost" || to === "won") {
    el("title").textContent = {
      pause: "Paused",
      lost: "Try again",
      won: "The bell rings again!",
    }[to];
    el("next").textContent = to === "pause" ? "Keep going" : "Play again";
    el("copy").textContent =
      to === "won"
        ? "Giri and the village are safe. You found " +
          q.collected.size +
          " of 8 golden grains."
        : "Get 5 grains. Beat both dinos. Jump over the red ring. Ring the bell!";
  }
}
function begin() {
  if (!ac && window.AudioContext) ac = new AudioContext();
  ac?.resume();
  if (mode !== "pause") {
    q = create();
    follow=null;hold=ending=reveal=impact=0;seen=false;dustCloud.forEach(p=>p.visible=false);

    for (const p of sparks) p.visible = false;
  }
  screen("play");
}
el("start").onclick = el("next").onclick = begin;
el("home").onclick = () => {
  q = create();
  screen("title");
};
el("sound").onclick = () => {
  muted = !muted;
  el("sound").textContent = muted ? "×" : "♫";
  el("sound").setAttribute("aria-pressed", String(muted));
};
el("pause").onclick = () => screen("pause");
addEventListener("blur", () => {
  if (mode === "play") screen("pause");
});
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (mode === "cast") {
    if (e.code === "Escape") el("backCast").click();
    else cast.key(e.code);
    return;
  }
  if (e.code === "Escape") {
    if (mode === "play") screen("pause");
    else if (mode === "pause") begin();
    return;
  }
  if (mode !== "play") return;
  if (e.code === "Space") {
    e.preventDefault();
    jump = true;
  }
  if (e.code === "KeyJ" || e.code === "KeyX") slash = true;
  keys.add(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code));
el("talk").onclick = () => {
  screen("pause");
  el("title").textContent = "Giri’s tip";
  el("copy").textContent =
    "Get close to a dino. Tap Slash. Jump over the red ring!";
};
el("jump").onpointerdown = () => (jump = true);
el("jump").onclick = (e) => {
  if (!e.detail) jump = true;
};
el("slash").onpointerdown = () => (slash = true);
el("slash").onclick = (e) => {
  if (!e.detail) slash = true;
};
const pad = el("pad");
function drag(e) {
  if (e.pointerId !== stick.id) return;
  const r = pad.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    z = e.clientY - r.top - r.height / 2;
  const n = Math.max(r.width * 0.31, Math.hypot(x, z));
  stick.x = x / n;
  stick.z = z / n;
  el("stick").style.transform =
    "translate(" + stick.x * 65 + "%," + stick.z * 65 + "%)";
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  stick.id = e.pointerId;
  drag(e);
};
pad.onpointermove = drag;
pad.onlostpointercapture = (e) => {
  if (stick.id === e.pointerId) {
    stick.id = null;
    stick.x = stick.z = 0;
    el("stick").style.transform = "none";
  }
};
function update(dt) {
  const held = (a, b) => Number(keys.has(a) || keys.has(b));
  const input = {
    x: stick.x + held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
    z: stick.z + held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp"),
    jump,
    attack: slash,
  };
  while (dt > 0) {
    const h = Math.min(dt, 1 / 90);
    step(q, input, h, emit);
    input.attack = input.jump = false;
    dt -= h;
  }
  jump = slash = false;
  if (q.won || !q.hp) {
    if(q.won){mode="ending";resetInput();el("hud").hidden=true}
    else screen("lost");
    return;
  }
  if(!seen && q.z < -15.9 && open(q)){
    seen=true
    reveal=1
  }
  el("talk").hidden = Math.hypot(q.x - 2, q.z - 6.4) > 2.7;
  el("life").textContent = "♥".repeat(q.hp);
  el("count").textContent = grainCount(q);
  el("goal").textContent = goal(q);
  const active = q.foes.find((e) => e.hp && e.phase !== "idle");
  el("enemy").hidden = !active;
  if (active) el("health").style.width = (100 * active.hp) / active.max + "%";
  el("tip").hidden = q.tipTime <= 0 && active?.phase !== "charge";
  el("tip").classList.toggle("danger", !!active);
  el("tip").textContent = active?.phase === "charge" ? "Red ring! Jump!" : q.tip;
}
let follow=null
function chase(dt){
  const boss=q.foes[1]
  // Start easing out on the approach so the whole red ring stays in view.
  const arena=boss.hp && open(q) ? T.MathUtils.smoothstep(-q.z,13.5,18) : 0
  if(!follow) follow={x:q.x,z:q.z,vx:0,vz:0,wide:arena}
  const f=follow, damp=T.MathUtils.damp
  const speed=Math.max(.001,dt)*5.55
  f.vx=damp(f.vx,clamp((q.x-f.x)/speed,-1,1),6,dt)
  f.vz=damp(f.vz,clamp((q.z-f.z)/speed,-1,1),6,dt)
  f.x=q.x; f.z=q.z
  f.wide=damp(f.wide,arena,4,dt)
  const welcome=portrait ? .37*T.MathUtils.smoothstep(q.z,3,7):0
  const x=T.MathUtils.lerp(q.x,boss.x,.46*f.wide)+welcome
  const z=T.MathUtils.lerp(q.z,boss.z,.33*f.wide)
  const back=(portrait?8.35:5.76)+f.wide*(portrait?5.9:2.1)
  // House eaves end at |x|=4.377. Keep the camera and near plane inside the lane.
  const target=new T.Vector3(clamp(.84*x,-3.64,3.64),(portrait?4.45:3.16)+f.wide*3.3,z+back)
  if(!f.aim){
    cam.position.copy(target)
    f.aim=new T.Vector3(x,.94,z-2.48)
  }
  cam.position.lerp(target,1-Math.exp(-dt*pick(10,8,7)))
  const lead=pick(.55,.81,.94)*(1-f.wide)
  target.set(x*.94+lead*f.vx,.94+.29*q.y-.07*f.wide,z-2.48+lead*f.vz+1.6*f.wide)
  f.aim.lerp(target,1-Math.exp(-dt*12))
  const shot=Math.sin(pi*reveal)*pick(.55,.8,1)
  cam.position.x+=shot*.75
  cam.position.y-=shot*.6
  if(ending){
    const dolly=T.MathUtils.smoothstep(ending,0,1.72)
    cam.position.lerp(target.set(q.x+1.6,2.3,q.z+(portrait?6.8:4.5)),dolly)
    f.aim.lerp(target.set(q.x,1.17,q.z-.44),dolly)
  }
  cam.lookAt(target.copy(f.aim).addScaledVector(new T.Vector3(0,.9,-2),shot))
  const shake=impact*impact*pick(.035,.072,.108)
  cam.position.x+=Math.sin(time*131)*shake
  cam.position.y+=Math.cos(time*97)*shake
}
function draw(dt) {
  if (mode === "cast") {
    cast.draw(time, dt);
    return;
  }
  const title = mode === "title";
  riku.root.position.set(q.x, q.y, q.z);
  if (title)
    giri.root.position.set(portrait ? 1.51 : -1.48, 0, portrait ? 6.44 : 6.98);
  else giri.root.position.set(2, 0, 6.4);
  giriShadow.position.set(giri.root.position.x, 0.062, giri.root.position.z);
  giri.root.rotation.y = title ? (portrait ? -0.4 : 0.18) : -0.62;

  const turn = (q.won?0:q.angle) - riku.root.rotation.y;
  riku.root.rotation.y = title
    ? -0.31
    : !q.won && q.swing > 0.12
      ? q.angle
      : riku.root.rotation.y +
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 22));
  poseHero(riku, q, time, dt);
  poseHero(giri, null, time, dt);
  const swing=q.won?0:q.swing
  const phase=1-swing/.39
  const prep=T.MathUtils.smoothstep(phase,0,.17)
  const cut=T.MathUtils.smoothstep(phase,.17,.65)
  const release=T.MathUtils.smoothstep(phase,.65,1)
  riku.blade.visible = swing > .02
  riku.blade.children.forEach((part,i)=>{
    if(!i)return
    part.visible=i<=pick(2,3,4)
    part.material.opacity=(i===1?.56:1-(i-2)*.21)*prep*(1-release)
  })
  riku.grip.visible = !riku.blade.visible;
  if (riku.integrated) riku.gripBone.scale.setScalar(riku.blade.visible ? .001 : 1);
  riku.blade.rotation.y=-.86-.53*prep+2.76*cut+.32*release
  riku.blade.rotation.z=.32*(1-2*cut)
  riku.body.rotation.y+=(.5*prep-1.04*cut)*(1-release)
  if(q.won){
    riku.hands[1].rotation.z=(riku.integrated ? .72 : 2.48)+.16*Math.sin(time*6)
    riku.body.position.y+=.14*Math.abs(Math.sin(ending*5))
    bell.rotation.z=.5*Math.sin(ending*12)*Math.exp(-ending)
  }else bell.rotation.z=0
  riku.body.rotation.x =
    q.inv > 0.94 ? -0.23 * Math.sin((1.24 - q.inv) * 10) : 0;
  shade.position.set(q.x, 0.061, q.z);
  shade.material.opacity=.96-.36*Math.min(1,q.y);
  gate.visible = !open(q) && !title;
  let found=0
  grains.forEach((m, i) => {
    m.visible = !title && !q.collected.has(i);
    m.rotation.y = .66*Math.sin(time*2+i);
    m.position.y = 1.15 + Math.sin(time * 3 + i) * 0.098;
    if(m.visible){
      m.updateMatrix()
      for(const part of grainParts)part.setMatrixAt(found,m.matrix)
      found++
    }
  });
  for(const part of grainParts){
    part.count=found
    part.instanceMatrix.needsUpdate=true
  }
  bell.visible = !q.foes[1].hp;
  bell.position.y = 1.39 + Math.sin(time * 3) * 0.162;
  foes.forEach((f, i) => {
    const e = q.foes[i],
      r = rings[i],
      alive = e.hp > 0;
    r.shadow.visible = f.root.visible = alive;
    r.shadow.position.set(e.x, 0.064, e.z);
    poseDino(f, e, time, dt);
    f.root.position.set(e.x, e.flash * 0.89, e.z);
    f.root.rotation.y = Math.atan2(q.x - e.x, q.z - e.z);
    r.g.visible = alive && e.phase === "charge";
    r.g.position.set(e.x, 0, e.z);
    r.inner.scale.setScalar(1 - e.time / (i ? 0.88 : 1.16));
  });
  dustCloud.forEach((p,i)=>{
    if(!p.visible)return
    const life=p.userData.life=Math.max(0,p.userData.life-dt)
    p.material.opacity=life*.85
    p.position.x+=Math.cos(i*2.4)*dt*2
    p.position.y+=dt*.76
    p.scale.setScalar(1.55-life*2)
    p.visible=life>0
  })
  embers.count=0
  for (const m of sparks)
    if (m.visible) {
      const p = m.userData;
      p.life -= dt;
      p.dy -= dt * 14;
      m.rotation.z += dt * 4;
      m.position.x += p.dx * dt;
      m.position.y += p.dy * dt;
      m.position.z += p.dz * dt;
      m.visible = p.life > 0;
      m.updateMatrix()
      embers.setMatrixAt(embers.count++,m.matrix)
    }
  embers.instanceMatrix.needsUpdate=true
  if (title) {
    if (portrait) {
      cam.position.set(0.61, 1.13, 8 + Math.max(4.6, 3.42 / cam.aspect));
      cam.lookAt(0.61, 1.71, 8);
    } else {
      const offset = -Math.max(1.45,cam.aspect * 0.96);
      cam.position.set(
        offset + Math.sin(time * 0.27) * 0.096,
        1.05,
        8 + Math.max(4.58, 6.94 / cam.aspect),
      );
      cam.lookAt(offset, 1.27, 8);
    }
  } else {
    chase(dt);
  }
  arch.visible = title || q.z > -6.5 || cam.position.z < -5.4;
  petals(time,q,cam);
  impact = Math.max(0, impact - dt * 4);
  illuminate(cam, time, q, title, impact);
  present(scene,cam,time,ending?cam.position.distanceTo(riku.root.position):0);
}
renderer.info.autoReset=false
const stats=window.riceStats={calls:0,quality:"",triangles:0,rikuSculpt:!!bakedRiku,giriSculpt:!!bakedGiri}
let raf=0
function frame(now) {
 if(document.hidden)return
 renderer.info.reset()
  let dt = Math.min(0.088, (now - previous) / 1000);
  previous = now;
  if (mode === "play" || mode === "title" || mode === "cast" || mode==="ending") {
    if(adapt(dt*1000))resize();
    if(mode==="play"){
      // Buffer input during hit-stop. Do not alter quest timers or attack windows.
      const freeze=Math.min(dt,hold)
      dt-=freeze;hold-=freeze
      reveal=Math.max(0,reveal-dt/1.05)
    }
    if(mode==="ending")ending+=dt
    time += dt;
    if (mode === "play" && dt>0) {
      update(dt);
    }
    if(dt>0) draw(dt);
    if(ending>=1.85&&mode==="ending")screen("won");
  }
 stats.calls=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles;stats.quality=levels[quality.tier]
 raf=requestAnimationFrame(frame)
}
await progress(91)
draw(0)
await progress(100)
el('loading').hidden=true
el('cover').hidden=false
document.addEventListener("visibilitychange",()=>{
 cancelAnimationFrame(raf)
 if(document.hidden){if(mode==="play")screen("pause");resetInput();return}
 previous=performance.now();raf=requestAnimationFrame(frame)
})
previous=performance.now()
raf=requestAnimationFrame(frame)
}
launch().catch(error=>{console.error(error);el("loading").textContent="Could not load. Try a browser with WebGL 2."})
