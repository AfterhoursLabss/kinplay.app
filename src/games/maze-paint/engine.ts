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
/** The fewest moves the level solver found. */
export const bestMoves = (level: number) => LEVEL_DATA[level - 1].split(" ")[1].length;

export const hasStars = (level: number) => level > 40;
/** Most moves allowed, or null for no limit. Worked out in tenths so 1.2 × 30 is exactly 36. */
export function moveLimit(level: number): number | null {
  const tenths = level > 80 ? 12 : level > 60 ? 15 : 0;
  return tenths ? Math.ceil((bestMoves(level) * tenths) / 10) : null;
}
export function starsFor(level: number, moves: number): 0 | 1 | 2 | 3 {
  if (!hasStars(level)) return 0;
  const best = bestMoves(level);
  return moves <= best ? 3 : moves * 10 <= best * 13 ? 2 : 1;
}

export interface Play {
  level: number;
  ball: number;
  painted: boolean[];
  moves: number;
  /** The squares of the last roll in order, starting where the ball was. */
  roll: number[];
  phase: "play" | "done" | "out";
}

export function startLevel(level: number): Play {
  const m = mazeOf(level);
  return { level, ball: m.start, painted: m.walls.map((_, i) => i === m.start), moves: 0, roll: [m.start], phase: "play" };
}

/** Rolls the ball until a wall stops it, painting as it goes. Returns the same state if it can't move. */
export function move(p: Play, m: Maze, dir: Dir): Play {
  if (p.phase !== "play") return p;
  const [dr, dc] = STEP[dir], roll = [p.ball];
  let r = Math.floor(p.ball / m.size), c = p.ball % m.size;
  const free = (r: number, c: number) => r >= 0 && c >= 0 && r < m.size && c < m.size && !m.walls[r * m.size + c];
  while (free(r + dr, c + dc)) { r += dr; c += dc; roll.push(r * m.size + c); }
  if (roll.length === 1) return p;
  const painted = [...p.painted];
  for (const i of roll) painted[i] = true;
  const moves = p.moves + 1, limit = moveLimit(p.level);
  const done = painted.filter(Boolean).length === m.open;
  return { ...p, ball: roll.at(-1)!, painted, moves, roll, phase: done ? "done" : limit !== null && moves >= limit ? "out" : "play" };
}

/** What is kept on the device: the highest open level, and the best stars for each level that has them. */
export interface Progress { unlocked: number; stars: Record<string, number> }
export const NEW_PROGRESS: Progress = { unlocked: 1, stars: {} };

export function complete(p: Progress, level: number, moves: number): Progress {
  const stars = Math.max(p.stars[level] ?? 0, starsFor(level, moves));
  // One past the last level means all of them are finished.
  return { unlocked: Math.max(p.unlocked, level + 1), stars: stars ? { ...p.stars, [level]: stars } : p.stars };
}
export function checkProgress(data: unknown): Progress | null {
  const p = data as Progress;
  return p && Number.isInteger(p.unlocked) && p.unlocked >= 1 && p.unlocked <= LEVEL_COUNT + 1 && p.stars && typeof p.stars === "object" ? p : null;
}
