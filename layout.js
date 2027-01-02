// Where the lantern path begins. Riku cannot walk south of z = 24, and the
// camera follows up to about 7 units behind him. camera.test.js checks that
// nothing here stands between the camera and Riku at the start.
export const TRAILHEAD = { fence: 33.4, lanterns: [18.2, 22.7, 32.6], groundZ: 25.2, groundDepth: 16.6 };

// Braziers burn at the four corners of the shrine court, outside the space
// Riku and the guardian can walk.
export const BRAZIERS = [
  [-5.3, -17.2],
  [5.3, -17.2],
  [-5.3, -26.6],
  [5.3, -26.6],
];

// In the character gallery, the diagonal sheathed sword projects farther
// sideways at a three-quarter angle than it does face-on. Preserve the
// face-on comparison framing and give the sword room on narrow screens.
export function galleryDistance(index,aspect,yaw) {
  const distance=index<2?Math.max(9.2,7.85/aspect):Math.max(5.25,4.8/aspect);
  const fit=index===0&&aspect<.85?1+.13*Math.abs(Math.sin(yaw)):1;
  return distance*fit;
}
