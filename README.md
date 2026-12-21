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

Auto starts from device capabilities and adjusts resolution and quality with sustained frame times. Low uses direct rendering, baked shading and contact shadows. Medium adds sky reflections, light shafts, bloom and colour grading on supported devices. High increases shadow resolution and adds film grain and depth of field in Characters and at the bell. Select a level on the title screen to lock the effects tier. Auto still adjusts render scale within that level. The game stops drawing when hidden.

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
