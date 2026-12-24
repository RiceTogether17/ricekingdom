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
