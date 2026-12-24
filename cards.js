import { active, open } from "./quest.js";

// Name cards for the big fights, shown once per attempt, the way action games
// introduce a boss: a short title and one line under it.
export const CARDS = {
  squad: { title: "Village Squad", line: "Four dinos at once" },
  captain: { title: "Bridge Captain", line: "Guardian of the red bridge" },
  guardian: { title: "Shrine Guardian", line: "Keeper of the Lost Bell" },
  rage: { title: "The guardian roars", line: "Dodge the tail sweep!" },
};

// The card to show now, or null. shown holds the cards already seen this attempt.
export function nextCard(q, shown) {
  if (!q.hp || q.won) return null;
  const pick = (key) => (shown.has(key) ? null : (shown.add(key), key));
  const boss = q.foes[1];
  if (boss.hp > 0 && open(q) && q.z < -16.02) {
    if (!shown.has("guardian")) return pick("guardian");
    if (boss.hp <= 5) return pick("rage");
    return null;
  }
  const captain = q.foes.find((e) => e.role === "captain");
  if (captain?.hp > 0 && active(q, captain)) return pick("captain");
  const squad = q.foes.some(
    (e) => !e.area && ["scout", "shield", "runner"].includes(e.role) && e.hp > 0 && active(q, e),
  );
  if (squad) return pick("squad");
  return null;
}
