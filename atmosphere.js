import {pick} from "./quality.js";
import * as T from "three";
import { rand, pi, mesh } from "./models.js";

// All maps are synthesised once at load time, without external image requests.
function surface(n, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  draw(canvas.getContext("2d"), n);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
function weather(c, n, amount) {
  const pixels = c.getImageData(0, 0, n, n);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = (rand() + rand() - 1) * amount;
    for (let k = 0; k < 3; k++) pixels.data[i + k] += v;
  }
  c.putImageData(pixels, 0, 0);
}
export function paving() {
  const map = surface(1024, (c, n) => {
    c.fillStyle = "#24262a";
    c.fillRect(0, 0, n, n);
    for (let row = 0; row < 10; row++) {
      const cuts = [
        0,
        0.2 + rand() * 0.12,
        0.46 + rand() * 0.12,
        0.71 + rand() * 0.1,
        1,
      ];
      for (let i = 0; i < 4; i++) {
        const x = cuts[i] * n + 2,
          y = (row * n) / 10 + 2,
          w = (cuts[i + 1] - cuts[i]) * n - 4,
          h = n / 10 - 4;
        const tone = rand() * 21 + 35;
        const grad = c.createLinearGradient(0, y, 0, y + h);
        grad.addColorStop(0, "#a79787");
        grad.addColorStop(0.045, "hsl(205,7%," + tone + "%)");
        grad.addColorStop(0.93, "hsl(215,8%," + (tone - 9) + "%)");
        grad.addColorStop(1, "#323234");
        c.fillStyle = grad;
        c.beginPath();
        c.roundRect(x, y, w, h, [
          rand() * 12,
          rand() * 9,
          rand() * 13,
          rand() * 12,
        ]);
        c.fill();
        for (let j = 0; j < 3; j++) {
          c.strokeStyle = "#151e2450";
          c.lineWidth = rand() * 1.8;
          c.beginPath();
          let px = x + rand() * w;
          c.moveTo(px, y);
          for (let k = 0; k < 5; k++) {
            px += rand() * 20 - 10;
            c.lineTo(px, y + rand() * 3 + k * 6);
          }
          c.stroke();
        }
      }
    }
    for (let i = 0; i < 6500; i++) {
      c.fillStyle = i % 2 ? "#ded3bb11" : "#14141310";
      c.beginPath();
      c.ellipse(
        rand() * n,
        rand() * n,
        rand() * 32,
        rand() * 9,
        rand() * pi,
        0,
        pi * 2,
      );
      c.fill();
    }
    weather(c, n, 45);
  });
  map.colorSpace = T.SRGBColorSpace;
  map.repeat.y = 4;
  map.anisotropy = 4;
  const wet=surface(512,(c,n)=>{
    c.fillStyle='#ccc';c.fillRect(0,0,n,n)
    for(let i=0;i<40;i++){
      c.fillStyle='#24404c';c.beginPath()
      c.ellipse(rand()*n,rand()*n,12+rand()*54,6+rand()*18,rand()*.56,0,pi*2);c.fill()
    }
    weather(c,n,18)
  })
  wet.repeat.copy(map.repeat)
  return new T.MeshStandardMaterial({
    map,
    normalMap:relief(map,1.6),
    bumpScale: 0.11,
    roughness: 0.81,
    roughnessMap: wet,
    metalness: 0.17,
  });
}
export function fibres() {
  return surface(256, (c, n) => {
    c.fillStyle = "#bbb";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 440; i++) {
      c.fillStyle = rand() > 0.5 ? "#19141133" : "#ffedce44";
      c.fillRect(rand() * n, rand() * n - 50, rand() * 2, rand() * 153);
    }
    weather(c, n, 60);
  });
}
export function glowMap() {
  return surface(128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [p, a] of [
      [0, 1],
      [0.11, 0.68],
      [0.29, 0.29],
      [0.55, 0.09],
      [1, 0],
    ])
      grad.addColorStop(p, "rgba(255,255,255," + a + ")");
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
  });
}
export function lighting(scene, renderer) {
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMappingExposure=1.08
  scene.fog = new T.FogExp2(0x124864, 0.039);
  const moon = new T.DirectionalLight(0x76dfff, 5.1);
  moon.position.set(10, 16, -22);
  moon.target.position.set(0, 0, -8);
  scene.add(moon, moon.target, new T.HemisphereLight(0x99c9f9, 0x58445d, .64));
  const key = new T.DirectionalLight(0xffbc77, 1.04);
  key.position.set(-5, 3, 4);
  scene.add(key);
  // Cache the environment's shadow map. Movers use soft contact shadows.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  moon.castShadow = true;
  const resolution = pick(512,1024,2048);
  moon.shadow.mapSize.set(resolution, resolution);
  Object.assign(moon.shadow.camera, {
    left: -23,
    right: 23,
    bottom: -23,
    top: 23,
    near: 0.2,
    far: 65,
  });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.normalBias = 0.064;
  moon.shadow.bias = -0.00025;
  const sky = mesh(
    scene,
    new T.SphereGeometry(95, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;
 void main(){
 vec3 v=normalize(dir);
 vec2 p=(v.xy/max(.2,-v.z)-vec2(.113,.307));
 float d=length(p);
 vec3 hue=mix(vec3(.046,.23,.31),vec3(.001,.004,.027),smoothstep(.01,.51,v.y));
 float cloud=sin(55.*v.y+3.*sin(8.*v.x))+sin(146.*v.y-14.*v.x)+.55*sin(320.*v.y+22.*v.x);
 hue+=vec3(.09,.44,.66)*exp(-d*5.7)*(.91+.09*cloud);
 vec3 pearl=vec3(2.05,2.46,2.48)*(.86+.14*sin(p.y*61.+sin(p.x*50.)));
 hue+=pearl*(1.-smoothstep(.112,.115,d))*(1.-.33*smoothstep(.7,2.6,cloud));
 gl_FragColor=vec4(hue,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
    0,
    0,
    0,
  );
  sky.renderOrder = -2;
  // Capture only the HDR sky. No recursion or per-frame cubemap refresh.
  const reflectionSky=new T.Scene()
  reflectionSky.add(sky.clone())
  const env=new T.PMREMGenerator(renderer)
  let target
  function setSky(){
    if(!pick(false,true,true)) {scene.environment=null;return}
    if(!target){
      target=env.fromScene(reflectionSky,0,0.1,130)
      renderer.shadowMap.needsUpdate=true
    }
    scene.environment=target.texture
    scene.environmentIntensity=pick(0,.36,.52)
  }
  setSky()
  let lastEnvSize=resolution
  const shafts=[]
  for(let i=0;i<9;i++){
    const beam=mesh(scene,new T.PlaneGeometry(3.5,12),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{strength:{value:.1}},
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;uniform float strength;void main(){
        float a=1.-smoothstep(0.,.48-.31*v.y,abs(v.x-.5));
        gl_FragColor=vec4(.59,.79,1.,a*strength*sin(v.y*3.14159));
        #include <colorspace_fragment>
      }`}),i%2?1.7:-1.8,4,5-i*4)
    beam.rotation.z=-.59;shafts.push(beam)
  }
  const glow = glowMap();
  const mistMap = surface(256, (c, n) => {
    for (let i = 0; i < 400; i++) {
      c.globalAlpha = 0.076;
      const size = 15 + rand() * 55;
      c.drawImage(
        glow.image,
        n * 0.18 + rand() * n * 0.64 - size / 2,
        n * 0.38 + rand() * n * 0.24 - size / 2,
        size,
        size,
      );
    }
  });
  const mist = [];
  for (let j = 0; j < 12; j++) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: mistMap,
        depthWrite: false,
        color: 0xbcd7ea,
        opacity: 0.21,
        fog: false,
      }),
    );
    m.scale.set(32, 6, 1);
    m.position.set(0, j % 3 === 0 ? 2 : 0.6, 1 - j * 3.5);
    scene.add(m);
    mist.push(m);
  }
  const fire = new T.PointLight(0xff993b, 4, 5, 1.6);
  scene.add(fire);
  return (cam, t, pos, title, impact, arena=false) => {
    const next=pick(512,1024,2048)
    if(moon.shadow.mapSize.x!==next){
      moon.shadow.map?.dispose();moon.shadow.map=null;moon.shadow.mapSize.set(next,next)
      renderer.shadowMap.needsUpdate=true
    }
    if(next!==lastEnvSize){setSky();lastEnvSize=next}
    shafts.forEach((m,i)=>{
      const d=cam.position.z-m.position.z
      m.visible=!arena&&i<pick(0,9,9)&&d>3&&d<32&&(i%2===0||pick(false,false,true))
      if(m.visible)m.material.uniforms.strength.value=pick(0,.05,.094)*T.MathUtils.smoothstep(d,3,9)*(1+.14*Math.sin(t+i))
    })
    sky.position.copy(cam.position);
    key.intensity=arena?2.1:title?1.9:1.18;
    key.color.setHex(arena?0xffe8cb:0xffbc77);
    moon.intensity=arena?3.5:5.1;
    scene.fog.density=arena?.017:.039;
    fire.position.set(pos.x - 2.15, 2.2, pos.z + .8);
    fire.intensity = arena?2.2:(title ? 8.5 : 4.2) + Math.sin(t * 4) * 0.23 + Math.min(1,impact) * 7;
    mist.forEach((m, i) => {
      m.visible=!arena&&i%pick(4,2,1)===0;
      m.position.x = Math.sin(i * 21 + t * 0.133) * 7;
      m.material.opacity =
        0.155 * T.MathUtils.smoothstep(cam.position.z - m.position.z, 6, 15);
    });
  };
}

// Bake a tangent-space normal map once from tileable canvas height samples.
export function relief(map,strength){
 const src=map.image,w=src.width,h=src.height
 const data=src.getContext('2d').getImageData(0,0,w,h).data
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d'),out=c.createImageData(w,h)
 const read=(x,y)=>data[4*(((y+h)%h)*w+(x+w)%w)]/255
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const dx=strength*(read(x-1,y)-read(x+1,y)),dy=strength*(read(x,y+1)-read(x,y-1))
 const k=127/Math.hypot(dx,dy,1),i=4*(y*w+x)
 out.data[i]=128+k*dx;out.data[i+1]=128+k*dy;out.data[i+2]=128+k;out.data[i+3]=255
 }
 c.putImageData(out,0,0)
 const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.copy(map.repeat)
 return tex
}
export function weathered(type){
 const map=surface(512,(c,n)=>{
 c.fillStyle=type==='roof'?'#a5abb2':type==='red'?'#ebc2a3':'#ae9682';c.fillRect(0,0,n,n)
 for(let i=0;i<2200;i++){
 const x=rand()*n,y=rand()*n
 c.fillStyle=i%2?'#14111833':'#fff1d326'
 c.fillRect(x,y,1+rand()*2,rand()*86)
 if(type==='roof'&&y<90+32*Math.sin(x*.058)){
 c.fillStyle='#8da93899';c.beginPath();c.arc(x,y,rand()*11,0,pi*2);c.fill()
 }
 if(type==='red'&&(x<28||y<19)&&i%3===0){c.fillStyle='#fff1b6';c.fillRect(x,y,rand()*9,rand()*16)}
 }
 weather(c,n,36)
 })
 return {map,normalMap:relief(map,.48),roughnessMap:map,roughness:type==='red'?.47:.86}
}
