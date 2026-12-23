import { nextRandom } from "../../lib/prng";

/**
 * Slice the Fruit rules and movement. Pure functions, no React. See docs/games/slice-the-fruit.md.
 * The play area is always 100 units high; its width follows the shape of the screen, so fruit grows with the display.
 */
export const HEIGHT = 100;
export const MODES = ["Classic", "Timed", "Relaxed"] as const;
export type Mode = (typeof MODES)[number];
export const SECONDS: Record<Mode, number | null> = { Classic: null, Timed: 60, Relaxed: 90 };
export const MAX_MISSES = 3;
export const BOMB_PENALTY = 10;
export const FRUITS = ["apple", "orange", "lemon", "watermelon", "plum", "peach"] as const;
export type Fruit = (typeof FRUITS)[number];
const SIZES: Record<Fruit | "bomb", number> = { apple: 6, orange: 6, lemon: 5.4, watermelon: 7.6, plum: 5.2, peach: 5.8, bomb: 5.8 };
const GRAVITY = 62;
/** A swipe also ends when this long goes by without another fruit, so holding the finger down isn't one endless combo. */
const SWIPE_GAP = 0.5;

export interface Item { id: number; kind: Fruit | "bomb"; x: number; y: number; vx: number; vy: number; r: number; angle: number; spin: number }
/** Something to look at only: the halves of a fruit, a bomb's puff, or points won. */
export interface Effect { id: number; type: "slice" | "puff" | "combo" | "miss"; kind: Fruit | "bomb"; x: number; y: number; vx: number; vy: number; r: number; angle: number; age: number; n: number }
export const EFFECT_LIFE = 0.9;

export interface Game {
  mode: Mode; width: number; seed: number; nextId: number;
  items: Item[]; effects: Effect[];
  score: number; misses: number; bombs: number; sliced: number; bestCombo: number;
  /** Seconds left, or null in Classic. */
  left: number | null;
  /** Seconds until the next toss. */
  wait: number;
  swipe: { count: number; idle: number; x: number; y: number } | null;
  over: boolean;
  why: "misses" | "bomb" | "time" | null;
}

export const newGame = (mode: Mode, width: number, seed: number): Game => ({
  mode, width, seed, nextId: 1, items: [], effects: [], score: 0, misses: 0, bombs: 0, sliced: 0, bestCombo: 0, left: SECONDS[mode], wait: 0.6, swipe: null, over: false, why: null,
});

/** How hard the game is at a score: how fast time runs for the fruit, the biggest group, and the share of bombs. */
export function difficulty(mode: Mode, score: number) {
  const t = Math.min(1, score / 150);
  return {
    speed: 1 + 0.45 * t,
    group: 2 + Math.round(3 * t),
    pause: 1.25 - 0.5 * t,
    bombs: mode === "Relaxed" || score < 5 ? 0 : 0.1 + 0.16 * t,
  };
}

function toss(g: Game): Game {
  let seed = g.seed, nextId = g.nextId;
  const rnd = () => { const [v, s] = nextRandom(seed); seed = s; return v; };
  const d = difficulty(g.mode, g.score), items = [...g.items], n = 1 + Math.floor(rnd() * d.group);
  let bombs = 0;
  for (let i = 0; i < n; i++) {
    // There is always a fruit, and never more than two bombs, in a toss.
    const bomb = i > 0 && bombs < 2 && rnd() < d.bombs;
    if (bomb) bombs++;
    const kind = bomb ? "bomb" : FRUITS[Math.floor(rnd() * FRUITS.length)], r = SIZES[kind];
    const peak = HEIGHT * (0.55 + 0.33 * rnd()), up = Math.sqrt(2 * GRAVITY * (peak + r)), time = (2 * up) / GRAVITY;
    // Starts and lands inside the screen, so it never leaves by the sides.
    const room = Math.max(0, g.width - 2 * r), from = r + room * rnd(), reach = Math.min(room, HEIGHT * 0.6);
    const to = Math.min(g.width - r, Math.max(r, from + (rnd() - 0.5) * reach));
    items.push({ id: nextId++, kind, x: from, y: HEIGHT + r + i * 5, vx: (to - from) / time, vy: -up, r, angle: rnd() * 360, spin: (rnd() - 0.5) * 220 });
  }
  return { ...g, items, seed, nextId, wait: d.pause * (0.8 + 0.4 * rnd()) };
}

/** Pays out the combo of a swipe that has ended: 3 or more fruits are worth as many points again. */
export function endSwipe(g: Game): Game {
  const s = g.swipe;
  if (!s) return g;
  if (s.count < 3) return { ...g, swipe: null };
  // Kept away from the edges so the words can be read.
  const effect: Effect = { id: g.nextId, type: "combo", kind: "apple", x: Math.max(20, Math.min(g.width - 20, s.x)), y: Math.max(16, s.y), vx: 0, vy: -8, r: 6, angle: 0, age: 0, n: s.count };
  return { ...g, swipe: null, score: g.score + s.count, bestCombo: Math.max(g.bestCombo, s.count), effects: [...g.effects, effect], nextId: g.nextId + 1 };
}
const finish = (g: Game, why: Game["why"]): Game => ({ ...endSwipe(g), over: true, why });

/** Moves everything on by `dt` seconds. After the end only the effects still move. */
export function step(g: Game, dt: number): Game {
  const drift = dt * GRAVITY;
  let n: Game = {
    ...g,
    effects: g.effects.map((e) => ({ ...e, age: e.age + dt, x: e.x + e.vx * dt, y: e.y + e.vy * dt, vy: e.type === "slice" ? e.vy + drift : e.vy })).filter((e) => e.age < EFFECT_LIFE),
  };
  if (g.over) return n;
  if (n.swipe) n = n.swipe.idle + dt > SWIPE_GAP ? endSwipe(n) : { ...n, swipe: { ...n.swipe, idle: n.swipe.idle + dt } };

  const t = dt * difficulty(g.mode, g.score).speed, items: Item[] = [];
  for (const i of n.items) {
    const moved = { ...i, x: i.x + i.vx * t, y: i.y + i.vy * t + (GRAVITY * t * t) / 2, vy: i.vy + GRAVITY * t, angle: i.angle + i.spin * t };
    if (moved.vy <= 0 || moved.y - moved.r <= HEIGHT) { items.push(moved); continue; }
    if (i.kind === "bomb" || g.mode !== "Classic") continue;
    n = { ...n, misses: n.misses + 1, nextId: n.nextId + 1, effects: [...n.effects, { id: n.nextId, type: "miss", kind: i.kind, x: moved.x, y: HEIGHT - 5, vx: 0, vy: 0, r: 4, angle: 0, age: 0, n: 0 }] };
  }
  n = { ...n, items };
  if (n.misses >= MAX_MISSES) return finish(n, "misses");
  if (n.left !== null) {
    n.left = Math.max(0, n.left - dt);
    if (n.left === 0) return finish(n, "time");
  }
  n.wait -= dt;
  return n.wait <= 0 ? toss(n) : n;
}

/** How close a swipe from a to b comes to a point. */
function distance(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/** Cuts everything the swipe crosses between two points. Returns the same game if it crosses nothing. */
export function slice(g: Game, ax: number, ay: number, bx: number, by: number): Game {
  if (g.over || (ax === bx && ay === by)) return g;
  const hit = g.items.filter((i) => distance(i.x, i.y, ax, ay, bx, by) <= i.r);
  if (!hit.length) return g;
  const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  let n: Game = { ...g, items: g.items.filter((i) => !hit.includes(i)), effects: [...g.effects] };
  // Fruit first, so fruit cut in the same stroke as a bomb still counts.
  for (const i of [...hit].sort((a, b) => Number(a.kind === "bomb") - Number(b.kind === "bomb"))) {
    const base = { id: n.nextId, kind: i.kind, x: i.x, y: i.y, r: i.r, angle, age: 0, n: 0 };
    n.nextId++;
    if (i.kind !== "bomb") {
      n.effects.push({ ...base, type: "slice", vx: i.vx, vy: Math.min(i.vy, 0) * 0.5 });
      n = { ...n, score: n.score + 1, sliced: n.sliced + 1, swipe: { count: (n.swipe?.count ?? 0) + 1, idle: 0, x: i.x, y: i.y } };
      continue;
    }
    n.effects.push({ ...base, type: "puff", vx: 0, vy: 0 });
    n.bombs++;
    if (n.mode === "Classic") return finish(n, "bomb");
    n = endSwipe(n);
    n.score = Math.max(0, n.score - BOMB_PENALTY);
  }
  return n;
}

/** Keeps everything on screen when the play area changes shape. */
export const resize = (g: Game, width: number): Game =>
  width === g.width ? g : { ...g, width, items: g.items.map((i) => ({ ...i, x: (i.x * width) / g.width, vx: (i.vx * width) / g.width })) };
