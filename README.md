# Rice Kingdom • The Lost Bell

A short third-person 3D adventure starring Riku and Giri. Find five of eight golden grains, defeat the little dinosaur, cross the bridge and challenge the shrine guardian. Walk up to the bell after defeating the guardian. Collect all eight grains for an extra challenge.

## Run

Use Node.js 22 or newer. Run `npm ci`, then `npm start` and open http://127.0.0.1:8080. Restart after source edits. Run `npm test` for the quest simulation tests.

Run `npm run build` to create a self-contained `dist/index.html`. Open the built file in a WebGL 2 browser or serve the dist folder over HTTPS. The root HTML is the build template. Three.js, its licence, procedural geometry, textures and sound generation are included in the build. There are no runtime downloads.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | WASD or arrow keys | Drag the left stick |
| Jump | Space | Jump |
| Sword attack | J or X | Slash |
| Pause or resume | Escape | Pause or Keep going |

Move close to Giri to see his tip button. Slash within reach of a dinosaur to turn towards it automatically. Jump over the red ring just before the stomp or run out of it. The counter shows progress towards 5 until the gate opens. Then it shows all 8 grains as a bonus goal. The game pauses when the window loses focus.

## Graphics

Auto starts from device capabilities and adjusts resolution and quality with sustained frame times. Low uses direct rendering, baked shading and contact shadows. Medium adds sky reflections, light shafts, bloom and colour grading on supported devices. High increases shadow resolution and adds film grain and depth of field at the bell. Characters uses fixed softbox studio lighting without cinematic post-processing to show the actual geometry. Select a level on the title screen to lock the effects tier. Auto still adjusts render scale within that level. The game stops drawing when hidden.

## Project structure

- `game.js` handles WebGL rendering, audio, input and HUD.
- `quality.js` selects the graphics level and `cinema.js` handles post-processing.
- `models.js` creates the characters and shared geometry.
- `village.js` builds the village, bridge, shrine and scenery.
- `quest.js` contains the game rules and can run independently of the renderer.

This first playable chapter has a smooth follow camera with a wider view at the big dino, one short route, two encounters and a replay screen. Progress lasts for one attempt. Models and animations are procedural. There are no accounts, analytics or remote saves.

## Characters

Choose **Characters** on the title screen. Drag horizontally to rotate each character or vertically to tilt the view. Select the arrows to change characters. Back or Escape returns to the village title.

The gallery reuses the four gameplay models. `sculpture.js` builds curved surfaces from cross sections. `heroes.js` and `dinosaurs.js` define their materials, joints and poses. `gallery.js` handles the turntable and studio lighting. Keep independently moving joints outside static batches.

### Rebuild the authored Riku asset (optional art workflow)

Riku's embedded GLB contains over 1,000 individually modelled rice kernels
on the high-detail body, a separate mobile shell, woven headband and knot,
curved note, and voxel-fused hands. The two small accessory texture files
are cropped from the approved original character sheet (only the paper and
headband print, not the character silhouette). The source is in
`tools/bake_riku.py` and `tools/export_riku.py`. The game loads the binary
offline through the bundled Three.js GLTFLoader and MeshoptDecoder; Giri
still uses the procedural rig. No toolchain is required to play or build.

To regenerate the GLB from the same procedural sculpt in Blender 4.3, use a
Python environment with NumPy, SciPy and Pillow, then run (from the repository root):

```sh
python tools/bake_riku.py
RIKU_ASSET=/tmp/riku-sculpt-raw.glb blender -b --factory-startup --python tools/export_riku.py
npm install --prefix /tmp/riku-opt @gltf-transform/core@4.5.1 @gltf-transform/functions@4.5.1 @gltf-transform/extensions@4.5.1 meshoptimizer@1.3.0
RIKU_MESHOPT_MODULES=/tmp/riku-opt/node_modules node tools/compress_riku.mjs /tmp/riku-sculpt-raw.glb assets/riku-sculpt.glb
npm test && npm run build
```

The optional art toolchain is not part of the runtime. The GLB embeds all
textures, including rice normal, colour and roughness atlases and the woven
cloth atlas. Low and Medium use the smaller rice mesh; High uses the individually
tessellated, rounded rice kernels with a clearcoat material and a warm
subsurface-light approximation. Local contact occlusion is baked by ray
casting against the real rice mesh during Blender export and validated
after meshopt compression; the shader does not perform ray tracing. The
folded knot and moving tails share the woven cloth material. The gallery
uses original procedural studio softboxes and the same gameplay actors.
