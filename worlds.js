export const realms = [
  {
    id: "village",
    name: "Lantern Village",
    mission: "Find five grains. Ring the bell.",
  },
  {
    id: "bloom",
    name: "Blossom Vale",
    mission: "Win the Jade Seal before you cross the bridge.",
  },
  {
    id: "frost",
    name: "Frost Peak",
    mission: "Jump on all three blue stars to open the shrine.",
  },
];
export const world =
  realms.find((w) => "#" + w.id === globalThis.location?.hash) || realms[0];
export const frost = world.id === "frost",
  bloom = world.id === "bloom";
export const stars = [
  [-2, 11.5],
  [2, 6.8],
  [0, -8],
];
export function worldStorage(store, id) {
  if (!store || id === "village") return store;
  return {
    getItem: (key) => store.getItem(key + "-" + id),
    setItem: (key, data) => store.setItem(key + "-" + id, data),
  };
}
export function trial(q) {
  if (q.realm === "bloom" && !q.relic) return "Go right for the Jade Seal";
  if (q.realm === "frost" && q.stars !== 7) return "Jump on the blue stars";
  return "";
}
export function lightStars(q) {
  if (q.realm !== "frost" || q.y < 0.4) return false;
  const old = q.stars;
  stars.forEach(([x, z], i) => {
    if (Math.hypot(x - q.x, z - q.z) < 1.14) q.stars |= 1 << i;
  });
  return old !== q.stars;
}
export function trail(id) {
  if (id === "bloom")
    return [
      [0, 19],
      [-2, 13],
      [1, 8],
      [6.7, 7],
      [10, 6.2],
      [0, -3],
      [1, -7],
      [-1, -12],
    ];
  if (id === "frost")
    return [
      [1.8, 18],
      [-2, 11.5],
      [2, 6.8],
      [-1, 2],
      [0, -3],
      [0, -8],
      [-1, -12],
      [2, -14],
    ];
  return [
    [0, 6],
    [-1.7, 4],
    [0.92, 2],
    [0, -2],
    [0, -6],
    [0, -9],
    [-1.6, -12],
    [1.7, -14],
  ];
}
