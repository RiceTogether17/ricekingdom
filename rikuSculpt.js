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
    hands.forEach(arm=>arm.removeFromParent());
    const base = lo.material;
    // Low uses the inexpensive, baked material; the detailed mesh adds a
    // soft clear coat, subtle sheen and warm scattering without costly
    // transparency, refraction, or more texture requests.
    finish(base,.23);
    const pearl = new T.MeshPhysicalMaterial({
      name:"Moist rice – studio/high",
      color:base.color,map:base.map,normalMap:base.normalMap,normalScale:base.normalScale,
      roughness:base.roughness,roughnessMap:base.roughnessMap,
      metalness:base.metalness,metalnessMap:base.metalnessMap,
      clearcoat:.30,clearcoatRoughness:.34,
      clearcoatNormalMap:base.normalMap,clearcoatNormalScale:new T.Vector2(.48,.48),
      sheen:.18,sheenColor:new T.Color(0xffdfb6),sheenRoughness:.66,
      specularIntensity:.92,
    });
    finish(pearl,.28);
    const rimLight=pearl.onBeforeCompile;
    pearl.onBeforeCompile=shader=>{
      rimLight(shader);
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        float grains = pow(1.-max(0.,dot(normal,normalize(vViewPosition))),1.7);
        // Warm light bleeding through the starchy grain rim. Soy retains a
        // darker, glossy caramel finish rather than a plastic white highlight.
        float riceMask = smoothstep(.19,.64,diffuseColor.g);
        outgoingLight += diffuseColor.rgb * vec3(.20,.114,.066) * grains * riceMask;
        #include <opaque_fragment>
      `);
    };
    pearl.customProgramCacheKey=()=>"riku-pearl-physical-v2";
    hi.material=pearl;
    const detail=tier=>{
      hi.visible=tier>0;
      lo.visible=tier===0;
    };
    detail(0);
    return {model,hands,detail};
  } catch (error) {
    console.warn("Embedded Riku sculpt unavailable; using original rig.", error);
    return null;
  }
}
