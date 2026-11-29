/** The computer's only decision in Page Wars: which enemy character to shoot. */
import { livingEnemies, type Character, type GameState } from "./engine";

export type AiLevel = "Easy" | "Normal";

/**
 * Easy: any living enemy at random. Normal: the most dangerous one: a loaded gun first (most
 * bullets left), then a gun still loading (most bullets in), then whoever is closest to getting a
 * gun (ties broken at random).
 */
const danger = (c: Character) => c.stage * 10 + (c.ready ? 5 + (c.ammo ?? 0) : (c.ammo ?? 0));

export function pickTarget(s: GameState, level: AiLevel, rng: () => number): number {
  const enemies = livingEnemies(s, s.turn);
  if (!enemies.length) throw new Error("Nobody to shoot");
  if (level === "Easy") return enemies[Math.floor(rng() * enemies.length)].digit;
  const top = Math.max(...enemies.map(danger));
  const worst = enemies.filter((c) => danger(c) === top);
  return worst[Math.floor(rng() * worst.length)].digit;
}
