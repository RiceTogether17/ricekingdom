import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import shop from './assets/lantern-artisan-house.glb';
import wall from './assets/lantern-stone-wall.glb';
import stone from './assets/lantern-paving.jpg';
import relief from './assets/lantern-paving-normal.jpg';
import { box, group, mesh, pi, batch } from './models.js';
import { glowMap, weathered } from './atmosphere.js';

// Art-directed opening, not a different level: the walkable ground, enemies,
// hitboxes and checkpoints are unchanged. Each Blender-grounded prop shares
// one indexed mesh and one PBR material; no second model is loaded at runtime.
export const BENCHMARK_END=10.53;
const decode=bytes=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const model=bytes=>new Promise((resolve,reject)=>new GLTFLoader().parse(decode(bytes),'',g=>resolve(g.scene),reject));
const image=bytes=>new Promise((resolve,reject)=>{
  const u=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));
  const img=new Image();img.onload=()=>{URL.revokeObjectURL(u);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(u);reject(Error('Lantern texture decode failed'))};img.src=u;
});
export async function loadLanternBenchmark(){
  try{
    const [house,retaining,albedo,normal]=await Promise.all([model(shop),model(wall),image(stone),image(relief)]);
    return {house,retaining,albedo,normal};
  }catch(e){console.warn('Lantern benchmark assets unavailable; using original village.',e);return null;}
}
function tiled(img,srgb,w,d){
  const tex=new T.Texture(img);tex.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(w/4.3,d/4.3);tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
function pave(root,art,x,z,w,d,y){
  const mat=new T.MeshStandardMaterial({map:tiled(art.albedo,true,w,d),normalMap:tiled(art.normal,false,w,d),normalScale:new T.Vector2(.57,.57),roughness:.84,metalness:.035,color:0xf6eee3});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec3 pavingWorld = cameraPosition - (vec4(vViewPosition,0.)*viewMatrix).xyz;
      float wetNoise = sin(pavingWorld.x*1.9+sin(pavingWorld.z*.85))*sin(pavingWorld.z*1.12+sin(pavingWorld.x*.77));
      float wet = smoothstep(.36,.86,wetNoise)*smoothstep(1.2,4.3,abs(pavingWorld.x));
      roughnessFactor=mix(roughnessFactor,.38,wet*.64);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.88,.93,.95), wet*.35);
    `);
  };
  const p=mesh(root,new T.PlaneGeometry(w,d),mat,x,y,z);p.rotation.x=-pi/2;p.receiveShadow=true;
  return p;
}
// Place the models behind the collision-free boundaries. Recompute the AABB
// after rotation so the real textured eaves cannot intrude into the play lane.
export function outsideLane(bounds,min=5.48){
  return bounds.min.x>=min||bounds.max.x<=-min;
}
function place(root,source,name,x,z,h,yaw,y=0,tint=null,clearance=5.48){
  const g=group(root,x,y,z), prop=source.clone(true);g.name=name;g.add(prop);
  const b=new T.Box3().setFromObject(prop);const size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
  prop.position.set(-center.x,-b.min.y,-center.z);
  g.scale.setScalar(h/size.y);g.rotation.y=yaw;
  g.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(g);
  if(!outsideLane(bounds,clearance))g.position.x+=x<0? -clearance-bounds.max.x:clearance-bounds.min.x;
  g.updateMatrixWorld(true);
  prop.traverse(m=>{if(!m.isMesh)return;m.castShadow=true;m.receiveShadow=true;
    if(tint){m.material=m.material.clone();m.material.color.multiply(new T.Color(tint));}
  });
  return g;
}
// A softly baked local pool of light gives the stone, not the sky, the amber
// accent. No extra point-light shader cost on every fragment or bright billboard.
function pool(scene,x,z,sx,sz){
  const mat=new T.MeshBasicMaterial({map:glowMap(),color:0xffa05c,transparent:true,opacity:.085,depthWrite:false,blending:T.AdditiveBlending});
  const p=mesh(scene,new T.PlaneGeometry(sx,sz),mat,x,.065,z);p.rotation.x=-pi/2;
}
// A real, articulated mill sells the settlement as a functioning place. The
// wheel is a constructed mechanism (rings, axle, wet paddles), not a billboard.
// It is proud of the bank, well outside gameplay and camera bounds.
function mill(root){
  const oak=new T.MeshStandardMaterial({color:0x876b4d,...weathered('bark'),roughness:.83});
  const iron=new T.MeshStandardMaterial({color:0x62544b,roughness:.55,metalness:.63});
  const wheel=group(root,-7.25,1.71,19.0);
  wheel.name='Water mill · wooden paddle assembly';
  for(const z of [-.38,.38]){
    mesh(wheel,new T.TorusGeometry(1.47,.095,6,44),oak,0,0,z);mesh(wheel,new T.TorusGeometry(1.36,.035,5,44),iron,0,0,z+.025);
    for(let k=0;k<8;k++){
      const a=k*pi/4;box(wheel,oak,Math.cos(a)*.75,Math.sin(a)*.75,z,1.31,.118,.12,.018).rotation.z=a;
    }
  }
  for(let k=0;k<12;k++){
    const a=k*pi/6;box(wheel,oak,Math.cos(a)*1.48,Math.sin(a)*1.48,0,.24,.36,.88,.027).rotation.z=a;
    for(const z of [-.43,.43])mesh(wheel,new T.SphereGeometry(.044,6,5),iron,Math.cos(a)*1.45,Math.sin(a)*1.45,z);
  }
  const hub=mesh(wheel,new T.CylinderGeometry(.19,.19,1.09,12),iron,0,0,0);hub.rotation.x=pi/2;
  const mounts=group(root,-7.25,0,19.0);
  for(const z of [-.72,.72]){
    for(const side of [-1,1]){const brace=box(mounts,oak,side*.93,.85,z,.14,1.78,.15,.02);brace.rotation.z=-side*.43;}
    box(mounts,oak,0,.31,z,2.3,.18,.21,.02);
  }
  const flow=new T.ShaderMaterial({uniforms:{clock:{value:0}},depthWrite:true,
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float clock;void main(){
      float waves=sin(60.*v.y+clock*4.+3.*sin(15.*v.x))+0.35*sin(130.*v.y-clock*6.);
      float gleam=pow(max(0.,waves/1.35),11.);
      float edge=1.-smoothstep(.02,.15,min(v.x,1.-v.x));
      vec3 col=mix(vec3(.035,.105,.124),vec3(.18,.33,.34),.2+.36*gleam)+edge*.10;
      col+=vec3(.24,.19,.10)*gleam*.45;
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const water=mesh(root,new T.PlaneGeometry(1.25,9.2),flow,-6.95,.085,20.2);water.rotation.x=-pi/2;
  // Bronze edge caps and dark stone channel lips: the water has a believable
  // boundary and never reads as a hole or route the player can enter.
  const lip=new T.MeshStandardMaterial({color:0x444a42,roughness:.91});
  for(const x of [-7.61,-6.28])box(root,lip,x,.105,20.2,.13,.16,9.2,.025);
  batch(wheel);batch(mounts);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  mounts.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  wheel.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return t=>{wheel.rotation.z=reduced?0:-t*.28;flow.uniforms.clock.value=reduced?0:t;};
}
export function buildLanternBenchmark(scene,art){
  if(!art)return null;
  const root=group(scene);root.name='Lantern Village · artisan quarter';
  // One broad cobbled forecourt for the two sentries instead of a thin road
  // with grass appearing under their feet. The old game collision still fits.
  pave(root,art,0,21.3,9.9,21.55,.038);
  // Carry the same authored surface from the opening into the market and
  // optional garden. Keep the shrine's distinct clear warning-ring floor.
  pave(root,art,0,3.05,9.9,15.0,.038);
  pave(root,art,8.65,7.15,8.05,5.7,.028);
  const foundation=new T.MeshStandardMaterial({color:0x333733,roughness:.94});
  for(const s of [-1,1]){
    box(root,foundation,s*7.85,-.49,19.05,6.15,1.08,16.9,.17).receiveShadow=true;
    pave(root,art,s*7.85,19.05,6.12,16.88,.066);
  }
  // Offset heights, orientation and setbacks make the two façades read as a
  // built neighbourhood rather than a symmetric corridor of copied cubes.
  place(root,art.house,'Merchant house',-8.1,16.0,6.1,pi*.38,.065);
  place(root,art.house,'Tea shop',8.05,13.65,5.15,-pi*.38,.065,0xe4d7c4);
  place(root,art.house,'Hill-side house',-10.6,10.2,4.75,pi*.23,.065,0xc9c6b9);
  // Replace the brightly glowing box façades behind the first gate too, so
  // the player sees the same visual standard on the approach to the village.
  place(root,art.house,'Silversmith',-8.6,2.0,5.7,pi*.31,.01,0xc6b9a9);
  place(root,art.house,'Distant roof',16.3,2.5,5.4,-pi*.29,.01,0xcbc8bd);
  // The captain's bridge uses the same visual language: no luminous box
  // houses remain at the ends of the path. Both are out of the camera lane.
  place(root,art.house,'Bridge watch west',-11.6,-14.6,5.6,pi*.37,.03,0xd8cbbf,7.15);
  place(root,art.house,'Bridge watch east',11.85,-15.9,6.05,-pi*.32,.03,0xd3caca,7.15);
  // Stone banks and the little tōrō lantern break up the line of houses.
  place(root,art.retaining,'Shaded bank north',-6.35,20.4,1.22,pi*.5,.02);
  place(root,art.retaining,'Shaded bank south',-6.35,11.9,1.10,pi*.5,.02,0xd4d8cc);
  place(root,art.retaining,'Moss garden',6.45,19.0,1.2,-pi*.5,.02);
  place(root,art.retaining,'Moss garden steps',6.55,24.4,.92,-pi*.5,.02,0xe0dfc7);
  const updateMill=mill(root);
  root.userData.update=updateMill;
  for(const [x,z,a,b] of [[-3.55,16.0,4.6,3.5],[3.6,13.4,4.4,3.4],[-3.4,20.8,3.2,3.2],[3.3,19,3.3,3.2]])pool(root,x,z,a,b);
  return root;
}
