import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import bytes from "./assets/riku-sculpt.glb";
import { finish } from "./sculpture.js";

// Embedded meshopt geometry and texture atlases; the decoder is included by
// the installed Three.js package and bundled into the same standalone HTML.
export async function loadRikuSculpt() {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  try {
    const gltf = await new Promise((resolve, reject) => new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder).parse(buffer, "", resolve, reject));
    const model = gltf.scene;
    const find = (name) => {
      let result;
      model.traverse(part=>{
        if (part.name.replaceAll("_", " ").toLowerCase() === name) result=part;
      });
      if (!result) throw Error("Missing sculpt section: "+name);
      return result;
    };
    const hi=find("riku sculpted rice shell high"),lo=find("riku sculpted rice shell low");
    const hands=[find("riku arm left"),find("riku arm right")];
    const tieMaterial=find("back knot 0").material;
    hands.forEach(arm=>arm.removeFromParent());
    const base = lo.material;
    // Low uses the inexpensive, baked material; the detailed mesh adds a
    // soft clear coat, subtle sheen and warm scattering without costly
    // transparency, refraction, or more texture requests.
    finish(base,.23);
    const pearl = new T.MeshPhysicalMaterial({
      name:"Moist rice – studio/high",
      vertexColors:!!hi.geometry.getAttribute("color"),
      color:hi.material.color,map:hi.material.map,
      roughness:base.roughness,roughnessMap:base.roughnessMap,
      metalness:base.metalness,metalnessMap:base.metalnessMap,
      clearcoat:.48,clearcoatRoughness:.20,

      sheen:.09,sheenColor:new T.Color(0xffe4c9),sheenRoughness:.52,
      specularIntensity:1.0,
    });
    finish(pearl,.025);
    const rimLight=pearl.onBeforeCompile;
    pearl.onBeforeCompile=shader=>{
      rimLight(shader);
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        float grains = pow(1.-max(0.,dot(normal,normalize(vViewPosition))),1.7);
        // Warm light bleeding through the starchy grain rim. Soy retains a
        // darker, glossy caramel finish rather than a plastic white highlight.
        float riceMask = smoothstep(.19,.64,diffuseColor.g);
        // Soft subsurface approximation: forward scattering wraps the
        // dominant light around thin grains, preserving the warmer
        // crevices while retaining individual specular highlights.
        float scatter = 0.;
        #if NUM_DIR_LIGHTS > 0
          float nl = dot(normal,directionalLights[0].direction);
          scatter = max(0.,nl*.52+.48)-max(0.,nl);
          scatter = max(0.,scatter);
        #endif
        outgoingLight += diffuseColor.rgb * (vec3(.22,.15,.10)*grains + vec3(.33,.19,.10)*scatter) * riceMask;
        #include <opaque_fragment>
      `);
    };
    pearl.customProgramCacheKey=()=>"riku-pearl-physical-v5";
    hi.material=pearl;
    const detail=tier=>{
      hi.visible=tier===2;
      lo.visible=tier<2;
    };
    detail(0);
    return {model,hands,detail,tieMaterial};
  } catch (error) {
    console.warn("Embedded Riku sculpt unavailable; using original rig.", error);
    return null;
  }
}
