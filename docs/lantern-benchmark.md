# Lantern Village · artisan quarter benchmark

The original live build at `fbeb3fb` is the baseline. This playable candidate reworks the opening lantern ambush and entry: generated architectural forms rather than repeating built-in box houses, a broad textured flagstone courtyard, hand-built animated water mill, asymmetric stone banks, more restrained warm/cool lighting and an opening camera that reveals the world without cropping the two enemies. No physics, enemy stats, controls, hits, collision geometry, checkpoints or other realm art were intentionally changed.

## Art workflow for future realms

1. Design one coherent landmark and reference palette before adding scenery. Create an isolated reference of each prop; ensure unobstructed silhouettes and actual joinery, not a whole scene baked into one mesh.
2. Convert the references with Meshy's smart-topology image-to-3D workflow and textured PBR maps. The two delivered models have 12,269 and 6,633 triangles respectively. This is original art created for Rice Kingdom, not assets taken from another game.
3. Import into Blender, preserve UVs, ground at base centre, normalise height and export a single indexed GLB with the base colour, metal/roughness and normal maps (`tools/prepare-lantern-prop.py`).
4. Use `tools/compact-lantern-glb.py` to retain the geometry and compact the embedded texture channels to desktop/mobile friendly dimensions. Keep source props and reference pictures separately; never redraw the IP or replace approved character sheets.
5. Produce original top-down field textures. Set repeat scale in world units and derive a subtle normal from the source (`tools/bake-lantern-paving.py`). This is an approximation, not a measured surface scan.
6. Compose in world space and keep decorative geometry outside the collision-free lane. Validate camera framing and actual touch play; the render must look good on portrait too. Select benchmark quality from actual gameplay, not merely a lighting mockup.

## Build

`npm ci`, `npm test`, `npm run build`. The output remains a self-contained `dist/index.html`; no Meshy API or external runtime content is loaded. The village loads the embedded models/textures locally and falls back to the old architecture if there is a decode error. Blossom Vale and Frost Peak do not decode these models. New raw embedded media is under 3 MB; the HTML is roughly 15.2 MB vs 11.4 MB baseline. The physical phone's load time and FPS are still to be measured before this becomes the final visual target.

## Scope

This is a playable art-quality benchmark, not the completed visual overhaul of all worlds or a claim of AAA parity. Review the actual gameplay screenshots before propagating the pipeline to Blossom Vale and Frost Peak.

## Pass 2 — Valley depth and mobile geometry budget

The next iteration replaces the procedural mountain cones, box-pagodas and flat maple cards with three additional original, textured Meshy smart-topology assets, grounded in Blender and equipped with shared-atlas detailed/far geometry. Temple: 11,530/2,767 triangles; maple: 10,138/3,244; cliff: 6,459/1,420. Low geometry is used for distant cliff silhouettes; the landmark and trees select an appropriate LOD by camera distance and device quality. The first-pass prop textures were also reduced from a 1536 px base atlas to 1024 px (same mesh, UVs, material channels). Reproducible preparation: pass the optional far geometry ratio to `prepare-lantern-prop.py`, then use `RK_BASE_TEX=1024 RK_NORMAL_TEX=512 python tools/compact-lantern-glb.py INPUT OUTPUT` (cliff used 768 px base).

The restored skyline uses a genuine terraced monastery and asymmetrical erosion-shaped rock silhouettes, with lower distant layers, natural atmospheric separation, and waterfall surfaces traced onto the cliff where the mesh supports them. Side-tree bounds and every central scenic model are constrained beyond walkable areas and the shrine. Window and lantern light are warmer, locally anchored, and less dominated by huge glows; ground roughness has subtle damp variation. Riku and Giri retain their exact integrated geometry, UVs and atlas, with only rice material softness adjusted. Existing game logic remains unchanged. 90 unit tests pass. The final offline HTML is 17.36 MB. This is a review candidate, not live. Physical handset FPS and load time are not verified.

The authored stone surface now continues through the market and Jade Garden, and two more textured merchant façades replace the older luminous box houses beside the bridge. The bridge deck retains its gameplay dimensions and adds subtle fasteners; red lacquer is more restrained. The lantern package is an original art benchmark intended for independent review before merging.
