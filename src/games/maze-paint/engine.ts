import { LEVEL_DATA } from "./levels";

/** Maze Paint rules. Pure functions, no React. See docs/games/maze-paint.md. */
export type Dir = "U" | "D" | "L" | "R";
const STEP: Record<Dir, [number, number]> = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };

export interface Maze { size: number; walls: boolean[]; start: number; open: number; solution: string }
export const LEVEL_COUNT = LEVEL_DATA.length;

export function mazeOf(level: number): Maze {
  const [picture, solution] = LEVEL_DATA[level - 1].split(" "), cells = [...picture.replaceAll("/", "")];
  return { size: picture.indexOf("/"), walls: cells.map((c) => c === "#"), start: cells.indexOf("o"), open: cells.filter((c) => c !== "#").length, solution };
}
export const hasStars = (level: number) => level > 40;
/** Most undos allowed, or null for no limit. */
export const undoLimit = (level: number): number | null => (level > 80 ? 10 : level > 60 ? 20 : null);
/** Undos that still earn 2 stars. */
export const TWO_STAR_UNDOS = 5;
export function starsFor(level: number, undos: number): 0 | 1 | 2 | 3 {
  if (!hasStars(level)) return 0;
  return undos === 0 ? 3 : undos <= TWO_STAR_UNDOS ? 2 : 1;
}

export interface Play {
  level: number;
  /** The painted tiles in order. The ball is on the last one. No tile is ever in it twice. */
  path: number[];
  undos: number;
  phase: "play" | "done" | "out";
}

export const startLevel = (level: number): Play => ({ level, path: [mazeOf(level).start], undos: 0, phase: "play" });
export const ballOf = (p: Play) => p.path[p.path.length - 1];

/** The tile beside `at` in a direction, or null if a wall or the edge is there. */
function beside(m: Maze, at: number, dir: Dir): number | null {
  const [dr, dc] = STEP[dir], r = Math.floor(at / m.size) + dr, c = (at % m.size) + dc, to = r * m.size + c;
  return r < 0 || c < 0 || r >= m.size || c >= m.size || m.walls[to] ? null : to;
}
/** How many ways the line could go on from the tile at `i`, when it was that long. */
function waysOn(path: number[], i: number, m: Maze): number {
  const before = new Set(path.slice(0, i + 1));
  return (["U", "D", "L", "R"] as const).filter((d) => { const to = beside(m, path[i], d); return to !== null && !before.has(to); }).length;
}
/** No unpainted tile beside the ball. */
export const isStuck = (p: Play, m: Maze) => p.phase === "play" && waysOn(p.path, p.path.length - 1, m) === 0;

/** Paints the next tile. One step is one tile. Returns the same state if a wall or a painted tile is in the way. */
export function step(p: Play, m: Maze, dir: Dir): Play {
  if (p.phase !== "play") return p;
  const to = beside(m, ballOf(p), dir);
  if (to === null || p.path.includes(to)) return p;
  const next: Play = { ...p, path: [...p.path, to] };
  if (next.path.length === m.open) return { ...next, phase: "done" };
  const limit = undoLimit(p.level);
  return limit !== null && next.undos >= limit && isStuck(next, m) ? { ...next, phase: "out" } : next;
}

/** Takes the line back to the last tile where it could have gone another way, or to the start. */
export function undo(p: Play, m: Maze): Play {
  const limit = undoLimit(p.level);
  if (p.phase !== "play" || p.path.length < 2 || (limit !== null && p.undos >= limit)) return p;
  let i = p.path.length - 2;
  while (i > 0 && waysOn(p.path, i, m) < 2) i--;
  return { ...p, path: p.path.slice(0, i + 1), undos: p.undos + 1 };
}

/** What is kept on the device: the highest open level, and the best stars for each level that has them. */
export interface Progress { unlocked: number; stars: Record<string, number> }
export const NEW_PROGRESS: Progress = { unlocked: 1, stars: {} };

export function complete(p: Progress, level: number, undos: number): Progress {
  const stars = Math.max(p.stars[level] ?? 0, starsFor(level, undos));
  // One past the last level means all of them are finished.
  return { unlocked: Math.max(p.unlocked, level + 1), stars: stars ? { ...p.stars, [level]: stars } : p.stars };
}
export function checkProgress(data: unknown): Progress | null {
  const p = data as Progress;
  return p && Number.isInteger(p.unlocked) && p.unlocked >= 1 && p.unlocked <= LEVEL_COUNT + 1 && p.stars && typeof p.stars === "object" ? p : null;
}
