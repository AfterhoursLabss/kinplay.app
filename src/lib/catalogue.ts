import { games, type Game } from "@/data/games";

/** Games that can be played right now (the rest are "coming soon" teasers). */
export const liveGames: Game[] = games.filter((g) => g.status === "live");

/** "3–12 Players" -> { min: 3, max: 12 }; "2 Players" -> { min: 2, max: 2 } */
export function parsePlayers(players: string) {
  const m = players.match(/(\d+)(?:\D+(\d+))?/);
  if (!m) return { min: 1, max: 1 };
  return { min: Number(m[1]), max: Number(m[2] ?? m[1]) };
}

/** Smallest and largest group size across all live games, e.g. "1–12". */
export function livePlayerRange() {
  const ranges = liveGames.map((g) => parsePlayers(g.players));
  const min = Math.min(...ranges.map((r) => r.min));
  const max = Math.max(...ranges.map((r) => r.max));
  return { min, max, label: min === max ? `${min}` : `${min}–${max}` };
}
