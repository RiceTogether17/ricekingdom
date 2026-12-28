# Rice Kingdom • The Lost Bell

A third-person 3D action adventure starring Riku and Giri. Clear the lantern ambush, enter the village, collect five of eight golden grains, defeat the little dino and four-member village squad, cross the bridge, defeat the captain and challenge the two-phase shrine guardian. Before crossing the bridge, explore the now-open Jade Garden east of the village (back towards the lantern checkpoint) to battle two sentries and claim the optional Jade Seal. Walk up to the bell after defeating the guardian. Collect all eight grains and recover the seal for a complete run.

## Run

Use Node.js 22 or newer. Run `npm ci`, then `npm start` and open http://127.0.0.1:8080. Restart after source edits. Run `npm test` for the quest simulation tests.

Run `npm run build` to create a self-contained `dist/index.html`. Open the built file in a WebGL 2 browser or serve the dist folder over HTTPS. The root HTML is the build template. Three.js and three.quarks, their licences, procedural geometry, textures and sound generation are included in the build. There are no runtime downloads.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move | WASD or arrow keys | Touch anywhere in the lower left and drag |
| Jump | Space | Jump |
| Sword attack / combo | J or X (tap; hold to charge) | Slash (tap; hold to charge) |
| Dodge | Shift or K | Dodge |
| Golden Rice Storm | Q when full | Storm when full |
| Giri’s bamboo ward | E when available | Giri |
| Pause or resume | Escape | Pause or Keep going |

On a phone or tablet, the move pad comes to your thumb wherever it lands in the lower left, so young players do not need to find it first. Giri follows Riku. His limited bamboo ward protects against one blow for four seconds; the Jade Seal grants an extra use. Tap Slash to chain three distinct cuts, or hold it for a stronger overhead cut. The blade deals damage only during the visible strike; near enemies the swing aims towards them. Dodge away or towards the side with Shift/K or the touch button. Jump over a stomp, dodge a tail sweep, and counter while the shrine guardian is exposed. Hits and good evasions charge Golden Rice Storm. A checkpoint before the shrine restores hearts and preserves collected grains during a guardian retry. The counter shows progress towards 5 until the gate opens. Then it shows all 8 grains as a bonus goal. The game pauses when the window loses focus.

## Combat design

The opening enemy teaches light combos. The guardian blocks ordinary attacks except after a missed attack or a charged cut that breaks its recovering guard; its second phase alternates earth stomps and tail sweeps. A full Storm meter enables one dramatic area strike. Combat is deterministic and frame-rate independent. Tests cover blade contact timing, combo buffering, dodges, charged attacks, meter spending, checkpoint retries, rejected blind attack spam, and no-damage playthroughs at four simulation rates. The village squad has a scout pair, a rushing dino and a shield-bearing defender. Troops fan out, warn one at a time, react to a blade hit, and can be caught together in sweeping cuts and Storm. The bridge captain has a guarded duel of its own. Both battles must be cleared before the shrine gate opens. Low-cost batched miniature enemy rigs preserve the original two dino models, Riku and Giri. The extended chapter includes a lantern ambush and optional Jade Garden. Defeat its sentries to claim the seal, an extra ward and a heart. Both paths can reach the bell. Each checkpoint, discovery, and ward use is tracked locally.

## Graphics

Auto starts from device capabilities and adjusts resolution and quality with sustained frame times. Low uses antialiased direct rendering, baked shading, contact shadows and shared character softbox reflections. Medium adds sky reflections, light shafts, bloom and colour grading on supported devices. High increases shadow resolution and adds depth of field at the bell. The title retains Medium or High hero geometry, while the single-actor gallery uses the full High mesh even if the gameplay renderer is on Low. Characters uses fixed softbox studio lighting without cinematic post-processing to show the actual geometry. Select a level on the title screen to lock the effects tier. Auto still adjusts render scale within that level. The game stops drawing when hidden. The graphics menu uses a dark styled list so its options stay readable on phones. A defeated dino bursts into a puff of smoke and gold sparks, larger for the bridge captain and the shrine guardian.

## Project structure

- `game.js` handles WebGL rendering, audio, input and HUD.
- `quality.js` selects the graphics level and `cinema.js` handles post-processing.
- `models.js` creates the characters and shared geometry.
- `village.js` builds the village, bridge, shrine and scenery. Curved rice shoots, layered earth shading and weathered shrine stone replace flat fields and repetitive geometric spikes; court ornament remains flush with the floor.
- `visualMaterials.js` provides the shared reflection map and selective pearl/glaze finish.
- `quest.js` contains the game rules and can run independently of the renderer.
- `camera.js` frames the follow camera like a third-person action game. While exploring it sits over Riku's shoulder, so he stands off centre and the lane ahead stays open. Near a dino it turns to face the dino and swings out to the side. The shrine guardian has a separate, fixed north-up elevated combat camera: it fits the actual bounds of both fighters, including jumps, at phone and desktop sizes. It widens immediately if needed and tightens gradually. The shrine is a clear stone courtyard with low perimeter lighting, no foreground tall props or hanging ropes; Giri watches from the side while his ward remains available. The bell frame returns after the guardian falls. In Blossom Vale, Jade Garden uses a dedicated north-up elevated view that fits both sentries and Riku, and separately batched foreground blossom trees, cliff faces and waterfalls temporarily hide only if they cross camera sightlines. Background scenery remains visible. The guardian health and action cue sit together above the playfield, away from the fighters.
- `controls.js` handles the touch move pad and the Jump and Slash buttons.
- `cards.js` decides when to show a boss name card (Village Squad, Bridge Captain, Shrine Guardian, and a second card when the guardian enters its tail-sweep phase). Each card shows once per run, with a gong, and a retry does not show it again.
- `audio.js` makes the sound effects from filtered noise and falling tones: a different swish for each sword cut, a thump and crack for hits, a ring for blocks, a big drum for stomps and a gong for name cards. `soundtrack.js` adds taiko drums to fights, a slower beat at the shrine, and quiet crickets and wind while exploring. Nothing is downloaded.
- `bell.js` builds the temple bell, its frame and striker, and times the ending: the bell drops into its frame when the guardian falls, and the striker rings it once Riku reaches it.
- `festival.js` hangs the lantern ropes and hides each rope once the camera is nearly under it.
- `roofs.js` builds the swept temple roofs: a hipped roof that falls in a curve from the ridge, lifts at the four corners and carries rows of tile ribs, plus a plain version for far houses and distant pagodas, and the gate beams that sweep up at both ends. Houses, the shrine hall, the bell frame, the distant pagodas and both red gates use it. Low graphics uses fewer tile ribs so the scene keeps about the same triangle count as before.
- `stones.js` shapes the rounded river stones along the banks: smooth icospheres with a few soft bumps and a flat base, in grey and mossy green. Low graphics uses fewer faces.
- `vfx.js` adds particle effects with three.quarks (MIT licence, version 0.16.0, which supports this three.js): a sword trail that follows the tip of Riku's blade, four burning braziers at the corners of the shrine court, a golden spark swirl for the Golden Rice Storm and green motes for Giri's ward and the Jade Seal. All effects share one batched renderer; counts drop on Low graphics and with reduced motion.
- `layout.js` holds the trailhead positions (fence, lanterns, paving) that both the village and the camera test use. The fence sits behind the starting camera, so the first view down the lantern path is clear; a camera test checks this.

`npm test` runs the quest, camera, touch control, bell, name card, sound and model tests in Node without a browser. The sound tests use a stand-in for the browser's audio engine that rejects the mistakes a real one throws on.

This chapter has a smooth follow camera, distinct squad and duel shots, a branching exploration route and a replay screen with a best discovery record. The lantern, bridge and shrine checkpoints survive retries and browser reloads when localStorage is available. New quest resets current progress only after confirmation; the best record remains. Soundtrack.js creates a quiet offline score with village, battle and shrine motifs. No session information leaves the device. The scenery, dinos and animation poses are procedural; Riku and Giri use reference-derived textured 3D meshes. There are no accounts, analytics or remote saves.

## Characters

Choose **Characters** on the title screen. Drag horizontally to rotate each character or vertically to tilt the view. Select the arrows to change characters. Back or Escape returns to the village title.

The gallery reuses the four gameplay models. `sculpture.js` builds curved surfaces from cross sections. `heroes.js` and `dinosaurs.js` define their materials, joints and poses. `gallery.js` handles the turntable and studio lighting. Keep independently moving joints outside static batches.

### Reference-derived Riku and Giri

Both embedded GLBs come from the approved reference-guided Meshy
reconstructions, with local material and geometry refinement. The final
pass selectively softens the rear rice-grain relief and preserves the
front geometry, expressions and accessories. The 150,000-triangle masters
are stored separately, not fetched at runtime. Exact visual parity with
the concept sheets is not claimed.

- Riku and Giri: 90,000 / 35,000 / 16,000 triangles (High / Medium / Low).
  Each GLB shares 2048px colour and normal atlases and a 1024px packed
  roughness/metalness atlas across LODs.
- The loader decodes meshopt geometry locally and creates localized
  arm/foot skin weights on the original complete models. Movement,
  jumps, attack effects, landing squash, Giri's gesture and victory pose
  retain the existing controls and game rules. The rigid integrated facial
  details are preserved rather than drawing the old procedural eyes again.
- High uses the source physical specular material, Low/Medium use a simpler
  standard material retaining the normal and roughness maps; all tiers
  use separate atlas-driven rice-pearl, soy-glaze and neutral-matte finishes, with the same compact shared reflection map. Giri is widened by four percent as a complete skinned rig to bring his silhouette closer to the character sheet, with his original facial and costume atlas intact.
- The gallery uses the same gameplay meshes. A missing or corrupt embedded
  asset falls back to the original procedural actor, not an external URL.

Asset authoring (optional; not needed for build/test): the provided local
finish masters can be converted using the exact attribute-aware
simplification and compression recipe in `tools/optimise-masters.mjs`.
Requires Node 22, `@gltf-transform/core@4.5.1`,
`@gltf-transform/functions@4.5.1`, `@gltf-transform/extensions@4.5.1`,
`meshoptimizer@1.3.0`, and `sharp` in a separate local package directory.
Execute once for each character, with `OPT_DEPS` pointing at that package's
package.json and the saved final GLB, e.g.:

```sh
OPT_DEPS=/tmp/rk-opt/package.json node --max-old-space-size=6144 \
  tools/optimise-masters.mjs Riku /path/to/Riku-Even-Rice-Back-Finish.glb assets/riku-sculpt.glb
OPT_DEPS=/tmp/rk-opt/package.json node --max-old-space-size=6144 \
  tools/optimise-masters.mjs Giri /path/to/Giri-Even-Rice-Back-Finish.glb assets/giri-sculpt.glb
npm test && npm run build
```

Earlier procedural art scripts remain for provenance and the fallback
workflow, but are not part of the current build or the new masters.
The complete self-contained build remains below the 15 MB budget.

## Three worlds

Use the world menu at the top of the title screen. The next world is also offered after ringing the bell. Each loads the same offline file and has its own best run and checkpoints. The original village keeps the existing save key. Switching worlds reloads the scene.

- **Lantern Village** keeps the original quest. Its garden is optional.
- **Blossom Vale** starts at Lotus Lake. Beat the horn herd, then go back and turn right for the Jade Seal. Take either line of lily pads to Thorn Chief and face the Lotus King at the moon gate.
- **Frost Peak** has three blue stars. Jump on the path by the lanterns, in the village and on the bridge. Each star turns gold when lit. Find five grains and defeat the captain to enter the shrine.

Frost Peak features independent snowbound cliff terraces, a narrow glacial causeway across a deep frozen gorge, a summit compass court, aurora-lit alpine ridges and ice-armoured stegosaurids. Blossom Vale uses limestone islands, waterfalls and a forked crossing. Each world keeps the same combat timings, health and grain counts.
