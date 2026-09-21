import { nextRandom } from "../../lib/prng";

export type Dir = "up" | "down" | "left" | "right";
export interface Point { x: number; y: number }
export type Status = "ready" | "playing" | "paused" | "over" | "won";
export interface SnakeOptions { cols: number; rows: number; wrap: boolean }

export interface SnakeState extends SnakeOptions {
  /** Head first. */
  snake: Point[];
  dir: Dir;
  /** Turns waiting to be applied, at most two, so quick swipes aren't lost. */
  queue: Dir[];
  food: Point | null;
  score: number;
  seed: number;
  status: Status;
  ticks: number;
  /** Why the game ended. */
  cause?: "wall" | "self";
}

export type Action =
  | { type: "new"; opts: SnakeOptions; seed: number }
  | { type: "turn"; dir: Dir }
  | { type: "step" }
  | { type: "pause" }
  | { type: "resume" };

const DELTA: Record<Dir, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

/** A random cell that the snake is not on, or null when the board is full. */
export function freeCell(cols: number, rows: number, snake: Point[], seed: number) {
  const taken = new Set(snake.map((p) => p.y * cols + p.x));
  const free: number[] = [];
  for (let i = 0; i < cols * rows; i++) if (!taken.has(i)) free.push(i);
  if (!free.length) return { cell: null, seed };
  const [r, next] = nextRandom(seed);
  const i = free[Math.floor(r * free.length)];
  return { cell: { x: i % cols, y: Math.floor(i / cols) }, seed: next };
}

export function newGame(opts: SnakeOptions, seed: number): SnakeState {
  const cy = Math.floor(opts.rows / 2);
  const cx = Math.floor(opts.cols / 2);
  const snake = [{ x: cx + 1, y: cy }, { x: cx, y: cy }, { x: cx - 1, y: cy }];
  const { cell, seed: next } = freeCell(opts.cols, opts.rows, snake, seed);
  return { ...opts, snake, dir: "right", queue: [], food: cell, score: 0, seed: next, status: "ready", ticks: 0 };
}

/** One tick of movement. */
export function step(s: SnakeState): SnakeState {
  if (s.status !== "playing") return s;
  const dir = s.queue[0] ?? s.dir;
  const queue = s.queue.slice(1);
  const head = s.snake[0];
  let x = head.x + DELTA[dir].x;
  let y = head.y + DELTA[dir].y;
  if (s.wrap) {
    x = (x + s.cols) % s.cols;
    y = (y + s.rows) % s.rows;
  } else if (x < 0 || y < 0 || x >= s.cols || y >= s.rows) {
    return { ...s, dir, queue, status: "over", cause: "wall" };
  }
  const eating = s.food !== null && s.food.x === x && s.food.y === y;
  // When not eating the tail moves out of the way, so the head may enter the tail's old cell.
  const body = eating ? s.snake : s.snake.slice(0, -1);
  if (body.some((p) => p.x === x && p.y === y)) return { ...s, dir, queue, status: "over", cause: "self" };
  const snake = [{ x, y }, ...body];
  if (!eating) return { ...s, snake, dir, queue, ticks: s.ticks + 1 };
  const { cell, seed } = freeCell(s.cols, s.rows, snake, s.seed);
  return { ...s, snake, dir, queue, food: cell, seed, score: s.score + 1, ticks: s.ticks + 1, status: cell ? "playing" : "won" };
}

export function reduce(s: SnakeState, a: Action): SnakeState {
  switch (a.type) {
    case "new":
      return newGame(a.opts, a.seed);
    case "turn": {
      if (s.status !== "ready" && s.status !== "playing") return s;
      const last = s.queue[s.queue.length - 1] ?? s.dir;
      const valid = a.dir !== last && a.dir !== OPPOSITE[last] && s.queue.length < 2;
      // Any input starts the game; a turn straight back into the body is ignored.
      return { ...s, queue: valid ? [...s.queue, a.dir] : s.queue, status: "playing" };
    }
    case "step":
      return step(s);
    case "pause":
      return s.status === "playing" ? { ...s, status: "paused" } : s;
    case "resume":
      return s.status === "paused" ? { ...s, status: "playing" } : s;
  }
}

/** Milliseconds per tick: starts at `base` and gets quicker every few foods. */
export const speedMs = (base: number, score: number) => Math.max(55, base - Math.floor(score / 3) * 5);
