import * as T from "three";

// Warm/wide reflection sources keep the reference's pearl-like cooked rice
// finish readable even on Low (which omits the world environment). Shared
// immutable 128x64 HDR map, no network or additional model download.
let heroEnvironment,enabled=true;
export function setPearlEnvironmentEnabled(value){enabled=!!value;}
export function pearlEnvironment() {
  if(!enabled)return null;
  if(heroEnvironment)return heroEnvironment;
  const w=128,h=64,data=new Float32Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,i=(y*w+x)*4;
    const soft=(a,b,r,s)=>Math.exp(-Math.pow((u-a)/r,4)-Math.pow((v-b)/s,4));
    const key=5.8*soft(.63,.69,.105,.135);
    const fill=1.8*soft(.85,.48,.13,.15);
    const rim=3.3*soft(.19,.72,.078,.12);
    data[i]=.19+key+fill+rim*.82;
    data[i+1]=.17+key*.94+fill*.94+rim*.91;
    data[i+2]=.15+key*.87+fill*.86+rim;
    data[i+3]=1;
  }
  heroEnvironment=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
  heroEnvironment.mapping=T.EquirectangularReflectionMapping;
  heroEnvironment.needsUpdate=true;
  return heroEnvironment;
}

// Classify on the original atlas colour, not location: dark nori, typography
// and cloth remain matte; white pearl rice and warm glaze get distinct finish.
// This is the same shader on all three LODs. It does not repaint the artwork.
export function pearlFinish(material,giri=false) {
  material.envMap=pearlEnvironment();
  material.envMapIntensity=.42;
  if(material.isMeshPhysicalMaterial)material.specularIntensity=.93;
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",`
      #include <roughnessmap_fragment>
      float chroma=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b);
      float pearl=smoothstep(.30,.66,diffuseColor.b)*(1.-smoothstep(.13,.30,chroma));
      float glaze=smoothstep(.19,.45,diffuseColor.r)*smoothstep(.12,.32,diffuseColor.r-diffuseColor.g)*(1.-smoothstep(.25,.48,diffuseColor.b));
      roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor*.66,.30,.48),pearl*.88);
      roughnessFactor=mix(roughnessFactor,.34,glaze*.58);
      diffuseColor.rgb*=mix(vec3(1.),${giri?"vec3(1.,.90,.79)":"vec3(.90,.81,.73)"},glaze*.55);
      `
    ).replace("#include <metalnessmap_fragment>",`
      #include <metalnessmap_fragment>
      metalnessFactor*=1.-max(pearl,glaze)*.88;
    `).replace("#include <normal_fragment_maps>",`
      #include <normal_fragment_maps>
      normal=normalize(mix(normal,nonPerturbedNormal,pearl*.53+glaze*.11));
    `).replace("#include <opaque_fragment>",`
      float facing=max(0.,dot(normal,normalize(vViewPosition)));
      float rim=pow(clamp(1.-facing,0.,1.),2.);
      float wrap=0.;
      #if NUM_DIR_LIGHTS > 0
        float nl=dot(normal,directionalLights[0].direction);
        wrap=max(0.,nl*.48+.52-max(0.,nl));
      #endif
      // Warm shallow scattering, not a white outline. Keep shadow depth.
      // Preserve the highlights and warmed shadows visible on the reference,
      // including soy around the rim, without bleaching the base texture.
      outgoingLight+=diffuseColor.rgb*pearl*(rim*vec3(.055,.046,.036)+wrap*vec3(.085,.068,.052));
      #if NUM_DIR_LIGHTS > 0
        vec3 halfVector=normalize(directionalLights[0].direction+normalize(vViewPosition));
        float gloss=pow(max(0.,dot(normal,halfVector)),56.);
        outgoingLight+=gloss*(pearl*.09+glaze*.09)*vec3(1.,.94,.86);
        // Soft light across the warm and cool sides of the curved grain.
        float side=smoothstep(-.62,.72,normal.x);
        vec3 bounce=mix(vec3(.33,.16,.05),vec3(.08,.29,.5),side);
        outgoingLight+=rim*bounce*(pearl+.22*glaze)*smoothstep(-.72,.5,normal.y);
      #endif
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey=()=> "reference-pearl-finish-v4-"+(giri?"giri":"riku");
  return material;
}
