/** The computer's only decision in Page Wars: which enemy character to shoot. */
import { livingEnemies, type GameState } from "./engine";

export type AiLevel = "Easy" | "Normal";

/**
 * Easy: any living enemy at random. Normal: the most dangerous one, armed characters first,
 * then whoever is closest to getting a gun (ties broken at random).
 */
export function pickTarget(s: GameState, level: AiLevel, rng: () => number): number {
  const enemies = livingEnemies(s, s.turn);
  if (!enemies.length) throw new Error("Nobody to shoot");
  if (level === "Easy") return enemies[Math.floor(rng() * enemies.length)].digit;
  const top = Math.max(...enemies.map((c) => c.stage));
  const worst = enemies.filter((c) => c.stage === top);
  return worst[Math.floor(rng() * worst.length)].digit;
}
