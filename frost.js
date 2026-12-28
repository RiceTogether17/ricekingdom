import * as T from "three";
import { group, box, tube, mesh, ball, batch, texture, pi } from "./models.js";
import { pick } from "./quality.js";

// Layout follows the existing traversal contract and saved checkpoints:
// three flat battle ledges, an optional east terrace, and a narrow ice bridge.
// Tall scenery is beyond the camera's reachable volume. Nothing overhangs the
// walkable space (including the east terrace) or conceals a charging enemy.
export const frostDecks = [
  {x:0,z:17.93,w:10.7,d:15.0,cut:.5},
  {x:0,z:2.98,w:10.7,d:15.12,cut:.5},
  {x:8.85,z:7.15,w:8.3,d:5.7,cut:.35},
  {x:0,z:-8,w:4.3,d:7.5,cut:.2},
  {x:0,z:-13.78,w:10.7,d:4.8,cut:.35},
  {x:0,z:-22.4,w:12.7,d:12.8,cut:.45},
];
export const frostNames = {
  little:"Iceback", scout:"Rime scout", runner:"Snow stalker",
  shield:"Glacier shell", captain:"Frost champion", guardian:"Crystal tyrant",
};
const iceDark=0x254a68,snow=0xcce5ee,iceBlue=0x469bbb,shale=0x344b67;
const ice=new T.MeshStandardMaterial({color:0x5d9bab,metalness:.19,roughness:.35});
const blue=new T.MeshStandardMaterial({color:0x58b8dc,roughness:.33,metalness:.14});
const opal=new T.MeshStandardMaterial({color:0xbedce7,roughness:.52,metalness:.08});
const glow=new T.MeshBasicMaterial({color:0xaaf4ff});

function plate(g,{x,z,w,d,cut},y,depth,color){
  const shape=new T.Shape();
  const pts=[[-w/2+cut,-d/2],[w/2-cut,-d/2],[w/2,-d/2+cut],[w/2,d/2-cut],[w/2-cut,d/2],[-w/2+cut,d/2],[-w/2,d/2-cut],[-w/2,-d/2+cut]];
  pts.forEach(([a,b],i)=>shape[i?"lineTo":"moveTo"](a,b));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  const o=mesh(g,geo,color,x,y-depth,z);o.rotation.x=-pi/2;return o;
}
const hash=n=>((Math.sin(n*73.172+11.41)*43758.5453)%1+1)%1;
function crystal(g,x,z,h,lean=0){
  for(let j=-1;j<=1;j++){
    const o=mesh(g,new T.OctahedronGeometry(1),j?ice:blue,x+j*h*.23,h*(j?.27:.44),z+.11*j);
    o.scale.set(h*.15,h*(j?.30:.52),h*.16);o.rotation.z=lean-j*.49;
  }
  const p=mesh(g,new T.OctahedronGeometry(1),glow,x+.04,h*.81,z+.03);
  p.scale.set(h*.045,h*.11,h*.046);
}
function cairn(g,x,z){
  // Snowcapped trail lights, short enough to see past in an elevated duel.
  tube(g,iceDark,x,.12,z,.35,.24,.39,6);
  tube(g,ice,x,.4,z,.22,.36,.29,6);
  tube(g,glow,x,.66,z,.14,.14,.14,6);
  mesh(g,new T.ConeGeometry(.37,.24,6),snow,x,.86,z);
}
function mountain(g,x,z,r,h,seed){
  const geom=new T.ConeGeometry(r,h,7,2);
  const m=mesh(g,geom,[shale,0x3b607b,0x2c4e6c][seed%3],x,h*.5-5.5,z);
  m.rotation.y=seed*.93;m.rotation.z=(hash(seed)-.5)*.23;
  const top=mesh(g,new T.ConeGeometry(r*.45,h*.46,7),snow,x,h*.77-5.5,z);
  top.rotation.copy(m.rotation);
  // Lateral ice face, not walkable scenery.
  const seam=mesh(g,new T.OctahedronGeometry(1),iceDark,x+r*.44,h*.22-4,z+r*.34);
  seam.scale.set(r*.51,h*.51,r*.32);seam.rotation.z=.24;
}
function obelisk(g,x,z){
  tube(g,iceDark,x,.45,z,.97,.9,1.13,6);
  tube(g,opal,x,1.24,z,.72,.7,.86,6);
  tube(g,ice,x,3.2,z,.55,3.25,.68,6);
  tube(g,blue,x,4.9,z,.10,.75,.55,6);
  mesh(g,new T.OctahedronGeometry(.31),glow,x,5.55,z);
  for(let j=0;j<6;j++){
    const a=j*pi/3;const o=box(g,glow,x+.6*Math.sin(a),2.6,z+.6*Math.cos(a),.14,.82,.14);
    o.rotation.y=a;o.rotation.z=.1;
  }
}
export function frostPeak(scene){
  const land=group(scene),far=group(scene),arch=group(scene);
  const slate=texture(512,512,c=>{
    c.fillStyle="#50748d";c.fillRect(0,0,512,512);
    for(let i=0;i<1100;i++){
      c.fillStyle=i%3?"#a8d0da24":"#1e445254";
      const x=hash(i)*512,y=hash(i+512)*512;
      c.fillRect(x,y,2+hash(i+1231)*14,1+hash(i+42)*5);
    }
    // Fine stylised direction veins, not hazards or misleading cracks.
    for(let i=0;i<20;i++){
      c.strokeStyle="#d2f0ee42";c.lineWidth=.8;
      const x=hash(i+23)*512,y=hash(i+19)*512;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+66,y+11);c.lineTo(x+120,y+42);c.stroke();
    }
  });
  slate.roughness=.68;slate.metalness=.07;
  // The deep blue glacial valley is a long way below the snow ledges.
  box(far,0x274f72,0,-7.2,0,93,.24,99);
  for(let i=0;i<12;i++){
    const sign=i%2?1:-1,x=sign*(23+hash(i+12)*17),z=34-i*6.35;
    mountain(far,x,z,9+hash(i+17)*7,18+hash(i+8)*18,i+2);
  }
  for(let i=0;i<8;i++)mountain(far,-40+i*12,-54-hash(i+111)*12,8+hash(i)*9,23+hash(i+19)*21,40+i);
  // Layered exposed cliff strata carry each terrace. The broad flat top is
  // deliberately darker than the snowy edge for high contrast combat cues.
  for (const [i,d] of frostDecks.entries()){
    if(i!==3){
      // Taper into the glacial valley, so these are exposed mountain
      // terraces rather than thin platforms hovering over the water.
      plate(land,{...d,w:d.w*.83,d:d.d*.82},-1.0,3.55,0x29455f);
      plate(land,{...d,w:d.w*.62,d:d.d*.63},-4.4,2.85,0x365875);
      for(const side of [-1,1])for(let k=0;k<Math.max(2,Math.floor(d.d/3));k++){
        const x=d.x+side*(d.w*.41),z=d.z-d.d*.36+k*(d.d*.72)/Math.max(1,Math.max(2,Math.floor(d.d/3))-1);
        const b=mesh(land,new T.DodecahedronGeometry(1,0),k%2?0x375975:0x294961,x,-2.1,z);
        b.scale.set(.85+hash(k+i)*.7,1.3+hash(k+22)*.9,1.0+hash(k+30)*.55);
        b.rotation.z=side*.25;b.rotation.y=k*2.399;
      }
    }
    plate(land,d,-.04,1.0,0x375574);
    plate(land,{...d,w:d.w+.17,d:d.d+.16},-.16,.13,iceBlue);
    plate(land,{...d,w:d.w+.40,d:d.d+.32},-.01,.15,snow);
    plate(land,{...d,w:d.w-.22,d:d.d-.18},.025+i*.001,.09,i===3?ice:slate);
    if(i===3){
      for(let j=0;j<11;j++){
        const z=-4.5-j*.68;
        box(land,0x9ecddd,0,.033,z,3.46,.012,.033);
        for (const s of [-1,1])box(land,snow,s*1.94,.075,z,.16,.10,.55);
      }
      // Underslung ice buttresses taper into the gorge.
      for(const z of [-5.4,-7.9,-10.35]){
        const o=mesh(land,new T.ConeGeometry(1.3,3.2,5),blue,0,-1.87,z);o.rotation.z=pi;
      }
    }else{
      for(const s of [-1,1]){
        for(let j=0;j<Math.floor(d.d/2);j++){
          const z=d.z-d.d*.5+1+j*1.9;
          if(i<2&&s>0&&z>4&&z<10)continue;
          if(i===2&&s<0)continue;
          const x=d.x+s*(d.w*.5-.12);
          const o=mesh(land,new T.DodecahedronGeometry(1,0),j%3===0?iceDark:ice,x,-.55,z);
          o.scale.set(.92,.98,.86);o.rotation.y=j*1.79;
          // Snow bevels remain below the camera-to-body sightlines.
          if(i!==5&&j%2===0)crystal(land,x+s*.28,z,.58+hash(j+i)*.24);
        }
      }
    }
  }
  // Where the terrain modules join, a flush inset supports the entire
  // walkable width and covers bevels rather than leaving a false crevasse.
  for(const z of [10.43,-11.52,-16.0])
    box(land,slate,0,.004,z,z===-11.52?3.55:9.7,.046,.38);
  box(land,ice,0,.006,-4.48,3.54,.055,.55);
  box(land,slate,5.0,.006,7.15,.78,.056,4.7);
  // Route motifs: diamond tessellation in the foothills, a frosted causeway
  // and a large octagonal compass rosette on the summit.
  for(let z=24;z>-4;z-=1.6)for(const s of [-1,1]){
    const mark=mesh(land,new T.RingGeometry(.12,.17,4),0x8fc5d6,s*2.9,.038,z);
    mark.rotation.x=-pi/2;mark.rotation.z=pi/4;
  }
  for(const z of [17,0,-13.8,-22.0,7.15]){
    const x=z===7.15?9.7:0,r=z===-22?4.5:z===7.15?2.6:3.4;
    for(const k of [.89,1])mesh(land,new T.RingGeometry(r*k-.055,r*k,8),0xb8ced6,x,.043,z).rotation.x=-pi/2;
    for(let j=0;j<8;j++){
      const a=j*pi/4;
      const m=mesh(land,new T.RingGeometry(.39,.48,4),iceDark,x+r*.8*Math.sin(a),.046,z+r*.8*Math.cos(a));
      m.rotation.set(-pi/2,0,a);
    }
  }
  // Carefully scoped architecture, only distant silhouettes and low trail
  // lights on the ledges. The bell itself is already a gameplay prop.
  for(const s of [-1,1]){
    for(const z of [21,14,2,-2,-13.7,-20.3,-25.7])cairn(land,s*5.05,z);
    obelisk(far,s*8.8,-32);
    obelisk(far,s*7.5,-38);
    for(let j=0;j<6;j++){
      const x=s*(16+j*2.7),z=11-j*4.5;
      crystal(far,x,z,2.3+hash(j+10)*3.2,s*.08);
    }
  }
  // The mountain's gate consists of two icy standing stones beyond the
  // narrow bridge. It must never cross the camera ray inside a battle.
  for(const s of [-1,1]){
    tube(arch,iceDark,s*3.95,.38,-12.7,.62,.76,.8,6);
    tube(arch,ice,s*3.95,1.67,-12.7,.41,1.95,.54,6);
    mesh(arch,new T.OctahedronGeometry(.38),glow,s*3.95,2.89,-12.7);
  }
  batch(arch);batch(land);batch(far);
  land.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false;}});
  far.traverse(o=>{if(o.isMesh){o.receiveShadow=false;o.castShadow=false;}});
  const drift=new T.InstancedMesh(new T.CircleGeometry(.043,6),new T.MeshBasicMaterial({color:0xd8f3ff,side:T.DoubleSide}),104);
  drift.frustumCulled=false;scene.add(drift);
  const snowflake=new T.Object3D();
  return {arch,petals(t,q,cam,arena){
    arch.visible=!arena&&(cam.position.z<-14.0||q.z>-11.4);
    drift.count=arena?0:pick(30,65,104);
    for(let i=0;i<drift.count;i++){
      snowflake.position.set(Math.sin(i*7.2+t*.25)*7.3,4.6-(i*3.71+t*.38)%4.6,q.z+4-(i*2.72%18));
      snowflake.rotation.set(-.4+t*.26+i,i*.9,t*.21+i*.12);
      snowflake.updateMatrix();drift.setMatrixAt(i,snowflake.matrix);
    }
    drift.instanceMatrix.needsUpdate=true;
  }};
}

// Ice-armoured, low-slung stegosaurids; the role is indicated with plate
// shapes, runner fins or shield shell, not merely a palette swap.
export function frostDino(scene,role){
  const boss=role==="guardian",champ=role==="captain",shield=role==="shield",runner=role==="runner";
  const root=group(scene), body=group(root), torso=group(body), head=group(body,0,.85,.67),
        jaw=group(head,0,-.13,.25), tail=group(body,0,.56,-.65),feet=[],arms=[],eyes=[];
  const skin={little:0x5486a4,scout:0x467c9e,runner:0x28798c,shield:0x445177,captain:0x305477,guardian:0x27395c}[role];
  const rim=boss||champ?0xa0edff:0x77bdd5, belly=0xbcd7e5, eye=0xfbba52, pupil=0x1b2a39;
  ball(torso,skin,0,.67,-.19,.68,.59,.95);
  ball(torso,belly,0,.39,.12,.49,.26,.75);
  ball(head,skin,0,0,.13,.48,.43,.57);
  ball(head,belly,0,-.12,.49,.36,.24,.31);
  ball(jaw,pupil,0,.015,.17,.34,.045,.29);
  ball(jaw,belly,0,-.08,.18,.35,.13,.31);
  for(const s of [-1,1]){
    ball(head,0xc2dee7,s*.325,.16,.42,.17,.23,.12);
    const o=ball(head,eye,s*.34,.15,.51,.124,.19,.08);eyes.push(o);
    ball(head,pupil,s*.34,.15,.58,.05,.109,.027);
    ball(head,0xffffff,s*.36,.21,.58,.033,.041,.02);
    ball(head,iceDark,s*.18,-.05,.72,.039,.026,.032);
    const fore=group(body,s*.41,.40,.40),hind=group(root,-s*.48,.177,0);
    ball(fore,skin,0,-.09,.12,.22,.30,.24);ball(fore,belly,0,-.28,.22,.22,.12,.29);
    ball(hind,skin,0,.11,-.48,.28,.29,.32);ball(hind,belly,0,-.035,-.39,.26,.13,.31);
    arms.push(fore);feet.push(hind);batch(fore);batch(hind);
    // A distinct shoulder shell protects the guard-class enemies.
    if(shield||champ||boss){
      const plate=mesh(torso,new T.DodecahedronGeometry(1,0),rim,s*.56,.65,.16);
      plate.scale.set(.34,.49,.57);plate.rotation.z=s*.25;
      const n=mesh(torso,new T.OctahedronGeometry(1),iceDark,s*.77,.67,.29);n.scale.set(.14,.19,.26);
    }
  }
  // Two rows of jagged translucent-looking facets are opaque for readability.
  for(let i=0;i<(runner?3:5);i++){
    const z=.43-i*.27,h=(.40+.11*Math.sin(i*1.02))*(boss?1.38:champ?1.18:1);
    for(const s of [-1,1]){
      const m=mesh(torso,new T.OctahedronGeometry(1),i%2?rim:blue,s*.22,1.09+h*.42,z);
      m.scale.set(.16,h,.23);m.rotation.z=-s*.25;
    }
  }
  if(runner){
    for(const s of [-1,1]){
      const fin=mesh(head,new T.OctahedronGeometry(1),rim,s*.39,.18,-.04);
      fin.scale.set(.14,.36,.29);fin.rotation.z=-s*.75;
    }
  }
  if(champ||boss){
    const crest=mesh(head,new T.OctahedronGeometry(1),rim,0,.54,.09);crest.scale.set(.29,boss?.55:.40,.22);
    for(const s of [-1,1]){
      const horn=tube(head,opal,s*.43,.24,.12,.015,boss?.68:.51,.105,6);horn.rotation.z=-s*.65;
    }
  }
  ball(tail,skin,0,-.02,-.47,.25,.22,.65);
  ball(tail,skin,0,.02,-.92,.19,.15,.37);
  const club=mesh(tail,new T.DodecahedronGeometry(1,0),rim,0,.07,-1.13);
  club.scale.set(.31,.26,.38);
  for(const s of [-1,1]){
    const spike=mesh(tail,new T.ConeGeometry(.12,.31,6),opal,s*.29,.09,-1.14);
    spike.rotation.z=-s*pi*.5;
  }
  const keep=group(head);for(const child of [...head.children])if(child!==keep&&child!==jaw&&!eyes.includes(child))keep.add(child);
  batch(keep);batch(torso);batch(tail);batch(jaw);
  root.scale.setScalar(boss?1.42:champ?1.04:runner?.73:.83);
  return {root,body,head,jaw,tail,arms,feet,eyes,role,boss};
}
