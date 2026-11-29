/**
 * Page Wars: the last-bench notebook game. Two players, Odd (digits 1 3 5 7 9) and Even
 * (0 2 4 6 8), each with one character per digit. Flip the book open and read your own side:
 * Even reads the left page (always even), Odd the right page (always odd). Its last digit picks
 * one of your characters, which gets its next part (head, face, body, hands, legs, gun). Once it
 * has a gun it must load it: each hit on its digit loads one bullet, and with all 3 loaded every
 * later hit fires one at an enemy character until the gun is empty and must be loaded again. A taken-down
 * character's digit (or, in a quick game, an unused one) wastes the turn. Take down all of
 * theirs to win.
 *
 * Pure functions, no React, relative imports only, so it can be tested on its own.
 */
import { nextRandom } from "../../lib/prng";

export type Side = "odd" | "even";
/** 0 = nothing drawn, 1 head, 2 face, 3 body, 4 hands, 5 legs, 6 gun (armed). */
export type Stage = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const STAGES = ["", "Head", "Face", "Body", "Hands", "Legs", "Gun"] as const;
export const ARMED: Stage = 6;
/** Bullets a gun holds. It must be full before it can fire, and empty before it reloads. */
export const MAGAZINE = 3;

export const PAGES = 240;
/** Page 1 is the title page; any page from here up can be the one that counts. */
export const FIRST_PAGE = 2;
/** Even reads left pages (2 4 ... 240), Odd reads right pages (3 5 ... 239). */
export const readsLeft = (side: "odd" | "even") => side === "even";

export interface HouseRules {
  /** 3 characters each (Odd 1 3 5, Even 0 2 4); other digits waste the turn. */
  quick: boolean;
  /** Taking down an enemy character earns another flip. */
  bonusTurn: boolean;
}
export const DEFAULT_RULES: HouseRules = { quick: false, bonusTurn: false };

export interface Character {
  digit: number; owner: Side; stage: Stage; alive: boolean; kills: number;
  /** Bullets in the gun (0 to MAGAZINE). Missing in games saved before bullets existed. */
  ammo?: number;
  /** True from the moment the gun is full until its last bullet is fired. */
  ready?: boolean;
}

export type FlipResult =
  /** The digit is the opponent's (or nobody's in a quick game): nothing happens. */
  | { kind: "wasted"; side: Side; page: number; digit: number; reason: "theirs" | "unused" }
  /** The digit is yours but that character was taken down. */
  | { kind: "dead-character"; side: Side; page: number; digit: number }
  | { kind: "build"; side: Side; page: number; digit: number; newStage: Stage }
  | { kind: "armed"; side: Side; page: number; digit: number }
  /** An armed character loaded a bullet; `ammo` is how many are in now (MAGAZINE = ready). */
  | { kind: "load"; side: Side; page: number; digit: number; ammo: number }
  /** An armed character fired; `left` bullets remain, `target` is set once the shooter has chosen. */
  | { kind: "shoot"; side: Side; page: number; digit: number; left: number; target?: number };

export interface GameState {
  /** RNG state; advances with every flip. */
  seed: number;
  options: HouseRules;
  turn: Side;
  characters: Character[];
  /** Every flip so far, oldest first. */
  log: FlipResult[];
  phase: "idle" | "choosing-target" | "game-over";
  /** The page the book is open at (the last counted page), or null before the first flip. */
  page: number | null;
  winner: Side | null;
  flips: number;
}

export const sideOf = (digit: number): Side => (digit % 2 === 0 ? "even" : "odd");
export const other = (s: Side): Side => (s === "odd" ? "even" : "odd");
export const digitsOf = (side: Side, quick: boolean) =>
  (side === "odd" ? [1, 3, 5, 7, 9] : [0, 2, 4, 6, 8]).slice(0, quick ? 3 : 5);
export const lastDigit = (page: number) => page % 10;

export function newGame(seed: number, options: HouseRules = DEFAULT_RULES, first: Side = "odd"): GameState {
  const characters: Character[] = [...digitsOf("odd", options.quick), ...digitsOf("even", options.quick)].map((digit) => ({
    digit, owner: sideOf(digit), stage: 0, alive: true, kills: 0, ammo: 0, ready: false,
  }));
  return { seed, options: { ...options }, turn: first, characters, log: [], phase: "idle", page: null, winner: null, flips: 0 };
}

export const characterOf = (s: GameState, digit: number) => s.characters.find((c) => c.digit === digit) ?? null;
export const livingEnemies = (s: GameState, side: Side) => s.characters.filter((c) => c.owner !== side && c.alive);

/**
 * Picks the page that counts for `side`. Even reads the left page of the spread the book falls
 * open at (always even), Odd the right page (always odd). The digit is drawn first, exactly 1 in
 * 5 for each of the side's digits, then a random page of that side ending in it, so the book
 * still opens anywhere and every character has the same chance.
 */
export function pickPage(seed: number, side: Side): [page: number, seed: number] {
  const [r1, s1] = nextRandom(seed);
  const digit = digitsOf(side, false)[Math.floor(r1 * 5)];
  const pages: number[] = [];
  for (let p = side === "even" ? FIRST_PAGE : FIRST_PAGE + 1; p <= PAGES; p += 2) if (p % 10 === digit) pages.push(p);
  const [r2, s2] = nextRandom(s1);
  return [pages[Math.floor(r2 * pages.length)], s2];
}

/** Flip the book for the player whose turn it is and apply what the page says. */
export function flip(s: GameState): GameState {
  if (s.phase !== "idle") throw new Error(s.phase === "game-over" ? "The game is over" : "Choose a target first");
  const [page, seed] = pickPage(s.seed, s.turn);
  return applyPage({ ...s, seed }, page);
}

/** Apply a given page for the current player (used by `flip`, and by tests). */
export function applyPage(s: GameState, page: number): GameState {
  if (s.phase !== "idle") throw new Error("Not ready to flip");
  if (!Number.isInteger(page) || page < FIRST_PAGE || page > PAGES) throw new Error("No such page");
  const side = s.turn;
  const digit = lastDigit(page);
  const ch = characterOf(s, digit);
  const base = { ...s, page, flips: s.flips + 1 };
  const pass = (result: FlipResult): GameState => ({ ...base, log: [...s.log, result], turn: other(side) });

  if (!ch) return pass({ kind: "wasted", side, page, digit, reason: "unused" });
  if (ch.owner !== side) return pass({ kind: "wasted", side, page, digit, reason: "theirs" });
  if (!ch.alive) return pass({ kind: "dead-character", side, page, digit });

  if (ch.stage < ARMED) {
    const newStage = (ch.stage + 1) as Stage;
    const characters = s.characters.map((c) => (c.digit === digit ? { ...c, stage: newStage } : c));
    const result: FlipResult = newStage === ARMED ? { kind: "armed", side, page, digit } : { kind: "build", side, page, digit, newStage };
    return { ...pass(result), characters };
  }
  const ammo = ch.ammo ?? 0;
  if (!ch.ready) {
    // Loading: one bullet per hit until the gun is full.
    const loaded = ammo + 1;
    const characters = s.characters.map((c) => (c.digit === digit ? { ...c, ammo: loaded, ready: loaded >= MAGAZINE } : c));
    return { ...pass({ kind: "load", side, page, digit, ammo: loaded }), characters };
  }
  // Full gun: fire one bullet. The shooter now picks a target (there is always one: otherwise the game is over).
  const left = ammo - 1;
  const characters = s.characters.map((c) => (c.digit === digit ? { ...c, ammo: left, ready: left > 0 } : c));
  return { ...base, characters, log: [...s.log, { kind: "shoot", side, page, digit, left }], phase: "choosing-target" };
}

/** The shooter takes down one living enemy character. */
export function chooseTarget(s: GameState, target: number): GameState {
  const shot = s.log[s.log.length - 1];
  if (s.phase !== "choosing-target" || shot?.kind !== "shoot") throw new Error("Nobody is shooting");
  const victim = characterOf(s, target);
  if (!victim || victim.owner === s.turn) throw new Error("Pick one of the other side's characters");
  if (!victim.alive) throw new Error("That character is already down");
  const characters = s.characters.map((c) =>
    c.digit === target ? { ...c, alive: false } : c.digit === shot.digit ? { ...c, kills: c.kills + 1 } : c,
  );
  const log = [...s.log.slice(0, -1), { ...shot, target }];
  const next: GameState = { ...s, characters, log, phase: "idle" };
  if (isGameOver(next)) return { ...next, phase: "game-over", winner: s.turn };
  return { ...next, turn: s.options.bonusTurn ? s.turn : other(s.turn) };
}

/** True once one side has no living characters. */
export const isGameOver = (s: GameState) => (["odd", "even"] as Side[]).some((side) => s.characters.every((c) => c.owner !== side || !c.alive));
