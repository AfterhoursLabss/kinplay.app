/**
 * Dots and Boxes rules and bots (docs/games/dots-and-boxes.md), kept free of UI so they can be
 * tested on their own. Pure functions: every change returns a new state.
 *
 * A board of n x n dots has 2n(n-1) lines, numbered with the horizontal ones first:
 *   horizontal  row * (n-1) + col        row 0..n-1, col 0..n-2
 *   vertical    n(n-1) + row * n + col   row 0..n-2, col 0..n-1
 */
import type { Level } from "../../lib/levels";

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const SIZES = [4, 5, 6, 7, 8, 9] as const;
const DEFAULT_SIZE: Record<number, number> = { 2: 6, 3: 7, 4: 7, 5: 8, 6: 9 };

/** Dots per side for this many players, unless they pick another size. */
export const defaultSize = (players: number) => DEFAULT_SIZE[players] ?? 6;
/** A valid board size, or the default for this many players. */
export const sizeFor = (size: number, players: number) => ((SIZES as readonly number[]).includes(size) ? size : defaultSize(players));
export const lineCount = (n: number) => 2 * n * (n - 1);
export const boxCount = (n: number) => (n - 1) * (n - 1);

export interface GameState {
  /** Dots per side. */
  size: number;
  /** Who drew each line, or null. */
  lines: (number | null)[];
  /** Who owns each square, or null. */
  boxes: (number | null)[];
  /** Seats not in this game: removed, or sitting it out. Their squares stay but they can't win. */
  out: boolean[];
  turn: number;
  /** Squares closed so far in this turn. */
  taken: number;
  last: number | null;
  over: boolean;
}

/* ---------- Geometry ---------- */

export const isAcross = (n: number, line: number) => line < n * (n - 1);
/** The line's first dot (left or top end). */
export function lineStart(n: number, line: number): { row: number; col: number } {
  if (isAcross(n, line)) return { row: Math.floor(line / (n - 1)), col: line % (n - 1) };
  const v = line - n * (n - 1);
  return { row: Math.floor(v / n), col: v % n };
}
export const across = (n: number, row: number, col: number) => row * (n - 1) + col;
export const down = (n: number, row: number, col: number) => n * (n - 1) + row * n + col;

/** The four lines around a square: top, bottom, left, right. */
export function sidesOf(n: number, box: number): number[] {
  const row = Math.floor(box / (n - 1)), col = box % (n - 1);
  return [across(n, row, col), across(n, row + 1, col), down(n, row, col), down(n, row, col + 1)];
}
/** The one or two squares a line touches. */
export function boxesOf(n: number, line: number): number[] {
  const { row, col } = lineStart(n, line), m = n - 1;
  if (isAcross(n, line)) return [...(row > 0 ? [(row - 1) * m + col] : []), ...(row < m ? [row * m + col] : [])];
  return [...(col > 0 ? [row * m + col - 1] : []), ...(col < m ? [row * m + col] : [])];
}

/* ---------- Playing ---------- */

export function newGame(size: number, players: number, first: number, out: boolean[] = Array(players).fill(false)): GameState {
  return { size, lines: Array(lineCount(size)).fill(null), boxes: Array(boxCount(size)).fill(null), out, turn: first, taken: 0, last: null, over: false };
}

const nextSeat = (out: boolean[], from: number) => {
  for (let k = 1; k <= out.length; k++) { const i = (from + k) % out.length; if (!out[i]) return i; }
  return from;
};

/** Draws a line for `seat`. Closing a square keeps the turn. Null if it isn't their turn or the line is taken. */
export function draw(s: GameState, seat: number, line: number): GameState | null {
  if (s.over || s.turn !== seat || !Number.isInteger(line) || line < 0 || line >= s.lines.length || s.lines[line] !== null) return null;
  const lines = s.lines.map((l, i) => (i === line ? seat : l));
  const closed = boxesOf(s.size, line).filter((b) => sidesOf(s.size, b).every((l) => lines[l] !== null));
  const boxes = closed.length ? s.boxes.map((b, i) => (closed.includes(i) ? seat : b)) : s.boxes;
  const over = lines.every((l) => l !== null);
  return {
    ...s, lines, boxes, last: line, over,
    turn: closed.length || over ? seat : nextSeat(s.out, seat),
    taken: closed.length ? s.taken + closed.length : over ? s.taken : 0,
  };
}

/** Takes someone out of the game. Their lines and squares stay; the last player left wins. */
export function removePlayer(s: GameState, seat: number): GameState {
  if (s.out[seat]) return s;
  const out = s.out.map((o, i) => o || i === seat);
  const over = s.over || out.filter((o) => !o).length <= 1;
  return { ...s, out, over, ...(s.turn === seat && !over ? { turn: nextSeat(out, seat), taken: 0 } : {}) };
}

export const scores = (s: Pick<GameState, "boxes" | "out">) => s.out.map((_, seat) => s.boxes.filter((b) => b === seat).length);

/** Final (or current) order: most squares first, ties share a place, removed players last with no place. */
export function ranking(s: Pick<GameState, "boxes" | "out">): { seat: number; score: number; place: number | null }[] {
  const pts = scores(s);
  const place = (seat: number) => (s.out[seat] ? null : 1 + pts.filter((p, i) => !s.out[i] && p > pts[seat]).length);
  return pts.map((score, seat) => ({ seat, score, place: place(seat) }))
    .sort((a, b) => (a.place ?? 99) - (b.place ?? 99) || b.score - a.score || a.seat - b.seat);
}
export const winners = (s: Pick<GameState, "boxes" | "out">) => ranking(s).filter((r) => r.place === 1).map((r) => r.seat);

/* ---------- Initials ---------- */

/** What each player's squares show: one letter, two if someone shares it, and a number if those match as well. */
export function initials(names: string[]): string[] {
  const letters = names.map((n) => [...new Intl.Segmenter().segment(n.trim() || "?")].map((x) => x.segment));
  const one = letters.map((l) => l[0].toUpperCase());
  const two = letters.map((l, i) => one[i] + (l[1]?.trim() ?? "").toLowerCase());
  const same = (all: string[], i: number) => all.filter((x) => x === all[i]).length > 1;
  return names.map((_, i) => (!same(one, i) ? one[i] : !same(two, i) ? two[i] : `${two[i]}${two.slice(0, i + 1).filter((x) => x === two[i]).length}`));
}

/* ---------- Bots ---------- */

type Rng = () => number;
const pick = <T,>(list: T[], rng: Rng): T => list[Math.floor(rng() * list.length)];
const drawnSides = (n: number, drawn: boolean[], box: number) => sidesOf(n, box).filter((l) => drawn[l]).length;

/** How many squares can be closed one after another from here. */
function takeable(n: number, start: boolean[]): number {
  const drawn = [...start];
  let count = 0;
  for (let found = true; found;) {
    found = false;
    for (let b = 0; b < boxCount(n); b++) {
      const open = sidesOf(n, b).filter((l) => !drawn[l]);
      if (open.length !== 1) continue;
      drawn[open[0]] = true;
      // The line can finish the square next door too.
      count += boxesOf(n, open[0]).filter((x) => drawnSides(n, drawn, x) === 4).length;
      found = true;
    }
  }
  return count;
}

export interface Chain { length: number; loop: boolean }

/** Rows of joined squares with exactly two sides drawn. */
export function chains(n: number, drawn: boolean[]): Chain[] {
  const inChain = (b: number) => drawnSides(n, drawn, b) === 2;
  const seen = new Set<number>();
  const found: Chain[] = [];
  for (let b = 0; b < boxCount(n); b++) {
    if (seen.has(b) || !inChain(b)) continue;
    const stack = [b];
    let length = 0, joins = 0;
    seen.add(b);
    while (stack.length) {
      const x = stack.pop()!;
      length++;
      for (const l of sidesOf(n, x)) {
        if (drawn[l]) continue;
        const next = boxesOf(n, l).find((y) => y !== x);
        if (next === undefined || !inChain(next)) continue;
        joins++;
        if (!seen.has(next)) { seen.add(next); stack.push(next); }
      }
    }
    found.push({ length, loop: joins === length * 2 });
  }
  return found;
}

/**
 * Squares the player who must open the next chain ends up ahead by (usually negative), when both
 * sides open the shortest first and leave the last 2 of a long chain whenever that pays.
 */
function openingWorth(sorted: Chain[]): number {
  if (!sorted.length) return 0;
  const [{ length, loop }, ...rest] = sorted;
  const after = openingWorth(rest);
  const takeAll = length + after;
  return -(!loop && length >= 3 ? Math.max(takeAll, length - 4 - after) : takeAll);
}

/** The line that leaves the last 2 squares of a long chain, if giving them up wins more later. */
function leaveTwo(s: GameState, drawn: boolean[], closing: number[]): number | null {
  const n = s.size;
  if (s.taken < 1 || closing.length !== 1 || takeable(n, drawn) !== 2) return null;
  const pair = boxesOf(n, closing[0]);
  const second = pair.find((b) => drawnSides(n, drawn, b) === 2);
  if (pair.length !== 2 || second === undefined) return null;
  const end = sidesOf(n, second).find((l) => !drawn[l] && l !== closing[0])!;
  // Only when everything else is chains; while quiet lines remain it is better to take both.
  const after = drawn.map((d, l) => d || l === end || l === closing[0]);
  if (after.some((d, l) => !d && isQuiet(n, after, l))) return null;
  const rest = chains(n, after).sort((a, b) => a.length - b.length);
  if (!rest.some((c) => c.length >= 3)) return null;
  const worth = openingWorth(rest);
  return -2 - worth > 2 + worth ? end : null;
}

/** Drawing this line doesn't give the next player a square. */
const isQuiet = (n: number, drawn: boolean[], line: number) => boxesOf(n, line).every((b) => drawnSides(n, drawn, b) < 2);

/** The line a bot draws. Medium also plays for people who run out of time or drop off. */
export function botLine(s: GameState, level: Level, rng: Rng): number {
  const n = s.size;
  const drawn = s.lines.map((l) => l !== null);
  const free = drawn.flatMap((d, l) => (d ? [] : [l]));
  if (level === "Easy") return pick(free, rng);

  const closing = free.filter((l) => boxesOf(n, l).some((b) => drawnSides(n, drawn, b) === 3));
  if (closing.length) return (level === "Hard" ? leaveTwo(s, drawn, closing) : null) ?? pick(closing, rng);

  const quiet = free.filter((l) => isQuiet(n, drawn, l));
  if (quiet.length) return pick(quiet, rng);

  // Something has to be given away: as little as possible, which is the shortest chain.
  const cost = free.map((l) => takeable(n, drawn.map((d, i) => d || i === l)));
  const least = Math.min(...cost);
  const cheapest = free.filter((_, i) => cost[i] === least);
  if (level === "Hard" && least === 2) {
    // Split a pair down the middle, so the other player can't leave it and pass the move back.
    const middle = cheapest.filter((l) => { const b = boxesOf(n, l); return b.length === 2 && b.every((x) => drawnSides(n, drawn, x) === 2); });
    if (middle.length) return pick(middle, rng);
  }
  return pick(cheapest, rng);
}
