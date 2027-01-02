import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { pearlEnvironment } from "./visualMaterials.js";
import rikuLow from "./assets/studio-riku-low.glb";
import rikuHigh from "./assets/studio-riku-high.glb";
import giriLow from "./assets/studio-giri-low.glb";
import giriHigh from "./assets/studio-giri-high.glb";

const parts=["body","armL","armR","footL","footR","grip"];
const parse=bytes=>new Promise((ok,fail)=>new GLTFLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"",ok,fail));
async function load(name,giri,bytes){
  try{
    const scenes=await Promise.all(bytes.map(parse)),model=new T.Group(),pivots={},levels=[[],[]];
    model.name=name+" Studio cast";
    model.scale.setScalar(.94);
    for(const part of parts){
      const p=new T.Group();p.name=name+" "+part;model.add(p);pivots[part]=p;
    }
    for(const [i,scene] of scenes.entries()){
      const tier=i?"High":"Low";
      for(const part of parts){
        const node=scene.scene.getObjectByName(name+"_"+tier+"_"+part);
        if(!node)throw Error("Missing "+name+" "+tier+" "+part);
        if(i===0)pivots[part].position.copy(node.position);
        else if(!pivots[part].position.equals(node.position))throw Error("Studio LOD pivots differ");
        // The part nodes implement the exact neutral Blender rig pivots.
        const holder=new T.Group();pivots[part].add(holder);levels[i].push(holder);
        for(const child of [...node.children])holder.add(child);
        holder.traverse(o=>{
          if(!o.isMesh)return;
          o.userData.studioCast=true;
          let material=o.material;
          const kind=o.name.split("_").at(-1);
          if(kind==="rice"){
            // Opaque optical shell with separate wet specular and shallow
            // internal scattering. No expensive screen-space transmission.
            // A grain's real normal retains its highlights; the larger
            // body normal supplies the softer light transport underneath.
            if(i===0)material=o.material=material.clone();
            else material=o.material=new T.MeshPhysicalMaterial({
              color:material.color,vertexColors:true,roughness:.24,
              metalness:0,clearcoat:.49,clearcoatRoughness:.14,
              ior:1.34,specularIntensity:.86
            });
            material.roughness=.27;
            material.envMap=pearlEnvironment();material.envMapIntensity=.52;
            const macro=part==="body";
            material.onBeforeCompile=shader=>{
              shader.vertexShader="varying vec3 vRiceMacro;\n"+shader.vertexShader.replace("#include <beginnormal_vertex>",`
                #include <beginnormal_vertex>
                vRiceMacro=normalize(normalMatrix*${macro?"normalize(position-vec3(0.,.86,0.))":"objectNormal"});
              `);
              shader.fragmentShader="varying vec3 vRiceMacro;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
                #include <color_fragment>
                float chroma=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b);
                float riceWhite=smoothstep(.23,.53,diffuseColor.b)*(1.-smoothstep(.15,.32,chroma));
                float soyMask=smoothstep(.09,.26,diffuseColor.r-diffuseColor.g)*(1.-smoothstep(.26,.52,diffuseColor.b));
                vec3 rawGrain=diffuseColor.rgb;
                diffuseColor.rgb*=mix(1.,.73,riceWhite);
              `).replace("#include <roughnessmap_fragment>",`
                #include <roughnessmap_fragment>
                roughnessFactor=mix(roughnessFactor,.19,riceWhite);
                roughnessFactor=mix(roughnessFactor,.23,soyMask);
              `).replace("#include <opaque_fragment>",`
                vec3 V=normalize(vViewPosition);
                vec3 shellN=normalize(vRiceMacro);
                float facing=max(0.,dot(normal,V));
                float thin=pow(1.-facing,1.7);
                vec3 softIrr=vec3(.345,.321,.288);
                vec3 wet=vec3(0.);
                #if NUM_DIR_LIGHTS > 0
                  for(int j=0;j<NUM_DIR_LIGHTS;j++){
                    vec3 L=directionalLights[j].direction;
                    vec3 light=directionalLights[j].color;
                    float n=dot(normal,L);
                    float body=dot(shellN,L);
                    float localLight=clamp((n+.50)/1.50,0.,1.);
                    float shellLight=clamp((body+.34)/1.34,0.,1.);
                    softIrr+=light*(.258*mix(localLight,shellLight,.35));
                    // Small highlights track each convex kernel.
                    vec3 H=normalize(L+V);
                    float nh=clamp(dot(normal,H),0.,1.);
                    wet+=light*(pow(nh,85.)*.28+pow(nh,30.)*.067);
                  }
                #endif
                // The pale core is denser; the thin perimeter carries
                // the warmer transmitted/back-scattered light.
                vec3 kernelBase=rawGrain*mix(vec3(.87,.83,.77),vec3(1.,.975,.935),thin*.68);
                vec3 grainScatter=kernelBase*softIrr;
                float rimWarm=thin*clamp(length(softIrr),0.,1.3);
                grainScatter+=rawGrain*rimWarm*vec3(.123,.091,.069);
                vec3 softRice=grainScatter+totalSpecular*.72+wet*vec3(1.,.98,.945);
                outgoingLight=mix(outgoingLight,softRice,riceWhite*.91);
                outgoingLight+=wet*soyMask*.68;
                #include <opaque_fragment>
              `);
            };
            material.customProgramCacheKey=()=> "hydrated-optics-v7-"+i+"-"+macro;
          }
          if(kind==="weave"||kind==="bamboo"||kind==="cloth"||kind==="cord"||kind==="tamago"||kind==="dumpling"||kind==="nori"){
            const bamboo=kind==="bamboo",weave=kind==="weave";
            const food=kind==="tamago"||kind==="dumpling";
            if(food||weave||bamboo){
              if(i===1)material=o.material=new T.MeshPhysicalMaterial({
                color:material.color,vertexColors:true,
                roughness:food?.37:.44,clearcoat:food?.30:.12,clearcoatRoughness:.28
              });
              material.envMap=pearlEnvironment();material.envMapIntensity=food?.30:.22;
            }
            material.onBeforeCompile=shader=>{
              shader.vertexShader="varying vec3 vStudioSurface;\n"+(weave?"varying vec2 vWeaveUV;\n":"")+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvStudioSurface = position;"+(weave?"\nvWeaveUV=uv;":""));
              shader.fragmentShader="varying vec3 vStudioSurface;\n"+(weave?"varying vec2 vWeaveUV;\n":"")+shader.fragmentShader.replace("#include <color_fragment>",`
                #include <color_fragment>
                ${weave?`
                  float fibre=sin(vWeaveUV.x*110.+sin(vWeaveUV.y*21.)*.55);
                  float finer=sin(vWeaveUV.x*347.+sin(vWeaveUV.y*63.)*.7);
                  float edge=smoothstep(0.,.13,vWeaveUV.x)*smoothstep(0.,.13,1.-vWeaveUV.x);
                  diffuseColor.rgb*=.82+.13*edge+.075*fibre+.037*finer;
                `:bamboo?`
                  float strips=sin(vStudioSurface.y*380.+sin(vStudioSurface.x*13.)*.9);
                  float finer=sin(vStudioSurface.y*920.+sin(vStudioSurface.z*11.)*2.);
                  diffuseColor.rgb*=1.035+.062*strips+.024*finer;
                `:food?`
                  float softPore=sin(vStudioSurface.x*170.)*sin(vStudioSurface.y*190.)*sin(vStudioSurface.z*181.);
                  diffuseColor.rgb*=.97+softPore*.052;
                  ${kind==="tamago"?"diffuseColor.rgb*=vec3(1.03,.90,.78);":""}
                `:kind==="cord"?`
                  float braid=sin((vStudioSurface.y+vStudioSurface.z)*240.+sin(vStudioSurface.x*700.));
                  diffuseColor.rgb*=.92+.12*braid;
                `:kind==="nori"?`
                  vec3 p=vStudioSurface*210.;
                  float nori=(sin(p.x+cos(p.y*1.6))*sin(p.y+sin(p.z*1.7)))*.5+.5;
                  diffuseColor.rgb*=.72+nori*.40;
                `:`
                  float cloth=sin(vStudioSurface.x*650.)*sin(vStudioSurface.y*740.);
                  diffuseColor.rgb*=.92+.09*cloth;
                `}
              `);
            };
            material.customProgramCacheKey=()=> "studio-detail-v3-"+kind+"-"+i;
          }
          if(o.name.endsWith("_emblem")){
            material.alphaTest=.30;
            material.transparent=false;
            material.depthWrite=true;
          }
        });
      }
    }
    const detail=tier=>levels.forEach((nodes,i)=>nodes.forEach(n=>n.visible=i===(tier>=2?1:0)));
    detail(0);
    const feet=[pivots.footL,pivots.footR],hands=[pivots.armL,pivots.armR];
    return {model,hands,feet,restFeet:feet.map(f=>f.position.clone()),gripBone:pivots.grip,detail,integrated:true,studio:true};
  }catch(error){console.warn("Studio "+name+" unavailable; using original procedural hero",error);return null}
}
export const loadRikuStudio=()=>load("Riku",false,[rikuLow,rikuHigh]);
export const loadGiriStudio=()=>load("Giri",true,[giriLow,giriHigh]);
