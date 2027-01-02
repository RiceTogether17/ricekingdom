import {lotusDino,herdNames} from "./lotus.js";
import {frostDino,frostNames} from "./frost.js";
import {world,realms,worldStorage,stars,frost,bloom} from "./worlds.js";
import {scenery} from "./scenery.js";
import {soundtrack} from "./soundtrack.js";
import {readProgress,writeProgress,capture,restore,finish} from "./progress.js";
import {cinema} from "./cinema.js";
import {setPearlEnvironmentEnabled} from "./visualMaterials.js";
import {quality,levels,pick,detect,select,adapt,textures} from "./quality.js";
import { gallery } from "./gallery.js";
import { dino, poseDino, troopDino } from "./dinosaurs.js";
import { hero, poseHero } from "./heroes.js";
import { loadRikuStudio, loadGiriStudio } from "./studioCast.js";
import { lighting, glowMap } from "./atmosphere.js";
import * as T from "three";
import { group, tube, mesh, ball, box, pi, gold, dark, batch } from "./models.js";
import { village } from "./village.js";
import { loadLanternBenchmark } from "./lanternBenchmark.js";
import { loadLanternDepth } from "./lanternDepth.js";
import { create, goal, grainCount, step, coins, open, clamp, attacks, attackProfile, exposed, retry, troopRoles, wave, waveClear, captainClear, currentThreat, guarded, active as enemyActive, canShow, lanternClear, gardenClear, chapterRoles } from "./quest.js";
import { followCamera, target, occlusion, fadeFor, LITTLE, inGuardianArena } from "./camera.js";
import { touchStick, pressButton, holdButton, CHARGE_MS } from "./controls.js";
import { templeBell, ENDING } from "./bell.js";
import { nextCard, CARDS } from "./cards.js";
import { vfx } from "./vfx.js";
const el = (id) => document.getElementById(id);
const canvas = el("view");
const progress=async value=>{el('progress').value=value;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}
async function launch(){
await progress(14)
const context = canvas.getContext("webgl2", { antialias: true, alpha: false });
if (!context) {
  el("loading").textContent = "Use a browser with WebGL 2.";
  throw Error("WebGL 2 unavailable");
}
detect(context);
const renderer = new T.WebGLRenderer({ canvas, context });
setPearlEnvironmentEnabled(renderer.extensions.has("EXT_color_buffer_float"));
const present=cinema(renderer)
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(46, 1, 0.1, 145);
const illuminate = lighting(scene, renderer);
await progress(32);
const [artisanArt,depthArt]=world.id==="village"?await Promise.all([loadLanternBenchmark(),loadLanternDepth()]):[null,null];
const { petals, arch } = village(scene,artisanArt,depthArt);
const landscape=scenery(scene);
await progress(62);
const [bakedRiku,bakedGiri] = await Promise.all([loadRikuStudio(),loadGiriStudio()]);
const riku = hero(scene, false, bakedRiku),
  giri = hero(scene, true, bakedGiri),
  foes = bloom ? ["little","guardian",...troopRoles,...chapterRoles].map(role=>lotusDino(scene,role)) : frost ? ["little","guardian",...troopRoles,...chapterRoles].map(role=>frostDino(scene,role)) : [dino(scene, false), dino(scene, true), ...[...troopRoles,...chapterRoles].map(role=>troopDino(scene,role))];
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
    r = i===1 ? 4.5 : i===6 ? 3.65 : 3.2;
  const floor = ring(g, circle(0xff4810, 0.26), r, r);
  const rim = ring(g, circle(0xff2626), r, 0.085);
  const inner = ring(g, circle(0xffe8a1), r, 0.12);
  floor.position.y=.102; rim.position.y=.112; inner.position.y=.122;
  floor.renderOrder=3; rim.renderOrder=4; inner.renderOrder=5;
  return { g, inner, floor, rim, radius:r, shadow: shadow(0, 0, i===1 ? 1.48 : i===6 ? .92 : .72) };
});
// Golden Rice Storm is a world-space, low-overdraw pulse around Riku.
const effects=vfx(scene,riku.root,matchMedia("(prefers-reduced-motion: reduce)").matches);
const stormFx=group(scene);
const stormOuter=ring(stormFx,circle(0xffc747,.82),1,.06);
const stormInner=ring(stormFx,circle(0xffe9ad,.45),1,.13);
stormFx.visible=false;
const stormSeeds=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffda73}),18);
stormSeeds.frustumCulled=false;scene.add(stormSeeds);stormSeeds.visible=false;
const seedPose=new T.Object3D();
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
if(reduced){stormOuter.material.opacity=.62;stormInner.material.opacity=.22;}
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
const ringBell = templeBell(scene,frost);
for(const g of grainParts){
  g.traverse(o=>{
    if(!o.material?.emissive)return
    o.material=o.material.clone()
    o.material.emissive.copy(o.material.color).multiplyScalar(.84)
  })
}
const gateColour=frost?0x468aaf:0x9e3320, railColour=frost?0x2f546c:0x572731;
const gate = group(scene, 0, 0, -16.72);
for (let i = -5; i <= 5; i++) box(gate, gateColour, i, 1.2, 0, 0.36, 2.4, 0.29);
for (let i of [0.58, 1.96]) box(gate, railColour, 0, i, 0, 11, 0.27, 0.38);
batch(gate);
const barricade=group(scene,0,0,-4.44);
for(const x of [-1.85,1.85]){box(barricade,frost?gateColour:0x9c3529,x,.64,0,.19,1.28,.22);box(barricade,0xd6a75f,x,1.32,0,.29,.13,.29);}
for(const y of [.48,.88])box(barricade,frost?railColour:0x703f30,0,y,0,3.7,.18,.26);
for(let i=-1;i<=1;i++)box(barricade,0xdeb05b,i*.95,.66,.17,.20,.20,.045).rotation.z=Math.PI/4;
batch(barricade);
const lanternGate=group(scene,0,0,10.42);
for(const x of [-4.5,-2.25,0,2.25,4.5])box(lanternGate,frost?gateColour:0x9d3b26,x,.65,0,.19,1.3,.21);
for(const y of [.5,.95])box(lanternGate,frost?railColour:0x794531,0,y,0,9.25,.22,.24);
batch(lanternGate);
const gardenGate=group(scene,4.9,0,7.15);
for(const z of [-2.35,0,2.35])box(gardenGate,frost?gateColour:0x6b4531,0,.6,z,.18,1.2,.19);
for(const y of [.45,.85])box(gardenGate,frost?railColour:0x90563d,0,y,0,.22,.16,4.85);
batch(gardenGate);
const seal=group(scene,11.5,.8,7.2);
tube(seal,0x33665c,0,.05,0,.65,.22,.73,8);
tube(seal,0xcbab5e,0,.23,0,.48,.15,.63,8);
const jade=mesh(seal,new T.OctahedronGeometry(.43),new T.MeshStandardMaterial({color:0x54dfaf,emissive:0x1d7754,roughness:.29}),0,.75,0);
const sealHalo=ring(seal,circle(0x7fedb4,.66),.64,.08);
sealHalo.position.y=.26;
const wardFx=ring(scene,circle(0x6cefc8,.72),1.5,.1);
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
function defeatBurst(e){
  puffAt(e)
  const big=e.boss?1.8:e.role==="captain"?1.35:1
  for(let i=0;i<pick(10,16,24);i++){
    const p=sparks[seed++%sparks.length], a=i*2.399
    p.visible=true
    p.scale.set(.05*big,.05*big,.05*big)
    p.position.set(e.x,.6*big,e.z)
    p.userData={life:.75,dx:Math.sin(a)*1.6*big,dz:Math.cos(a)*1.6*big,dy:3.2+(i%5)*.7}
  }
  impact=Math.max(impact,reduced?0:.6)
}
function puffAt(pos){
 dustCloud.forEach((p,i)=>{
   p.position.set(pos.x+.58*Math.cos(i*2.4),.13,pos.z+.58*Math.sin(i*2.4))
   p.visible=i<pick(3,6,10)
   p.userData.life=.42
 })
}
let seed = 0,
  ac, score,
  muted = false,
  mode = "title",
  q = create({chapter:true}),
  time = 0,
  previous = performance.now(),
  portrait;
const keys = new Set(),
  stick = { x: 0, z: 0, id: null };
let releaseStick = null, clearFade = null, cancelCharge = null;
let jump = false, slash = false, heavy = false, dodge = false, storm = false, support=false;
let storage;try{storage=worldStorage(window.localStorage,world.id)}catch{}
const progressState=readProgress(storage);
const selector=el("world");
function travel(id){
 if(id===world.id)return;
 location.hash=id;
 location.reload();
}
for(const [i,w] of realms.entries())selector.add(new Option((i+1)+" · "+w.name,w.id));
selector.value=world.id;
selector.onchange=()=>travel(selector.value);
const nextWorld=realms[realms.indexOf(world)+1];
el("travel").onclick=()=>travel(nextWorld.id);
document.querySelector(".chapter").textContent=world.id==="village"?"THE LOST BELL":world.name.toUpperCase();

let lastResult=null;
function save(){
  if(q.chapter&&q.lanternCheckpoint&&!q.won){progressState.checkpoint=capture(q);writeProgress(storage,progressState);}
}
function refreshTitle(){
  el("start").textContent=progressState.checkpoint?"Continue":"Play";
  el("newRun").hidden=!progressState.checkpoint;
  const r=progressState.record;
  el("record").textContent=r?("Best run: "+r.grains+"/8 grains · "+(r.relic?"Jade Seal found":"Jade Seal undiscovered")+" · "+r.seconds+"s"):world.mission;
}
refreshTitle();
let slashKey = null, chargeStart = null;
function emit(type, pos) {
  if(type==="star")type="coin";
  if(["checkpoint","relic","support","coin"].includes(type))save();
  if (type === "hit" || type === "win") impact = reduced ? 0 : 1;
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
    block: [138, 190], dodge: [290, 460], counter: [523, 784],
    storm: [196, 294, 440, 587, 880], checkpoint: [440, 587, 784], support:[392,587,659], relic:[659,784,988,1318],
  };
  // Swings, hits and footwork use shaped noise and drums; rewards keep their chimes.
  const shaped=["swing","hit","block","hurt","stomp","dodge","jump"].includes(type)
  if (ac && !muted && shaped && score?.sfx) score.sfx[type](type==="swing"?pos?.strike?.kind:undefined)
  if (ac && !muted && !(shaped && score?.sfx))
    (notes[type]||[]).forEach((hz, i) => {
      const o = ac.createOscillator(),
        v = ac.createGain(),
        at = ac.currentTime + i * 0.083;
      o.type = hz < 300 ? "triangle" : "sine";
      o.frequency.value = hz;
      v.gain.setValueAtTime(0.001, at);
      v.gain.exponentialRampToValueAtTime(0.112, at + 0.012);
      v.gain.exponentialRampToValueAtTime(0.001, at + 0.245);
      o.connect(v).connect(score?.bus||ac.destination);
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
// A struck temple bell: a low hum with a few inharmonic partials that fade slowly.
function toll(){
  impact=reduced?0:1
  if(!ac||muted)return
  const at=ac.currentTime
  for(const [ratio,gain,decay] of [[1,.16,3.2],[2,.09,2.4],[2.43,.06,1.9],[3.01,.045,1.5],[4.18,.03,1.1],[5.4,.02,.8]]){
    const o=ac.createOscillator(),v=ac.createGain()
    o.type="sine"
    o.frequency.value=98*ratio
    v.gain.setValueAtTime(.0001,at)
    v.gain.exponentialRampToValueAtTime(gain,at+.008)
    v.gain.exponentialRampToValueAtTime(.0001,at+decay)
    o.connect(v).connect(score?.bus||ac.destination)
    o.start(at)
    o.stop(at+decay+.05)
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
  const showcase=mode==="cast"||mode==="title";
  // A close-up menu is not a timed fight: retain sharp character and text edges.
  renderer.setPixelRatio(
    (showcase?Math.max(.9,quality.scale):quality.scale) *
      Math.min(
        1.6,
        devicePixelRatio,
        Math.sqrt((mode==="cast"?950000:mode==="title"?pick(420000,950000,1600000):pick(quality.software?220000:520000,950000,1600000)) / (innerWidth * innerHeight)),
      ),
  );
  renderer.setSize(innerWidth, innerHeight, false);
}
await progress(78)
el("settings").onchange=e=>{select(e.target.value,context);resize()}
resize();
addEventListener("resize", () => {
  resetInput();
  resize();
  if(!document.hidden)draw(0);
});
function resetInput() {
  keys.clear();
  jump = slash = heavy = dodge = storm = support = false;
  slashKey = chargeStart = null; cancelCharge?.();
  releaseStick?.();
  clearFade?.();
}
const cast = gallery([riku, giri, ...foes.slice(0,2)], scene, present, renderer.extensions.has("EXT_color_buffer_float"));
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
  resize();
  if(to==="pause")save();
  score?.tick(mode,"village",muted);
  if(to==="title")refreshTitle();
  el("travel").hidden=to!=="won"||!nextWorld;
  if(nextWorld)el("travel").textContent="Next · "+nextWorld.name;
  el("cover").hidden = to !== "title";
  el("hud").hidden = to !== "play";
  el("panel").hidden = to === "title" || to === "play" || to === "cast";
  if (to === "pause" || to === "lost" || to === "won") {
    el("title").textContent = {
      pause: "Paused",
      lost: "Try again",
      won: "The bell rings again!",
    }[to];
    el("next").textContent = to === "pause" ? "Keep going" : to === "lost" && q.checkpoint ? "Retry guardian" : to==="lost"&&q.bridgeCheckpoint?"Retry captain":to==="lost"&&q.lanternCheckpoint?"Retry village":"Play again";
    el("copy").textContent =
      to === "won"
        ? "Giri and the village are safe. You found " +
          q.collected.size +
          " of 8 golden grains. "+(q.relic?"You recovered the hidden Jade Seal!":"Return to the Jade Garden for the hidden seal.")+" Time: "+(lastResult?.seconds??0)+"s."
        : "Tap Slash for a combo. Hold for a heavy cut. Clear the lantern ambush, village squad and captain. Jump over stomps, dodge sweeps, counter when the guard opens. Giri wards one blow; explore the Jade Garden for an extra ward.";
    if(to!=="won"&&(bloom||frost))el("copy").textContent=world.mission+" Jump over a stomp. Dodge a tail sweep. Strike when the guard opens.";
  }
}
// The boss name card: a title and one line, held for a moment, with a gong.
const shownCards=new Set()
function hideCard(){el("foeCard").hidden=true;el("foeCard").classList.remove("show")}
function showCard(key){
  const frostCards={squad:{title:"Frost Patrol",line:"Four armoured dinos"},captain:{title:"Frost Champion",line:"Keeper of the ice bridge"},guardian:{title:"Crystal Tyrant",line:"Guardian of the summit bell"},rage:{title:"The Crystal Tyrant roars",line:"Dodge the tail sweep!"}};
  const card=el("foeCard"),{title,line}=(frost?frostCards:CARDS)[key]
  el("foeTitle").textContent=title
  el("foeLine").textContent=line
  card.hidden=false
  card.classList.remove("show")
  void card.offsetWidth
  card.classList.add("show")
  if(ac&&!muted)score?.sfx?.gong()
}
el("foeCard").addEventListener("animationend",hideCard)
function begin(fresh=false) {
  if (!ac && (window.AudioContext||window.webkitAudioContext)){try{ac=new (window.AudioContext||window.webkitAudioContext)();score=soundtrack(ac);}catch{ac=null;}}
  ac?.resume()?.catch(()=>{});
  if (mode !== "pause") {
    if(mode==="lost")q=retry(q);
    else if(mode==="title"&&!fresh&&progressState.checkpoint)q=restore(create({chapter:true}),progressState.checkpoint);
    else {q=create({chapter:true});progressState.checkpoint=null;writeProgress(storage,progressState);}
    // A retry keeps the cards already seen, like a boss title shown on the first meeting only.
    if(mode!=="lost")shownCards.clear();
    hideCard();
    q.tip=bloom||frost?world.mission:q.z>15?"Lantern path • Jump over stomps. Giri stays close.":"Continue the Lost Bell quest";q.tipTime=3.2;
    follow=null;hold=ending=reveal=impact=0;seen=false;dustCloud.forEach(p=>p.visible=false);

    for (const p of sparks) p.visible = false;
  }
  screen("play");
}
el("start").onclick=el("next").onclick=()=>begin();
el("newRun").onclick=()=>{if(confirm("Start a new quest and replace your checkpoint?"))begin(true);};
el("home").onclick = () => {
  save();q = create({chapter:true});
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
  if (e.code === "KeyJ" || e.code === "KeyX") {
    if (slashKey == null) { slashKey=e.code; chargeStart=performance.now(); }
    e.preventDefault();
  }
  if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyK") { dodge=true; e.preventDefault(); }
  if (e.code === "KeyQ") storm=true;
  if (e.code === "KeyE") support=true;
  keys.add(e.code);
});
addEventListener("keyup", e => {
  keys.delete(e.code);
  if(e.code===slashKey) {
    if(mode==="play" && chargeStart!=null) { heavy=performance.now()-chargeStart>=CHARGE_MS; slash=!heavy; }
    slashKey=chargeStart=null;
  }
});
el("talk").onclick = () => {
  screen("pause");
  el("title").textContent = "Giri’s tip";
  el("copy").textContent =
    "Giri can protect you with a bamboo ward (E). Find the secret Jade Seal east of the village for an extra ward. Tap Slash repeatedly for a three-cut combo. Hold Slash to charge. Jump over stomps, dodge tail sweeps and counter while the guardian is open. Break the shield dino’s guard with a heavy cut. Clear the squad and captain, then fill the gold Storm meter through hits and evasion.";
};
pressButton(el("jump"), () => (jump = true));
pressButton(el("dodge"), () => (dodge = true));
pressButton(el("storm"), () => (storm = true));
pressButton(el("support"), () => (support = true));
let touchCharge=null;
cancelCharge=holdButton(el("slash"), charged => {heavy=charged;slash=!charged;}, held => { touchCharge=held?performance.now():null; });
releaseStick = touchStick({ zone: el("zone"), pad: el("pad"), knob: el("stick"), stick, frame: el("hud") });
function update(dt) {
  const held = (a, b) => Number(keys.has(a) || keys.has(b));
  const input = {
    x: stick.x + held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
    z: stick.z + held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp"),
    jump,
    attack: slash, heavy, dodge, storm, support,
  };
  while (dt > 0) {
    const h = Math.min(dt, 1 / 90);
    step(q, input, h, emit);
    input.attack = input.jump = input.heavy = input.dodge = input.storm = input.support = false;
    dt -= h;
  }
  jump = slash = heavy = dodge = storm = support = false;
  if (q.won || !q.hp) {
    if(q.won){lastResult=finish(q,progressState);writeProgress(storage,progressState);mode="ending";resetInput();el("hud").hidden=true}
    else screen("lost");
    return;
  }
  const card=nextCard(q,shownCards)
  if(card)showCard(card)
  if(!seen && q.z < -15.9 && open(q)){
    seen=true
    reveal=1
  }
  el("talk").hidden = true;
  el("support").disabled=q.support<=0||q.ward>0;
  el("supportLabel").textContent=q.ward>0?"Ward active":"Giri ×"+q.support;
  el("chapterTrail").textContent=q.relic?"Jade Seal ✓":q.bridgeCheckpoint&&!q.checkpoint?"Optional: Jade Garden (back, then right)":q.lanternCheckpoint?"Lantern Village":"Lantern Path";
  if(frost&&!q.checkpoint){
    const pending=stars.findIndex((_,i)=>!(q.stars&(1<<i)));
    if(pending>=0){
      const [x,z]=stars[pending];
      el("chapterTrail").textContent="★ "+[1,2,4].filter(bit=>bit&q.stars).length+"/3 · "+(Math.hypot(q.x-x,q.z-z)<1.14?"Jump!":Math.abs(z-q.z)>1?(z>q.z?"Back ↓":"Ahead ↑"):(x>q.x?"Right →":"Left ←"));
    }else el("chapterTrail").textContent="★ 3/3";
  }
  if(bloom&&!q.relic)el("chapterTrail").textContent="Lotus Lake";
  if(bloom&&!q.relic&&q.bridgeCheckpoint)el("chapterTrail").textContent=q.z<4.8?"Garden ↓":q.x>5?"Jade Garden":"Garden →";
  el("life").textContent = "♥".repeat(q.hp);
  el("count").textContent = grainCount(q);
  const waveLeft=wave(q).filter(e=>e.hp).length;
  el("goal").textContent=goal(q)+(q.squads&&!q.foes[0].hp&&waveLeft? ` · ${waveLeft} left`:"");
  const active = currentThreat(q);
  el("enemy").hidden = !active;
  if(active){
    el("health").style.width=(100*active.hp)/active.max+"%";
    const names=bloom?herdNames:frost?frostNames:{guardian:"Shrine guardian",captain:"Bridge captain",shield:"Shield dino",runner:"Rushing dino",scout:"Scout",little:"Little dino"};
    el("enemyName").textContent=names[active.role]+(guarded(active) ? " · "+(exposed(active)?"OPEN":"GUARDED"):"");
  }
  const charging = touchCharge ?? chargeStart;
  const ready=charging!=null && performance.now()-charging>=CHARGE_MS;
  el("slash").classList.toggle("charging",charging!=null);
  el("slashLabel").textContent=ready?"Heavy!":charging!=null?"Charge":"Slash";
  el("dodge").disabled=q.dodgeCooldown>.02;
  el("storm").disabled=q.focus<100;
  el("storm").classList.toggle("ready",q.focus>=100);
  el("storm").style.setProperty("--fill",q.focus+"%");
  el("stormLabel").textContent=q.focus>=100?"Storm!":`Storm ${q.focus}%`;
  const arena=inGuardianArena(q);
  el("hud").classList.toggle("guardian-view",arena);
  const a=q.strike?attacks[q.strike.kind]:null;
  el("combatState").hidden=arena||!a;
  el("combatState").textContent=a ? (q.strike.kind==="storm"?"✦ GOLDEN RICE STORM ✦":a.name+(q.combo?" · "+q.combo+"/3":"")) : "";
  const danger=active?.phase==="charge";
  el("tip").hidden=q.tipTime<=0 && !danger && !(arena&&a);
  el("tip").classList.toggle("danger",!!active);
  el("tip").textContent=danger ? attackProfile(active).hint : arena&&a ? a.name : q.tip;
}
let follow=null
// Riku's own surfaces, set up once so he can fade without a shader change mid-fight.
const rikuSkin=new Set()
riku.body.traverse(o=>{if(o.isSkinnedMesh||o.userData.studioCast)rikuSkin.add(o.material)})

let fade=0
clearFade=()=>{fade=0;for(const m of rikuSkin){m.opacity=1;m.transparent=false}}
function chase(dt){
  follow=followCamera(follow,cam,q,dt,{portrait,pick,reveal:reduced?0:reveal,ending,impact:reduced?0:impact,time})
  // If Riku still covers a dino at close range, fade him a little, as action games do.
  cam.updateMatrixWorld()
  const lock=mode==="play"?target(q):null
  // Only the little dino is small enough to hide behind Riku; in crowds and against
  // the captain a see-through Riku reads as a ghost, so he stays solid there.
  const covered=lock&&!lock.crowd&&!lock.captain?occlusion(cam,q,lock.foe,lock.size||LITTLE)*lock.weight:0
  fade=T.MathUtils.damp(fade,fadeFor(covered),10,dt)
  for(const m of rikuSkin){m.opacity=1-fade;m.transparent=fade>.02}
}
function draw(dt) {
  if (mode === "cast") {
    cast.draw(time, dt);
    return;
  }
  const title = mode === "title";
  const arena=!title&&inGuardianArena(q);
  riku.root.position.set(q.x, q.y, title?8:q.z);
  if (title)
    giri.root.position.set(portrait ? 1.51 : -1.83, 0, portrait ? 6.82 : 7.32);
  else giri.root.position.set(q.giri.x, 0, q.giri.z);
  giriShadow.position.set(giri.root.position.x, arena?.124:.062, giri.root.position.z);
  giri.root.rotation.y = title ? (portrait ? -0.4 : 0.18) : q.giri.angle;

  const turn = (q.won?0:q.angle) - riku.root.rotation.y;
  riku.root.rotation.y = title
    ? -0.31
    : !q.won && q.swing > 0.12
      ? q.angle
      : riku.root.rotation.y +
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 22));
  poseHero(riku, q, time, dt);
  poseHero(giri, title?null:q.giri, time, dt);
  if(title){if(riku.integrated)riku.detail(2);if(giri.integrated)giri.detail(2);}
  if(q.wardFlash&&!title)giri.hands[0].rotation.z=-.85;
  const swing=q.won?0:q.swing
  const action=q.strike?attacks[q.strike.kind]:null;
  const phase=action?T.MathUtils.clamp(q.strike.elapsed/action.duration,0,1):0
  const contact=action?action.contact/action.duration:.33;
  const prep=T.MathUtils.smoothstep(phase,0,contact*.75)
  const cut=T.MathUtils.smoothstep(phase,contact*.65,contact+.24)
  const release=T.MathUtils.smoothstep(phase,contact+.24,1)
  const reverse=q.strike?.kind==="sweep"?-1:1;
  const mighty=q.strike?.kind==="heavy"||q.strike?.kind==="finish";
  const casting=q.strike?.kind==="storm";
  stormFx.visible=!!casting; stormSeeds.visible=!!casting&&!reduced;
  if(casting){
    stormFx.position.set(q.x,.04,q.z);
    const burst=T.MathUtils.smoothstep(phase,contact-.05,.95);
    stormOuter.scale.setScalar(.9+3.8*burst);
    stormInner.scale.setScalar(.65+2.8*burst);
    stormOuter.material.opacity=(reduced?.55:.85)*(1-release);
    stormInner.material.opacity=(reduced?.22:.48)*(1-release);
    if(!reduced){
      stormSeeds.count=pick(8,12,18);
      for(let i=0;i<stormSeeds.count;i++){
        const a=i*Math.PI*2/stormSeeds.count+phase*7;
        const r=phase<contact ? 2.4-prep*1.7 : .7+burst*4.0;
        seedPose.position.set(q.x+Math.cos(a)*r,.45+.95*Math.sin(Math.PI*phase)+(i%3)*.16,q.z+Math.sin(a)*r);
        seedPose.rotation.set(a,.4,a*.7);seedPose.scale.set(.055,.14,.055).multiplyScalar(1-release);
        seedPose.updateMatrix();stormSeeds.setMatrixAt(i,seedPose.matrix);
      }
      stormSeeds.instanceMatrix.needsUpdate=true;
    }
  }
  riku.blade.visible = swing > .02
  riku.blade.children.forEach((part,i)=>{
    if(!i)return
    part.visible=i<=pick(2,3,4)
    part.material.opacity=(i===1?.56:1-(i-2)*.21)*prep*(1-release)
  })
  riku.grip.visible = !riku.blade.visible;
  if (riku.integrated) riku.gripBone.scale.setScalar(riku.blade.visible ? .001 : 1);
  riku.blade.rotation.y=reverse*(-.86-.53*prep+(casting?5.9:2.76)*cut+.32*release);
  riku.blade.rotation.z=mighty?-.95+1.55*cut:.32*(1-2*cut);
  riku.body.rotation.y+=reverse*(.5*prep-1.04*cut)*(1-release);
  if(q.dodge){riku.body.rotation.z=.26*Math.sin(q.dodge/.34*Math.PI);riku.body.position.y-=.09*Math.sin(q.dodge/.34*Math.PI);}
  if(q.won){
    riku.hands[1].rotation.z=(riku.integrated ? .72 : 2.48)+.16*Math.sin(time*6)
    riku.body.position.y+=.14*Math.abs(Math.sin(ending*5))
  }
  riku.body.rotation.x =
    q.inv > 0.94 ? -0.23 * Math.sin((1.24 - q.inv) * 10) : 0;
  shade.position.set(q.x, arena?.119:.061, title?8:q.z);
  lanternGate.visible=!title&&!lanternClear(q);
  gardenGate.visible=!title&&!q.bridgeCheckpoint;
  seal.visible=!title&&q.bridgeCheckpoint&&!q.relic;
  effects.update(dt,{blade:riku.blade,strike:q.strike,title,arena,wardOn:!title&&q.ward>0,wardAt:q,sealAt:seal.visible?seal.position:null,stormAt:q});
  jade.rotation.y=reduced?0:time*.9;
  jade.position.y=.75+(reduced?0:.09*Math.sin(time*2));
  sealHalo.material.color.setHex(gardenClear(q)?0x7fedb4:0x947b5d);
  wardFx.visible=!title&&(q.ward>0||q.wardFlash>0);
  wardFx.position.set(q.x,0,q.z);wardFx.material.opacity=q.ward>0?.72:q.wardFlash*.65;
  shade.material.opacity=.96-.36*Math.min(1,q.y);
  gate.visible = !open(q) && !title;
  barricade.visible=!title&&q.squads&&(q.foes[0].hp||!waveClear(q)||bloom&&!q.relic);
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
  ringBell(dt, time, !title && !q.foes[1].hp, ending, toll, cam);
  foes.forEach((f, i) => {
    const e = q.foes[i], r = rings[i], alive=e.hp>0, falling=e.fallen>0;
    // A defeated dino bursts into golden rice and dust as it topples.
    if(f.wasAlive&&!alive&&!title)defeatBurst(e)
    f.wasAlive=alive
    const show=canShow(q,e)&&(!title||i<2)&&(alive||falling);
    r.shadow.visible=f.root.visible=show;
    f.root.rotation.z=falling ? (1-e.fallen/.55)*1.25 : 0;
    if(!show){r.g.visible=false;return;}
    r.shadow.position.set(e.x, arena?.119:.064, e.z);
    poseDino(f, e, time, dt);
    f.root.position.set(e.x, e.flash * 0.89, e.z);
    f.root.rotation.y = Math.atan2(q.x - e.x, q.z - e.z);
    r.g.visible = show && alive && e.phase === "charge";
    r.g.position.set(e.x, arena?.024:0, e.z);
    const p=attackProfile(e);
    const scale=p.radius/r.radius;
    r.g.scale.set(scale,1,scale);
    const tail=["tail","rush","shield"].includes(e.pattern);
    r.floor.material.color.setHex(tail?0xffb23b:0xd93026);
    r.floor.material.opacity=arena?.30:.26;
    r.rim.material.color.setHex(tail?0xffce76:0xff6150);
    r.inner.scale.setScalar(T.MathUtils.clamp(1-e.time/e.wind,0,1));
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
  landscape(time,q,title,arena,reduced);
  petals(time,q,cam,arena);
  impact = Math.max(0, impact - dt * 4);
  illuminate(cam,time,title?{x:0,z:8}:q,title,reduced?0:impact,arena);
  present(scene,cam,time,ending?cam.position.distanceTo(riku.root.position):0);
}
renderer.info.autoReset=false
const stats=window.riceStats={calls:0,quality:"",triangles:0,rikuSculpt:!!bakedRiku,giriSculpt:!!bakedGiri,studioCast:!!bakedRiku?.studio&&!!bakedGiri?.studio,lanternBenchmark:!!artisanArt,lanternDepth:!!depthArt,combat:{}}
let raf=0
function frame(now) {
 if(document.hidden)return
 renderer.info.reset()
  score?.tick(mode,q.z<-17?"shrine":currentThreat(q)?"combat":"village",muted);
  let dt = Math.min(0.088, (now - previous) / 1000);
  previous = now;
  if (mode === "play" || mode === "title" || mode === "cast" || mode==="ending") {
    if((mode==="play"||mode==="ending")&&adapt(dt*1000))resize();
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
    if(ending>=ENDING&&mode==="ending")screen("won");
  }
 stats.calls=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles;stats.quality=levels[quality.tier]
 const e=currentThreat(q)||q.foes.find(e=>e.hp&&canShow(q,e));
 Object.assign(stats.combat,{mode,stars:q.stars,arenaCamera:!!follow?.arena,cameraX:cam.position.x,cameraY:cam.position.y,cameraZ:cam.position.z,x:q.x,z:q.z,y:q.y,hp:q.hp,focus:q.focus,action:q.strike?.kind||"",dodge:q.dodge,dodgeCooldown:q.dodgeCooldown,phase:e?.phase||"",wind:e?.time||0,pattern:e?.pattern||"",enemyX:e?.x??0,enemyZ:e?.z??0,enemyHP:e?.hp??0,boss:!!e?.boss,role:e?.role||"",open:!!e&&exposed(e),checkpoint:q.checkpoint,chapter:q.chapter,lanternCheckpoint:q.lanternCheckpoint,relic:q.relic,ward:q.ward,support:q.support,giriX:q.giri.x,giriZ:q.giri.z,bridgeCheckpoint:q.bridgeCheckpoint,waveLeft:wave(q).filter(e=>e.hp).length,grains:q.collected.size,remainingGrains:coins.map(([x,z],i)=>({x,z,i})).filter(c=>!q.collected.has(c.i)),targets:q.foes.filter(e=>e.hp&&enemyActive(q,e)).map(e=>({role:e.role,x:e.x,z:e.z,hp:e.hp,phase:e.phase,wind:e.time,pattern:e.pattern,guarded:guarded(e),open:exposed(e)}))});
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
launch().catch(error=>{console.error(error);if(!/WebGL 2 unavailable/.test(error.message))el("loading").textContent="Could not load. Try a browser with WebGL 2."})
