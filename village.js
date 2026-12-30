import {buildLanternDepth} from "./lanternDepth.js";
import {buildLanternBenchmark} from "./lanternBenchmark.js";
import {lotusLake} from "./lotus.js";
import {frostPeak} from "./frost.js";
import {bloom, frost} from "./worlds.js";
import {festival, wetLane, lilies} from "./festival.js";
import {pick} from "./quality.js";
import { TRAILHEAD } from "./layout.js";
import { sweptRoof, farRoof, bentBeam, roofHeight } from "./roofs.js";
import { stone } from "./stones.js";
import * as T from "three";
import {
  group,
  box,
  ball,
  tube,
  mesh,
  pi,
  rand,
  dark,
  cream,
  gold,
  batch,
  paint,
  texture,
} from "./models.js";
import { paving, fibres, glowMap,weathered,mossyEarth,shrineStone } from "./atmosphere.js";
const red = 0xc3361b,
  wood = 0x542d23,
  roof = 0x203341;
const bark = fibres();
const timber=weathered("bark")
for (const colour of [wood, roof, red, 0x623124, 0x773c28]) {
  const m = paint(colour);
  Object.assign(m,colour===red?weathered("red"):colour===roof?weathered("roof"):timber);
  if(colour===red)m.emissive.set(0x590b02)
  if(colour===roof)m.color.set(0x466069)
}
const paper = new T.MeshBasicMaterial({ color: 0xffcb64 });
const halos = glowMap();
const flame = new T.SpriteMaterial({
  map: halos,
  color: 0xff6010,
  transparent: true,
  opacity: 0.96,
  blending: T.AdditiveBlending,
  depthWrite: false,
});
const pool = new T.MeshBasicMaterial({
  map: halos,
  color: 0xff8732,
  transparent: true,
  opacity: 0.67,
  blending: T.AdditiveBlending,
  depthWrite: false,
});
const leaves = texture(256, 256, (c) => {
  // Layered maple clusters with larger pointed leaf silhouettes. Vary hue
  // within the canopy, instead of a flat sheet of uniform orange dots.
  for(let i=0;i<525;i++){
    const a=rand()*pi*2,r=rand()**.67*114;
    const x=128+Math.cos(a)*r,y=128+Math.sin(a)*r*.89;
    const size=3.3+rand()*5.7;
    c.save();c.translate(x,y);c.rotate(rand()*2*pi);
    c.fillStyle=frost?["#85adca","#baddf1","#f3fafc"][i%3]:bloom?["#fff1dd","#fd779b","#ffc8da","#e9628d"][i%4]:["#8e311b","#c54d28","#d77031","#a94223","#e69140","#ad522a"][i%6];
    c.beginPath();
    for(let k=0;k<10;k++){
      const angle=k*2*pi/10,rad=k%2?size*.42:size;
      c.lineTo(Math.sin(angle)*rad,Math.cos(angle)*rad);
    }
    c.closePath();c.fill();
    if(i%4===0){c.strokeStyle="#f8b25b70";c.lineWidth=.65;c.beginPath();c.moveTo(0,-size*.6);c.lineTo(0,size*.88);c.stroke();}
    c.restore();
  }
});
leaves.emissiveMap=leaves.map;
leaves.emissive.setHex(frost?0x90c0e1:bloom?0xffabba:0x9a532e);
leaves.side = T.DoubleSide;
leaves.transparent = false;
leaves.alphaTest = 0.42;
function maple(g, x, z, s) {
  const t = group(g, x, 0, z);
  t.scale.setScalar(s);
  const lean = -Math.sign(x);
  const knots = [0, 1, 2, 3, 4].map(
    (i) => new T.Vector3(lean * i * 0.47, i * 1.1, Math.sin(i * 2) * 0.3),
  );
  for (let i = 0; i < 4; i++) {
    const a = knots[i],
      b = knots[i + 1],
      mid = a.clone().lerp(b, 0.5);
    const m = tube(
      t,
      wood,
      mid.x,
      mid.y,
      mid.z,
      0.36 - i * 0.083,
      a.distanceTo(b) + 0.19,
      0.46 - i * 0.08,
      9,
    );
    m.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 1 + rand() * 2.2;
    const end = new T.Vector3(
      lean * 2.45 + r * Math.cos(a),
      4.1 + rand() * 2.5,
      r * Math.sin(a),
    );
    // Keep low branches clear of the combat camera in both orientations.
    end.x = lean * Math.min(lean * end.x, (Math.abs(x) - 3.9) / s);
    const base = knots[2 + (i % 3)];
    const twig = tube(t, wood, 0, 0, 0, 0.036, end.distanceTo(base), 0.141, 7);
    twig.position.lerpVectors(base, end, 0.5);
    twig.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      end.clone().sub(base).normalize(),
    );
    for (let j = 0; j < 3; j++) {
      const plane = mesh(
        t,
        new T.PlaneGeometry(3.1, 2.12),
        leaves,
        end.x + rand() - 0.5,
        end.y + rand() - 0.4,
        end.z + rand() - 0.5,
      );
      plane.position.y = Math.max(plane.position.y, 5.5 / s);
      plane.rotation.set(rand() * 2 - 0.9, rand() * pi, rand() - 0.5);
    }
  }
  return t;
}
function lantern(g, x, z) {
  const near=z>10.5;
  tube(g, wood, x, 0.782, z, 0.064, 1.6);
  tube(g, dark, x, 1.312, z, 0.33, 0.114);
  tube(g, near?new T.MeshBasicMaterial({color:new T.Color(1.65,.86,.28)}):paper, x, 1.645, z, 0.31, 0.586, 0.31, 8);
  const halo = new T.Sprite(flame);
  halo.position.set(x, 1.645, z + 0.42);
  halo.scale.setScalar(near?2.1:3.95);
  g.parent.add(halo);
  mesh(g, new T.PlaneGeometry(near?3.8:5.8, near?3.8:5.8), pool, x, 0.045, z).rotation.x =
    -pi / 2;
  for (let i = 0; i < 4; i++)
    tube(g, wood, x, 1.42 + i * 0.13, z, 0.318, 0.012, 0.318, 8);
  tube(g, roof, x, 2.046, z, 0.081, 0.266, 0.49, 8);
  for (let j = 0; j < 4; j++)
    tube(
      g,
      dark,
      x + 0.23 * Math.sin(0.78 + (j * pi) / 2),
      1.64,
      z + 0.23 * Math.cos(0.78 + (j * pi) / 2),
      0.025,
      0.68,
    );
}
// Eave line sits on the red band at the top of each floor.
const EAVE = 2.86;
// Built on first use, once the graphics level is known.
let nearRoof, templeRoof, skyline;
// Small gold knobs on the roof tips need few faces.
const knob = new T.SphereGeometry(1, 8, 6);
const lanternBody = new T.SphereGeometry(1, 12, 9);
function house(g, x, z, floors) {
  nearRoof ??= sweptRoof({ rows: pick(4, 6, 8), tile: pick(0.5, 0.36, 0.3) });
  // The shrine hall gets deeper eaves and a stronger upturn than the houses.
  templeRoof ??= sweptRoof({ width: 7.7, depth: 5.7, rise: 1.35, lift: 0.78, rows: pick(4, 6, 8), tile: pick(0.5, 0.36, 0.3) });
  const top = floors > 2 ? templeRoof : nearRoof;
  for (let i = 0; i < floors; i++) {
    const h = group(g, x, i * 2.69, z);
    h.scale.setScalar(1 - i * 0.079);
    box(h, 0x8a6a52, 0, 1.48, 0, 4.62, 2.96, 3.5);
    for (let j = -2; j <= 2; j++)
      box(h, wood, j * 1.15, 1.47, 1.762, 0.13, 2.975, 0.155);
    for (const j of [-1, 1]) {
      box(h, wood, j * 2.31, 1.48, 0, 0.134, 2.94, 0.174);
      box(h, paper, j * 1.73, 1.46, 1.778, 0.876, 1.36, 0.069);
      for (let k = 0; k < 4; k++)
        box(h, wood, j * 1.73, 0.82 + k * 0.44, 1.85, 0.91, 0.069, 0.07);
      // Round red paper lantern with dark caps at the porch corners.
      mesh(h, lanternBody, 0xc03b18, j * 2.4, 2.25, 2.12).scale.set(0.3, 0.4, 0.3);
      for (const c of [-1, 1]) tube(h, wood, j * 2.4, 2.25 + c * 0.39, 2.12, 0.13, 0.07, 0.13, 8);
    }
    box(h, wood, 0, 1.14, 1.8, 1.98, 2.28, 0.137);
    for (let j = -3; j <= 3; j++)
      box(h, 0x5f3740, j * 0.261, 1.145, 1.877, 0.065, 2.29, 0.07);
    box(h, red, 0, 2.72, 0, 5.43, 0.274, 4.156);
    for (const dir of [-1, 1]) {
      for (let j = -6; j <= 6; j++) {
        box(h, wood, dir * 2.36, 1.51, j * 0.25, 0.116, 2.51, 0.059);
      }
      box(h, 0xd3803a, dir * 2.32, 1.41, 0, 0.05, 1.49, 3.12);
      for (let j = 0; j < 6; j++)
        box(h, wood, dir * 2.39, 0.66 + j * 0.3, 0, 0.11, 0.064, 3.21);
    }
    // Swept tiled roof: a hipped roof that falls in a curve from the ridge
    // and lifts at the corners, with gold tips at each corner.
    mesh(h, top, roof, 0, EAVE, 0);
    const { half, height, w, d, lift } = top.userData.ridge;
    box(h, roof, 0, EAVE + height + 0.06, 0, half * 2 + 0.34, 0.2, 0.26);
    for (const s of [-1, 1]) {
      mesh(h, knob, gold, s * (half + 0.2), EAVE + height + 0.2, 0).scale.set(0.09, 0.16, 0.09);
      for (const t of [-1, 1])
        mesh(h, knob, gold, s * (w - 0.06), EAVE + lift + 0.01, t * (d - 0.05)).scale.setScalar(0.075);
    }
    // Round gold tile ends along the front and back eaves (Medium and High).
    if (pick(false, true, true)) for (let x = -w + 0.55; x < w - 0.3; x += 1.1)
      for (const t of [-1, 1]) {
        const y = EAVE + roofHeight({ rise: height, lift }, 0, Math.abs(x) / w, 1) - 0.02;
        mesh(h, knob, gold, x, y, t * (d + 0.01)).scale.set(0.07, 0.07, 0.03);
      }
  }
  tube(g, gold, x, 2.69 * floors + 1.82, z, 0.02, 1.74, 0.153);
}
function gate(g, z) {
  for (const s of [-1, 1]) {
    tube(g, red, s * 2.89, 2.731, z, 0.182, 5.46, 0.25);
    tube(g, dark, s * 2.89, 0.41, z, 0.262, 0.82, 0.303);
  }
  box(g, red, 0, 4.24, z, 7.62, 0.27, 0.29);
  // The top rails sweep up at both ends instead of tilted end blocks.
  mesh(g, bentBeam(8.4, 0.4, 0.47, 0.36), red, 0, 5.264, z);
  mesh(g, bentBeam(9.1, 0.276, 0.84, 0.44), roof, 0, 5.573, z);
  box(g, gold, 0, 4.87, z, 0.997, 1.37, 0.43);
  box(g, dark, 0, 4.87, z, 0.827, 1.19, 0.491);
  for (let i = -1; i <= 1; i++)
    ball(
      g,
      gold,
      i * 0.207,
      4.91 - Math.abs(i) * 0.201,
      z + 0.25,
      0.088,
      0.259,
      0.044,
    ).rotation.z = -i * 0.57;
}
export function village(scene,artisanArt=null,depthArt=null) {
  if(bloom)return lotusLake(scene,maple);
  if(frost)return frostPeak(scene);
  const g = group(scene);
  const pavingMat = paving();
  if(depthArt){const lacquer=paint(red);lacquer.color.setHex(0xa54432);lacquer.emissive.setHex(0x290903);lacquer.roughness=.68;}
  const pebbles = [1, 2, 3, 4].map((n) => stone(n, pick(1, 2, 2)));
  const land=mossyEarth();
  const leavesPos=[],leavesIndex=[];
  // Four sharply tapered curved ribbons (32 triangles per clump). Organic
  // rice shoots rather than rows of solid geometric spikes.
  for(let l=0;l<4;l++){
    const ang=l*2.399,dx=Math.cos(ang),dz=Math.sin(ang),base=leavesPos.length/3;
    for(let k=0;k<=4;k++){
      const f=k/4,w=.062*Math.sin(Math.PI*f)**.65+.009*(1-f);
      const r=.10*f+.31*f*f,y=(.78-.10*l)*f-.14*f*f*f;
      leavesPos.push(dx*r-dz*w,y,dz*r+dx*w, dx*r+dz*w,y,dz*r-dx*w);
      if(k>0){const n=base+k*2;leavesIndex.push(n-2,n-1,n,n-1,n+1,n);}
    }
  }
  const riceClump=new T.BufferGeometry();
  riceClump.setAttribute("position",new T.Float32BufferAttribute(leavesPos,3));
  riceClump.setIndex(leavesIndex);riceClump.computeVertexNormals();
  for(const colour of [0x859b44,0x9caa51,0xabb360,0x789648])paint(colour).side=T.DoubleSide;
  const fieldPaddies=new T.MeshStandardMaterial({color:0x486f54,roughness:.5,metalness:.14});
  const lanterns=festival(scene,!!artisanArt);
  const flowers=lilies(scene);
  wetLane(pavingMat);
  if(!depthArt)for (let i = 0; i < 38; i++) {
    const x = ((i % 19) - 9) * 4.7,
      z = -43 - rand() * 15;
    const peak = new T.ConeGeometry(6 + rand() * 6, 15 + rand() * 21, 13, 15);
    const pos = peak.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const y = pos.getY(j);
      pos.setX(j, pos.getX(j) + Math.sin(y * 0.44 + i) * 1.26 + rand() * 0.69);
      pos.setZ(j, pos.getZ(j) + Math.cos(y * 0.64) * 0.76);
    }
    peak.computeVertexNormals();
    mesh(g, peak, 0x15283d, x, -7, z);
  }
  const water = new T.MeshStandardMaterial({
    color: 0x1e4c54,
    bumpMap: bark.clone(),
    bumpScale: 0.097,
    roughness: 0.21,
  });
  water.bumpMap.repeat.set(32,96)
  water.metalness=.44
  const ripple={value:0}
  water.onBeforeCompile=s=>{
    s.uniforms.ripple=ripple
    s.fragmentShader='uniform float ripple;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 w=(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec2 river=cameraPosition.xz-w.xz;
      float r=sin(river.y*26.+ripple)*.12+sin(river.y*42.-ripple)*.07;
      float light=exp(-4.*abs(abs(river.x+r)-3.34));
      outgoingLight+=vec3(1.,.35,.08)*light*(.32+r);
      #include <opaque_fragment>
    `)
  }
  box(g, water, 0, -0.53, -7, 90, 0.18, 90);
  for (const z of [6, -22]) {
    box(g, 0x413634, 0, -1.04, z, 20, 1.88, 22);
    box(g, land, 0, -0.13, z, 20.1, 0.26, 22);
    // The shrine has a broad open court rather than a narrow village lane.
    if(z===6)box(g,pavingMat,0,-.032,z,5.15,.09,22);
    else box(g,pavingMat,0,-.032,-13.6,5.15,.09,5.2);
    for (let j = 0; j < 245; j++) {
      const x = (rand() - 0.5) * 10;
      if(z===-22)continue;
      const m = mesh(
        g,
        new T.OctahedronGeometry(1),
        [0xac411c, 0xdb712e, 0xa32713][j % 3],
        x,
        0.036,
        z + rand() * 22,
      );
      m.scale.set(0.034, 0.009, 0.083);
      m.rotation.y = rand() * pi;
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 33; i++) {
        if((z===-22&&z-10.66+i*.666<-16.1)||(artisanArt&&z===6))continue;
        box(
          g,
          0x565455,
          side * 2.61,
          0.015,
          z - 10.66 + i * 0.666,
          0.26,
          0.13,
          0.64,
        );
        // Rounded bank stones, some with a mossy top colour.
        const rock = mesh(
          g,
          pebbles[i % pebbles.length],
          i % 3 ? 0x4a5049 : 0x56603f,
          side * (4.9 + rand() * 0.51),
          0.05,
          z - 10.66 + i * 0.666,
        );
        rock.scale.set(0.56, 0.24 + rand() * 0.55, 0.53);
        rock.rotation.y = i * 2.399;
      }
    for (const s of [-1, 1]) {
      for (let j=0;j<5;j++) if((z!==-22||z-9+j*4.5>-16)&&!(artisanArt&&z===6&&z-9+j*4.5>10.5))lantern(g,s*3.34,z-9+j*4.5);
      for (let i = 0; i < 3; i++)
        if(!depthArt&&!(artisanArt&&z===6&&i===2&&s<0))maple(g, s * (z===-22?15.8+rand():s>0&&z===6&&i>0?14.4+rand():5.7+rand()), z - 10 + i * 8, 0.86 + rand() * 0.27);
      for (let i = 0; i < 4; i++) {
        const x = s * (12.54 + i * 4.81),
          y = i * 0.74;
        box(g, 0x30432d, x, y - 0.68, z, 4.83, 1.26, 22);
        box(g, fieldPaddies, x, y - 0.07, z, 4.31, 0.088, 21.5);
        for (let j = 0; j < 96; j++) {
          const plant=mesh(g,riceClump,[0x859b44,0x9caa51,0xabb360,0x789648][j%4],
            x+(j%4)-1.54+.14*Math.sin(j*13.5),y-.019,
            z-10+Math.floor(j/4)*.866+.12*Math.cos(j*12.7));
          plant.rotation.y=j*2.399;
          plant.scale.setScalar(.78+.27*Math.sin(j*4.13)**2);
        }

      }
    }
  }
  // Lantern approach and the hidden Jade Garden: real walkable surfaces.
  // The ground runs on past the start, so the camera behind Riku stands on the
  // path and the trailhead fence and its lanterns sit behind the camera, not
  // across the bottom of the first view.
  box(g,0x413634,0,-1.04,TRAILHEAD.groundZ,12,1.88,TRAILHEAD.groundDepth);
  box(g,land,0,-.13,TRAILHEAD.groundZ,12.1,.26,TRAILHEAD.groundDepth);
  box(g,pavingMat,0,-.032,TRAILHEAD.groundZ,5.7,.09,TRAILHEAD.groundDepth);
  for(const side of [-1,1]){
    for(const z of TRAILHEAD.lanterns)if(!artisanArt||z===32.6||side===1&&z===22.7||side===-1&&z===18.2)lantern(g,side*3.34,z);
    if(!artisanArt){if(!depthArt)maple(g,side*5.25,21.8,.82);
    for(let i=0;i<12;i++)box(g,0x625648,side*2.9,.025,17.3+i*.68,.27,.16,.62); }
  }
  // Low fence marks the trailhead.
  for(const x of [-4.4,-2.2,0,2.2,4.4])box(g,wood,x,.45,TRAILHEAD.fence,.16,.9,.16);
  box(g,red,0,.62,TRAILHEAD.fence,9.1,.16,.19);
  // Raised stone courtyard joins the existing island without crossing water.
  box(g,0x413634,8.65,-.85,7.15,8.2,1.6,5.8);
  box(g,pavingMat,8.65,-.025,7.15,8.2,.09,5.8);
  for(const z of [4.45,9.85]){
    box(g,0x6f6855,8.65,.17,z,8.1,.34,.24);
    for(const x of z>9?[12.58]:[6,9.1,12.35])lantern(g,x,z);
  }
  box(g,0x6f6855,12.68,.22,7.15,.28,.44,5.6);
  for(let i=0;i<5;i++){
    const x=6.0+i*1.4;
    const stone=mesh(g,new T.RingGeometry(.52,.57,24),0xd4ab75,x,.033,7.2);
    stone.rotation.x=-pi/2;
  }
  const updateStreet=artisanArt?(()=>{}):streets(scene,false)
  if(!depthArt)for(const x of [-12,15,-21]){
    const z=-38-Math.abs(x)*.21
    for(let i=0;i<6;i++){
      const radius=5.6-i*.56
      box(g,0x24354a,x,3+i*2.5,z,radius,2.7,radius)
      mesh(g,farRoof({width:radius*1.45,depth:radius*1.45,rise:1.05,lift:.55,hip:1,tile:radius*.36}),0x14243a,x,4.35+i*2.5,z)
    }
    tube(g,0x14243a,x,19,z,.03,5,.26)
  }
  if(!depthArt)house(g, 0, -32, 4);
  for (let i = 0; i < 18; i++){
    box(
      g,
      i % 2 ? 0x623124 : 0x773c28,
      0,
      -0.061,
      -5.17 - i / 3,
      4.6,
      0.21,
      0.324,
    );
    if(depthArt){for(const x of [-1.94,1.94]){
      // Subtle old iron rivets at deck edges, level with the walking surface.
      tube(g,0x83745d,x,.051,-5.17-i/3,.027,.014,.027,7);
    }}
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x=s*2.25,z=-5-i*1.5
      box(g, red, x, 0.48, z, 0.154, 1.06, 0.154)
      tube(g, gold, x, 1.02, z, .122, .056, .122, 8)
      tube(g, roof, x, 1.12, z, .023, .16, .13, 8)
    }
    for(let i=0;i<20;i++)
      box(g, red, s*2.25,.45,-5.15-i*.3,.074,.68,.074)
    box(g, red, s*2.25,.18,-8,.18,.11,6.15)
    box(g, gold, s*2.25,.93,-8,.172,.034,6.15)
    box(g, red, s * 2.25, 0.838, -8, 0.197, 0.152, 6.15);
  }
  const arch = group(scene);
  gate(arch, -4.8);
  batch(arch);
  gate(g, -28);
  // Wide, uncluttered shrine floor. The north-up camera can see the whole
  // duel from either side without trees, lamp bodies or grass masking tells.
  const courtMat=new T.MeshStandardMaterial({color:0x514c45,roughness:.91,metalness:.03});
  box(g,courtMat,0,.012,-21.8,11.9,.035,11.7);
  const stoneMats=[0xb3a799,0xb6aa9c,0xbcaf9f,0xaea597,0xc0ad98].map(color=>new T.MeshStandardMaterial({color,roughness:.92}));
  // Small tonal variations are intentional, not random geometry noise. Add
  // subtle wear to all tiles with a shared map, without generating new assets.
  const worn=shrineStone();
  for(const mat of stoneMats){mat.map=worn.map;mat.normalMap=worn.normalMap;mat.normalScale.set(.16,.16);}
  for(let iz=0;iz<12;iz++)for(let ix=0;ix<12;ix++){
    const x=-5.5+ix,z=-27.3+iz;
    box(g,stoneMats[(ix*17+iz*11+ix*iz)%stoneMats.length],x,.035,z,.968,.022,.968);
  }
  // A darker medallion and engraved rice crest form a readable battle stage.
  const disc=new T.MeshStandardMaterial({color:0x857761,map:worn.map,normalMap:worn.normalMap,roughness:.85});
  const rimMat=new T.MeshStandardMaterial({color:0x504940,roughness:.82});
  const courtSurfaces=new Set([courtMat,disc,rimMat,...stoneMats]);
  tube(g,rimMat,0,.073,-21.8,4.48,.027,4.48,64);
  tube(g,disc,0,.094,-21.8,4.15,.013,4.15,64);
  const shrineLamp=new T.MeshBasicMaterial({color:0xffce86});
  for(const side of [-1,1]){
    for(const z of [-25.7,-20.6,-17.3]){
      const x=side*6.45;
      box(g,0x5f5b55,x,.15,z,.66,.30,.66);
      box(g,0x5f5446,x,.46,z,.32,.62,.32);
      box(g,shrineLamp,x,.77,z,.45,.20,.45);
      for(const ax of [-1,1])for(const az of [-1,1])box(g,0x694830,x+ax*.23,.77,z+az*.23,.06,.25,.06);
      box(g,0x363d3a,x,.94,z,.64,.12,.64);
      mesh(g,new T.ConeGeometry(.48,.24,4),0x41433d,x,1.08,z).rotation.y=Math.PI/4;
    }
    // A low stone border means the edge is obvious without obstructing sight.
    box(g,0x585952,side*5.63,.12,-21.8,.18,.19,11.6);
    box(g,0x863d2b,side*5.63,.225,-21.8,.20,.045,11.6);
  }
  tube(g,0x716c59,-6.1,.035,-20.8,.85,.09,.85,16);
  tube(g,0xb59b6d,-6.1,.091,-20.8,.75,.02,.75,16);
  // Sparse gold inlay, deliberately separate from the red damage telegraph.
  const crestGold=new T.MeshStandardMaterial({color:0xbd9c60,roughness:.65,metalness:.23});
  for(const side of [-1,0,1]){
    const stamp=mesh(g,new T.CircleGeometry(1,32),crestGold,side*.76,.105,-21.8+(side?.15:-.22));
    stamp.rotation.x=-Math.PI/2;stamp.scale.set(.28,.95,1);stamp.rotateZ(-side*.6);
  }
  for (let i = 0; i < 25; i++)
    box(
      g,
      0x7b979f,
      rand() * 32 - 16,
      -0.425,
      -5 - rand() * 6,
      0.34 + rand() * 1.6,
      0.024,
      0.083,
    );
  for (let i = 0; i < 5; i++) {
    const ring = mesh(
      g,
      new T.RingGeometry(3.80 + i * 0.19, 3.827 + i * 0.19, 90),
      0xb89d69,
      0,
      .105,
      -21.8,
    );
    ring.rotation.x = -pi / 2;
  }
  for (let j = 0; j < 36; j++) {
    const a = (2 * pi * j) / 36;
    box(
      g,
      gold,
      4.27 * Math.sin(a),
      .108,
      -21.8 + 4.27 * Math.cos(a),
      0.09,
      0.012,
      0.39,
    ).rotation.y = a;
  }
  const ornamentMat=new T.MeshStandardMaterial({color:0x8c7654,roughness:.68,metalness:.1});
  for(const side of [-1,1]){
    for(const z of [-26.65,-17.08]){
      const rosette=group(g,side*4.95,.055,z);
      const disk=mesh(rosette,new T.RingGeometry(.24,.34,32),ornamentMat,0,0,0);
      disk.rotation.x=-pi/2;
      for(let i=0;i<6;i++){
        const a=i*pi/3;
        const petal=mesh(rosette,new T.CircleGeometry(.1,12),ornamentMat,.14*Math.cos(a),0,.14*Math.sin(a));
        petal.rotation.x=-pi/2;
      }
    }
  }
  // Moonlit silvergrass at the outer edges of each safe path.
  const tufts=new T.Group()
  const blade = new T.ConeGeometry(0.043, 1, 3);
  for (const z of [6, -22])
    for (const side of [-1, 1]) {
      for (let i = 0; i < 190; i++) {
        const x = side * (2.92 + rand() * 2.46),
          pz = z + rand() * 22 - 11;
        if(z===-22&&pz<-16.1||artisanArt&&z===6&&Math.abs(x)<4.96)continue;
        const height = 0.21 + rand() * 0.48;
        for (let j = -1; j <= 1; j++) {
          const m = mesh(
            tufts,
            blade,
            j ? 0x6d7139 : 0x979153,
            x,
            height * 0.39,
            pz + j * 0.04,
          );
          m.scale.y = height;
          m.rotation.z = j * 0.43 + rand() * 0.4;
        }
        if (i % 3 === 0) {
          const plume = mesh(tufts, blade, 0xead29f, x + 0.14, height, pz);
          plume.scale.set(0.67, 0.33, 0.67);
          plume.rotation.z = -0.27;
        }
      }
    }
  const wind=meadow(scene,blade,tufts.children)
  batch(g);
  // Bake contact occlusion into static vertices at the foot of vertical
  // surfaces and under eaves. No full-screen depth pass on mobile.
  for (const o of g.children) {
    const courtSurface=courtSurfaces.has(o.material);
    if(o.material.isMeshStandardMaterial && o.material!==water && o.material!==pavingMat){
      const {position,normal}=o.geometry.attributes
      const tint=new T.BufferAttribute(new Uint8Array(position.count*3),3,true)
      for(let k=0;k<position.count;k++){
        const down=Math.max(0,-normal.getY(k))
        const base=1-T.MathUtils.smoothstep(position.getY(k),0,.86)
        const light=1-pick(.21,.29,.34)*Math.max(down,base*(1-Math.abs(normal.getY(k))))
        tint.setXYZ(k,light,light,light)
      }
      o.geometry.setAttribute('color',tint)
      o.material=o.material.clone()
      o.material.vertexColors=true
    }
    o.castShadow =
      !courtSurface && o.material !== pool && o.material !== paper && o.material !== water;
    o.receiveShadow = !courtSurface;
  }
  const artisanQuarter=buildLanternBenchmark(scene,artisanArt);
  const valleyDepth=buildLanternDepth(scene,depthArt);
  // A single point cloud adds drifting fireflies along the banks.
  const dust=new T.InstancedMesh(new T.PlaneGeometry(.21,.21),new T.MeshBasicMaterial({
    map:halos,color:0xffcc68,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }),380)
  for(let i=0;i<380;i++)
    dust.setMatrixAt(i,new T.Matrix4().makeTranslation((rand()-.5)*13,rand()**2*4,rand()*43-31))
  scene.add(dust)
  const leaf=new T.Shape()
  leaf.moveTo(0,-.07)
  for(let i=0;i<=8;i++){
    const a=(i-4)*.64,r=i%2?.025:.064
    leaf.lineTo(Math.sin(a)*r,Math.cos(a)*r)
  }
  leaf.closePath()
  const petals = new T.InstancedMesh(
    new T.ShapeGeometry(leaf),
    new T.MeshBasicMaterial({ color: frost?0xc7f6ff:bloom?0xffb6dc:0xff963c, side: T.DoubleSide }),
    230,
  );
  scene.add(petals);
  const p = new T.Object3D();
  const petalsAt = (t,q,cam,arena=false) => {
    lanterns(t,cam,arena)
    flowers()
    updateStreet(cam)
    artisanQuarter?.userData.update?.(t)
    valleyDepth?.userData.update?.(t)
    wind(q,t)
    const opening=artisanQuarter&&q.z>10.45;
    dust.count=arena?0:opening?pick(35,95,150):pick(90,230,380)
    petals.count=arena?0:opening?pick(28,70,115):pick(54,135,230)
    ripple.value=t*pick(1,1.6,2.1)
    water.bumpMap.offset.y=t*.028
    petals.frustumCulled=false
    const warmth=1+pick(.025,.06,.1)*(Math.sin(t*4.7)+.37*Math.sin(t*10.1))
    pool.opacity=(depthArt?.36:.67)*warmth
    flame.opacity=(depthArt?.61:.91)*warmth
    paper.color.setRGB((depthArt?2.4:4.6)*warmth,.88*warmth,.12)

    dust.position.set(
      0.43 * Math.cos(t * 0.32),
      0.15 + 0.15 * Math.sin(t * 0.77),
      Math.sin(t * 0.38),
    );
    for (let i = 0; i < petals.count; i++) {
      p.position.set(
        ((i * 7.7 + t * 0.8) % 24) - 12,
        8 - ((i * 1.32 + t * 0.65) % 8),
        ((i * 7.319) % 55) - 30 + Math.sin(i + t),
      );
      p.rotation.set(t + i, i + t * 0.8, i);
      p.scale.set(frost?.57:1.4, frost?.57:1, 1);
      p.updateMatrix();
      petals.setMatrixAt(i, p.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
  };
  return { petals: petalsAt, arch };
}

// Each material uses one draw for all nearby houses of the same height.
// Far roofs and walls share a simpler silhouette.
function streets(scene,artisan=false){
  const rows=[]
  for(const floors of [1,2]){
    const plots=[]
    for(const x of [-7.66,7.66]) for(const z of floors===1?[11,-15]:[2,-25])
      if(!artisan||(z!==11&&z!==2))plots.push(new T.Matrix4().makeTranslation(z<=-15?Math.sign(x)*13.2:x>0&&(z===11||z===2)?15.8:x,0,z))
    const near=new T.Group(),far=new T.Group()
    house(near,0,0,floors)
    for(let i=0;i<floors;i++){
      box(far,wood,0,1.5+i*2.69,0,4.65,3,3.52)
      box(far,paper,0,1.6+i*2.69,1.77,3.8,.72,.04)
      mesh(far,skyline??=farRoof(),roof,0,EAVE+i*2.69,0)
    }
    for(const model of [near,far]){
      batch(model)
      const parts=model.children.map(o=>{
        const m=new T.InstancedMesh(o.geometry,o.material,plots.length)
        m.castShadow=model===near && o.material!==paper
        m.receiveShadow=true
        m.frustumCulled=false
        scene.add(m)
        return m
      })
      rows.push({parts,plots,close:model===near,mask:-1})
    }
  }
  return cam=>{
    for(const row of rows){
      let mask=0
      row.plots.forEach(({elements:e},i)=>{
        if((Math.abs(cam.position.z-e[14])<pick(16,23,32))===row.close)mask|=1<<i
      })
      if(mask===row.mask)continue
      row.mask=mask
      for(const m of row.parts){
        m.count=0
        row.plots.forEach((mat,i)=>{if(mask&(1<<i))m.setMatrixAt(m.count++,mat)})
        m.instanceMatrix.needsUpdate=true
      }
    }
  }
}
function meadow(scene,blade,tufts){
 const field=new T.InstancedMesh(blade,new T.MeshLambertMaterial(),tufts.length)
 field.receiveShadow=true
 const wind={value:new T.Vector4()}
 field.material.onBeforeCompile=s=>{
   s.uniforms.wind=wind
   s.vertexShader='uniform vec4 wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    vec2 away=instanceMatrix[3].xz-wind.xy;
    float sway=sin(wind.z*2.+instanceMatrix[3].z*1.65)*.07;
    transformed.xz+=(position.y+.5)*(away*(1.-smoothstep(.0,1.3,length(away)))*.65+vec2(sway,0.))*wind.w;
   `)
 }
 tufts.forEach((m,i)=>{
   m.updateMatrix()
   field.setMatrixAt(i,m.matrix)
   field.setColorAt(i,m.material.color)
 })
 scene.add(field)
 return (q,t)=>wind.value.set(q.x,q.z,t,pick(.45,.75,1))
}
