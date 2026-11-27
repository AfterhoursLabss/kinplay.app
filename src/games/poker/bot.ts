/**
 * Computer poker players. A bot decides from a PlayerView only (its own two cards, the board and
 * public betting), so it never knows anyone else's cards or what's coming. It estimates its chances
 * by dealing out random hands for the opponents many times, misjudges a little, reads big bets as
 * strength, and then a personality and a dice roll decide between folding, calling, raising or bluffing.
 */
import { evaluate, fullDeck, type Card } from "./cards";
import type { Action, PlayerView } from "./engine";

export type Rng = () => number;

export interface Style {
  name: string;
  /** 0 = plays almost any hand, 1 = only good ones. */
  tight: number;
  /** 0 = checks and calls, 1 = bets and raises. */
  aggro: number;
  /** How often it bets with nothing. */
  bluff: number;
  /** How often it slow-plays a monster hand. */
  tricky: number;
  /** 0 = often misreads its chances, 1 = reads them well. */
  skill: number;
}

/** Table regulars. Each game picks some at random and nudges their numbers, so no two games feel the same. */
export const STYLES: readonly Style[] = [
  { name: "Rocky", tight: 0.7, aggro: 0.75, bluff: 0.1, tricky: 0.2, skill: 0.8 },
  { name: "Maya", tight: 0.3, aggro: 0.3, bluff: 0.05, tricky: 0.1, skill: 0.5 },
  { name: "Jules", tight: 0.35, aggro: 0.85, bluff: 0.28, tricky: 0.15, skill: 0.6 },
  { name: "Priya", tight: 0.55, aggro: 0.55, bluff: 0.14, tricky: 0.35, skill: 0.85 },
  { name: "Sam", tight: 0.85, aggro: 0.4, bluff: 0.04, tricky: 0.05, skill: 0.65 },
  { name: "Leo", tight: 0.45, aggro: 0.65, bluff: 0.18, tricky: 0.25, skill: 0.55 },
  { name: "Nina", tight: 0.6, aggro: 0.35, bluff: 0.08, tricky: 0.4, skill: 0.75 },
  { name: "Omar", tight: 0.25, aggro: 0.6, bluff: 0.2, tricky: 0.1, skill: 0.45 },
];

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

/** A style with its numbers nudged a little at random. */
export function jitterStyle(s: Style, rng: Rng): Style {
  const j = (x: number, by = 0.12) => clamp(x + (rng() - 0.5) * 2 * by, 0.02, 0.98);
  return { ...s, tight: j(s.tight), aggro: j(s.aggro), bluff: j(s.bluff, 0.06), tricky: j(s.tricky, 0.08), skill: j(s.skill, 0.1) };
}

/**
 * Share of the pot this hand wins on average against `opponents` random hands, found by dealing
 * the unknown cards out `iters` times. Uses only the player's own cards and the board.
 */
export function equity(hole: readonly Card[], board: readonly Card[], opponents: number, iters: number, rng: Rng): number {
  const known = new Set([...hole, ...board]);
  const unknown = fullDeck().filter((c) => !known.has(c));
  const need = opponents * 2 + (5 - board.length);
  let total = 0;
  for (let it = 0; it < iters; it++) {
    // Partial Fisher-Yates: only the cards we need.
    for (let k = 0; k < need; k++) {
      const j = k + Math.floor(rng() * (unknown.length - k));
      [unknown[k], unknown[j]] = [unknown[j], unknown[k]];
    }
    const runout = [...board, ...unknown.slice(opponents * 2, need)];
    const mine = evaluate([...hole, ...runout]).score;
    let best = 0, ties = 0, beaten = false;
    for (let o = 0; o < opponents; o++) {
      const s = evaluate([unknown[o * 2], unknown[o * 2 + 1], ...runout]).score;
      if (s > mine) { beaten = true; break; }
      if (s === mine) ties++;
      best = Math.max(best, s);
    }
    if (!beaten) total += 1 / (ties + 1);
  }
  return total / iters;
}

export interface Decision { action: Action; /** How long to "think" before acting, in ms. */ thinkMs: number; /** True when betting with a weak hand on purpose. */ bluff: boolean }

/**
 * Picks an action. `mood` (0..1) rises after a painful loss and makes the bot looser and wilder
 * for a few hands (tilt). All randomness comes from `rng`.
 */
export function decide(v: PlayerView, style: Style, mood: number, rng: Rng): Decision {
  const { toCall, pot, bb, street, opponents } = v;
  const tight = clamp(style.tight - mood * 0.25);
  const aggro = clamp(style.aggro + mood * 0.2);
  const bluffRate = clamp(style.bluff + mood * 0.12);

  // 1. How good is my hand? An estimate, never a certainty.
  const raw = equity(v.hole, v.board, Math.max(1, opponents), street === "preflop" ? 160 : 220, rng);
  let eq = raw;
  // Misjudge a little: less skilled players misread more.
  eq += (rng() - 0.5) * 0.16 * (1 - style.skill);
  // Big bets and re-raises usually mean strength; respect them (tight players more).
  if (toCall > 0) {
    const pressure = Math.min(1.5, toCall / Math.max(bb, pot - toCall));
    eq *= 1 - clamp((0.07 * v.raises + 0.14 * pressure) * (0.5 + tight * 0.6), 0, 0.45);
  }
  eq = clamp(eq);
  const fair = 1 / (opponents + 1);
  const rel = eq / fair; // 1 = an average hand at this table

  const potOdds = toCall / (pot + toCall);
  const late = v.behind === 0;
  const thinkBase = 650 + rng() * 1100;
  const out = (action: Action, extra = 0, bluff = false): Decision => ({ action, thinkMs: Math.round(thinkBase + extra + (rng() < 0.08 ? 1400 : 0)), bluff });
  const raiseTo = (kind: "value" | "bluff" | "cbet") => ({ type: "raise" as const, to: sizeBet(v, kind, rel, aggro, rng) });

  // 2. Decide.
  if (toCall === 0) {
    const valueLine = 1.25 + tight * 0.25 - aggro * 0.25;
    if (rel >= valueLine && v.canRaise) {
      // Sometimes check a monster to set a trap.
      if (eq > 0.75 && street !== "river" && rng() < style.tricky * 0.7) return out({ type: "check" }, 300);
      if (rng() < 0.5 + aggro * 0.45) return out(raiseTo("value"), 400);
      return out({ type: "check" });
    }
    if (v.canRaise && street === "flop" && v.wasPreflopRaiser && opponents <= 2 && rng() < 0.3 + aggro * 0.45) {
      return out(raiseTo("cbet"), 300, rel < 1);
    }
    const bluffChance = bluffRate * (opponents === 1 ? 1.5 : 0.6) * (late ? 1.4 : 0.8) * (street === "preflop" ? 0.5 : 1);
    if (v.canRaise && rng() < bluffChance) return out(raiseTo("bluff"), 500, true);
    return out({ type: "check" }, -200);
  }

  // Facing a bet. Preflop, junk hands mostly go in the bin.
  if (street === "preflop") {
    const playable = 0.8 + tight * 0.4;
    const cheap = toCall <= bb && v.raises === 0;
    if (rel < playable) {
      if (cheap && rng() < (1 - tight) * 0.6) return out({ type: "call" });
      if (v.canRaise && late && v.raises === 0 && rng() < bluffRate * 0.6) return out(raiseTo("bluff"), 400, true);
      return out({ type: "fold" }, -300);
    }
  }

  const margin = (tight - 0.4) * 0.12 - mood * 0.05;
  const shoveForIt = toCall >= v.myStack;
  if (eq > potOdds + margin) {
    const raiseLine = 1.6 + tight * 0.25 - aggro * 0.35 + v.raises * 0.25;
    if (v.canRaise && rel >= raiseLine && rng() < 0.3 + aggro * 0.55) return out(raiseTo("value"), 700);
    return out({ type: "call" }, shoveForIt ? 900 : 200);
  }
  if (v.canRaise && v.raises < 2 && opponents <= 2 && street !== "preflop" && rng() < bluffRate * 0.35) {
    return out(raiseTo("bluff"), 900, true);
  }
  // Now and then a curious or stubborn call ("I just want to see it").
  if (!shoveForIt && rng() < 0.05 * (1 - style.skill) + mood * 0.05 && toCall < pot * 0.6) return out({ type: "call" }, 1200);
  return out({ type: "fold" }, toCall > pot * 0.5 ? 900 : 0);
}

/** Picks a "raise to" amount like a person would: rough fractions of the pot, rounded, with some variety. */
export function sizeBet(v: PlayerView, kind: "value" | "bluff" | "cbet", rel: number, aggro: number, rng: Rng): number {
  const { pot, toCall, bb, currentBet, minRaiseTo, maxRaiseTo } = v;
  let to: number;
  if (v.street === "preflop") {
    const mult = currentBet <= bb ? 2.5 + rng() * 1.2 + aggro * 0.5 : 2.6 + rng() * 0.8;
    to = currentBet <= bb ? bb * mult + Math.max(0, pot - bb * 1.5) * 0.5 : currentBet * mult;
  } else {
    const frac = kind === "cbet" ? 0.33 + rng() * 0.25
      : kind === "bluff" ? [0.5, 0.66, 0.75][Math.floor(rng() * 3)]
      : clamp(0.45 + (rel - 1.2) * 0.25 + rng() * 0.3 + aggro * 0.1, 0.4, 1.2);
    to = currentBet + (pot + toCall) * frac;
  }
  const step = bb >= 50 ? 25 : 5;
  to = Math.round(to / step) * step;
  to = Math.max(minRaiseTo, Math.min(maxRaiseTo, to));
  // If it's most of the stack anyway, or the stack is short and the hand is strong, go all in.
  if (to >= maxRaiseTo * 0.7) to = maxRaiseTo;
  if (kind === "value" && rel > 1.8 && v.myStack + v.myBet <= pot * 1.2) to = maxRaiseTo;
  return to;
}
