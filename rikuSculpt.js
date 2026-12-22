import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import bytes from "./assets/riku-sculpt.glb";
import { finish } from "./sculpture.js";

// The build embeds the complete authored mesh and texture atlas. No CDN,
// separate download or API call: glTF's images are decoded from the GLB.
export async function loadRikuSculpt() {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  try {
    const gltf = await new Promise((resolve, reject) => new GLTFLoader().parse(buffer, "", resolve, reject));
    gltf.scene.traverse(part => {
      if (!part.isMesh) return;
      if (part.material.name === "Pearl rice and soy glaze") {
        // Warm diffuse scattering and subtle rim light; the original baked
        // normal and roughness maps keep the individual grains visible.
        finish(part.material, .25);
      }
    });
    return gltf.scene;
  } catch (error) {
    // A device that cannot decode the embedded asset still plays normally.
    console.warn("Embedded Riku sculpt unavailable; using original rig.", error);
    return null;
  }
}
