import { nextRandom } from "../../lib/prng";

export const SIZE = 4;
export const GOAL = 2048;
export type Dir = "up" | "down" | "left" | "right";

export interface Tile {
  /** Stable id so the UI can animate a tile sliding to its new cell. */
  id: number;
  value: number;
  row: number;
  col: number;
  /** Created by a merge on the last move. */
  merged: boolean;
  /** Spawned after the last move. */
  isNew: boolean;
}

interface Snapshot { tiles: Tile[]; score: number; moves: number }

export interface State {
  tiles: Tile[];
  /** Tiles that slid into another and were absorbed on the last move (drawn briefly, then dropped). */
  ghosts: Tile[];
  score: number;
  moves: number;
  nextId: number;
  seed: number;
  /** A tile has reached 2048 at some point. */
  won: boolean;
  /** The player chose to keep playing after reaching 2048. */
  keepGoing: boolean;
  over: boolean;
  /** One step of undo. */
  prev: Snapshot | null;
}

/** The cells of line `i`, ordered from the edge tiles slide towards to the far edge. */
function line(dir: Dir, i: number): [number, number][] {
  const idx = [0, 1, 2, 3];
  switch (dir) {
    case "left": return idx.map((k) => [i, k]);
    case "right": return idx.map((k) => [i, SIZE - 1 - k]);
    case "up": return idx.map((k) => [k, i]);
    case "down": return idx.map((k) => [SIZE - 1 - k, i]);
  }
}

/** Slide and merge. Pure: returns new tiles, absorbed ghosts, the score gained, and whether anything changed. */
export function slide(tiles: Tile[], dir: Dir) {
  const grid = new Map<number, Tile>(tiles.map((t) => [t.row * SIZE + t.col, t]));
  const out: Tile[] = [];
  const ghosts: Tile[] = [];
  let gained = 0;
  let moved = false;
  for (let i = 0; i < SIZE; i++) {
    const cells = line(dir, i);
    const inLine = cells.map(([r, c]) => grid.get(r * SIZE + c)).filter((t): t is Tile => !!t);
    let pos = 0;
    let last: Tile | null = null; // the tile most recently placed in this line
    for (const t of inLine) {
      if (last && last.value === t.value && !last.merged) {
        // Merge into `last`. Each tile can merge at most once per move.
        last.value *= 2;
        last.merged = true;
        gained += last.value;
        ghosts.push({ ...t, row: last.row, col: last.col, merged: false, isNew: false });
        moved = true;
        continue;
      }
      const [row, col] = cells[pos++];
      if (t.row !== row || t.col !== col) moved = true;
      last = { ...t, row, col, merged: false, isNew: false };
      out.push(last);
    }
  }
  return { tiles: out, ghosts, gained, moved };
}

/** True if any move is possible. */
export function canMove(tiles: Tile[]): boolean {
  if (tiles.length < SIZE * SIZE) return true;
  const v = new Map(tiles.map((t) => [t.row * SIZE + t.col, t.value]));
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const x = v.get(r * SIZE + c);
      if (c + 1 < SIZE && v.get(r * SIZE + c + 1) === x) return true;
      if (r + 1 < SIZE && v.get((r + 1) * SIZE + c) === x) return true;
    }
  return false;
}

/** Add a 2 (90%) or a 4 (10%) on a random empty cell. */
function spawn(tiles: Tile[], seed: number, nextId: number) {
  const taken = new Set(tiles.map((t) => t.row * SIZE + t.col));
  const free: number[] = [];
  for (let i = 0; i < SIZE * SIZE; i++) if (!taken.has(i)) free.push(i);
  if (!free.length) return { tiles, seed, nextId };
  const [r1, s1] = nextRandom(seed);
  const [r2, s2] = nextRandom(s1);
  const cell = free[Math.floor(r1 * free.length)];
  const tile: Tile = { id: nextId, value: r2 < 0.9 ? 2 : 4, row: Math.floor(cell / SIZE), col: cell % SIZE, merged: false, isNew: true };
  return { tiles: [...tiles, tile], seed: s2, nextId: nextId + 1 };
}

export function newGame(seed: number): State {
  let s = { tiles: [] as Tile[], seed, nextId: 1 };
  s = spawn(s.tiles, s.seed, s.nextId);
  s = spawn(s.tiles, s.seed, s.nextId);
  return { tiles: s.tiles, ghosts: [], score: 0, moves: 0, nextId: s.nextId, seed: s.seed, won: false, keepGoing: false, over: false, prev: null };
}

/** Apply a move. If nothing moves the same state object is returned (no spawn, no undo step). */
export function move(state: State, dir: Dir): State {
  if (state.over) return state;
  if (state.won && !state.keepGoing) return state; // waiting for "keep going" / "new game"
  const res = slide(state.tiles, dir);
  if (!res.moved) return state;
  const spawned = spawn(res.tiles, state.seed, state.nextId);
  const won = state.won || spawned.tiles.some((t) => t.value >= GOAL);
  return {
    ...state,
    tiles: spawned.tiles,
    ghosts: res.ghosts,
    score: state.score + res.gained,
    moves: state.moves + 1,
    nextId: spawned.nextId,
    seed: spawned.seed,
    won,
    over: !canMove(spawned.tiles),
    prev: { tiles: state.tiles.map((t) => ({ ...t, merged: false, isNew: false })), score: state.score, moves: state.moves },
  };
}

/** Take back the last move (one step). The random seed is not rewound, so a redone move can spawn elsewhere. */
export function undo(state: State): State {
  if (!state.prev) return state;
  return { ...state, tiles: state.prev.tiles, ghosts: [], score: state.prev.score, moves: state.prev.moves, over: false, prev: null };
}

export const keepPlaying = (s: State): State => ({ ...s, keepGoing: true });
export const clearGhosts = (s: State): State => (s.ghosts.length ? { ...s, ghosts: [] } : s);
export const bestTile = (s: State) => s.tiles.reduce((m, t) => Math.max(m, t.value), 0);
