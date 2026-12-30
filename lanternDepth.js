import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import temple from './assets/lantern-bell-temple.glb';
import maple from './assets/lantern-maple.glb';
import cliff from './assets/lantern-cliff.glb';
import {group,mesh,pi} from './models.js';
import {pick} from './quality.js';
import {glowMap} from './atmosphere.js';
const load=b=>new Promise((resolve,reject)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',g=>{
 g.scene.updateMatrixWorld(true);const detail=new T.Group(),far=new T.Group();
 g.scene.traverse(m=>{if(!m.isMesh)return;const copy=m.clone(true);m.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);(m.name.startsWith('Far-')?far:detail).add(copy);});
 if(!detail.children.length||!far.children.length){reject(Error('Missing scenic detail or far geometry'));return;}
 resolve({detail,far});
},reject));
export async function loadLanternDepth(){
 try{const [pagoda,tree,rock]=await Promise.all([load(temple),load(maple),load(cliff)]);return{pagoda,tree,rock};}
 catch(e){console.warn('Lantern depth assets unavailable; retaining the original skyline.',e);return null;}
}
// Real model bounds, including sculpted roof eaves and tree crowns. The outer
// side clearance never includes the playable lane or the guardian court, and
// every central scenic prop is behind the northern collision boundary.
import {scenicOffset} from './lanternDepthLayout.js';
function prop(root,source,{name,x,z,h,yaw=0,y=0,tint=null,kind='back',min=5.65,shadows=false,wide=1,farOnly=false,glow=false,lodDistance=18}){
 const g=group(root,x,y,z),o=new T.LOD();g.name=name;g.add(o);
 const detail=source.detail.clone(true),far=source.far.clone(true),b=new T.Box3().setFromObject(detail),size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
 for(const level of [detail,far])level.position.set(-c.x,-b.min.y,-c.z);
 if(farOnly)o.addLevel(far,0);else{o.addLevel(detail,0);o.addLevel(far,lodDistance);o.userData.adaptive=true;o.userData.range=lodDistance;}
 g.scale.set(h/size.y*wide,h/size.y,h/size.y);g.rotation.y=yaw;
 g.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(g),off=scenicOffset(bounds,kind,Math.sign(x),min);g.position.x+=off.x;g.position.z+=off.z;
 o.traverse(m=>{if(!m.isMesh)return;m.castShadow=shadows;m.receiveShadow=shadows;
  if(tint||glow){m.material=m.material.clone();if(tint)m.material.color.multiply(new T.Color(tint));
   if(glow){m.material.emissiveMap=m.material.map;m.material.emissive.setHex(0xffe6b8);m.material.emissiveIntensity=.29;}
  }
 });return g;
}
// Trace the actual cliff so the narrow waterfall follows the stone instead of
// floating in the sky, and participates in the same atmospheric fog.
function waterfall(root,cliff,width){
 cliff.updateMatrixWorld(true);const b=new T.Box3().setFromObject(cliff),height=b.max.y-b.min.y,c=b.getCenter(new T.Vector3()),x=c.x+.16*(b.max.x-b.min.x);
 const ray=new T.Raycaster(),positions=[],uvs=[],indices=[],rows=22;
 for(let i=0;i<=rows;i++){
  const f=i/rows,y=b.min.y+height*(.19+f*.57);
  ray.set(new T.Vector3(x,y,b.max.z+12),new T.Vector3(0,0,-1));
  const hit=ray.intersectObject(cliff,true)[0];if(!hit)return null;
  for(const side of [-1,1]){positions.push(x+side*width*.5,y,hit.point.z+.10);uvs.push(side===-1?0:1,f);}
  if(i){const k=2*i;indices.push(k-2,k-1,k,k-1,k+1,k);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:true,
  uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{clock:{value:0}}]),
  vertexShader:`varying vec2 v;
  #include <fog_pars_vertex>
  void main(){v=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  }`,
  fragmentShader:`varying vec2 v;uniform float clock;
  #include <fog_pars_fragment>
  void main(){
    float side=smoothstep(0.,.25,min(v.x,1.-v.x));float ends=smoothstep(0.,.08,v.y)*(1.-smoothstep(.92,1.,v.y));
    float streak=pow(.5+.5*sin(v.x*86.+2.*sin(v.y*23.+clock*4.)),5.);float flow=.55+.45*sin(45.*v.y+clock*5.+8.*sin(13.*v.x));
    vec3 water=mix(vec3(.075,.20,.26),vec3(.39,.53,.58),.32+.55*streak*flow);
    gl_FragColor=vec4(water,side*ends*.46*(.48+.4*streak));
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
 mesh(root,geo,mat,0,0,0);return t=>{mat.uniforms.clock.value=t;};
}
export function buildLanternDepth(scene,art){
 if(!art)return null;
 const root=group(scene);root.name='Lantern Village · sculpted valley skyline';scene.userData.artisanDepth=true;
 // Distant layers use actual eroded, textured rock surfaces. Keeping the
 // far mass behind the shrine prevents dramatic scenery becoming occluders.
 const layers=[
  [-28,-51,23,.20,-4,1.12,0xe0e3e8], [27,-55,26,-.68,-5,.98,0xe1e5ed],
  [-43,-70,32,.57,-7,1.22,0xc8d6e3], [41,-73,32,-.35,-7,.89,0xc3cedb],
  [-15,-82,29,-.93,-8,.82,0xbacbdf], [15,-90,32,.9,-8,1.08,0xc1d2e4],
  [-20,-63,17,.38,-6,.83,0xe0e6e7], [20,-63,19,-.7,-5,.85,0xd2dce2],
 ];
 const mountains=layers.map(([x,z,h,yaw,y,wide,tint],i)=>prop(root,art.rock,{name:'Slate massif '+i,x,z,h,yaw,y,wide,tint,farOnly:true}));
 // A single landmark at the end of the trail, framed by smaller side roofs.
 // Its lowest steps are beyond z=-29.2; the player and boss stop at z=-27.
 prop(root,art.pagoda,{name:'The Lost Bell monastery',x:0,z:-35.3,h:15.4,yaw:.10,y:-.1,wide:1.04,glow:true,lodDistance:25});
 prop(root,art.pagoda,{name:'Hill shrine west',x:-15.8,z:-43.2,h:9.6,yaw:.34,y:-1.2,tint:0xe0e1da,wide:.95,glow:true,farOnly:true});
 prop(root,art.pagoda,{name:'Hill shrine east',x:17.0,z:-47.0,h:11.2,yaw:-.41,y:-1.6,tint:0xe1dce0,wide:.9,glow:true,farOnly:true});
 // Individual, textured full 3D crowns replace the old low flat foliage
 // cards. Place each outside the lane, and outside the optional east garden.
 for(const [x,z,h,yaw,min] of [[-11.5,22.2,6.0,.28,5.65],[11.7,18.1,7.0,-.44,5.65],[-10.9,8.4,7.9,.82,5.65],[18.5,5.9,6.5,-.64,13.3],[-10.7,-9.2,7.2,.33,5.65],[12.8,-12,7.1,-.86,5.65],[-17.5,-22,8.3,.44,8.1],[16.8,-24,7.4,-.38,8.1]]){
   prop(root,art.tree,{name:'Ancient maple',x,z,h,yaw,kind:'side',min,shadows:true,lodDistance:14,tint:z<-16?0xd2c7be:null});
 }
 const falls=[waterfall(root,mountains[0],1.2),waterfall(root,mountains[1],1.5)].filter(Boolean);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const adaptive=[];root.traverse(o=>{if(o.isLOD&&o.userData.adaptive)adaptive.push(o);});
 root.userData.update=t=>{falls.forEach(f=>f(reduced?0:t));for(const o of adaptive)o.levels[1].distance=o.userData.range*pick(.64,1,1.3);};return root;
}
