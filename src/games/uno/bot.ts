/**
 * UNO bots. They get only what a player at the table can see: the public table and their own hand.
 * Medium also plays for people who run out of time or drop off.
 */
import type { Level } from "../../lib/levels";
import { SUITS, drawsOf, faceOf, isWild, suitOf, type Card, type Suit } from "./cards";
import { callUno, draw, keep, play, playable, publicView, seatAfter, type GameState, type Rng, type TableState } from "./engine";

export type BotMove = { t: "play"; card: Card; suit: Suit | null } | { t: "draw" } | { t: "keep" };

const EASY_FORGETS = 0.4;
const pick = <T,>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)];
const held = (hand: Card[], suit: Suit) => hand.filter((c) => suitOf(c) === suit).length;

/** The colour held most, ties at random. */
function bestSuit(hand: Card[], rng: Rng): Suit {
  const most = Math.max(...SUITS.map((s) => held(hand, s)));
  return pick(SUITS.filter((s) => held(hand, s) === most), rng);
}

/** Medium: action cards and high numbers first, Wilds last. */
function mediumScore(card: Card): number {
  const f = faceOf(card);
  return typeof f === "number" ? f : { skip: 14, reverse: 13, "+2": 15, wild: -20, "+4": -25 }[f];
}

/**
 * Hard: keeps +2 and +4 for answering stacks and stays on colours it holds many of, unless the next
 * player is close to finishing, who gets hit. The weights come from simulated games.
 */
function hardScore(t: TableState, seat: number, hand: Card[], card: Card, suit: Suit): number {
  const f = faceOf(card);
  const base = typeof f === "number" ? f * 0.2 : { skip: 4, reverse: 3, "+2": -20, wild: -30, "+4": -60 }[f];
  const score = base + held(hand.filter((c) => c !== card), suit) * 2;
  const near = (dir: 1 | -1) => t.counts[seatAfter({ ...t, dir }, seat)] <= 2;
  if (!near(t.dir)) return score;
  if (drawsOf(card)) return score + 100;
  if (f === "skip") return score + 45;
  return f === "reverse" && !near(t.dir === 1 ? -1 : 1) ? score + 40 : score;
}

export function botMove(t: TableState, seat: number, hand: Card[], drawn: Card | null, level: Level, rng: Rng): BotMove {
  const options = playable(t, hand, drawn);
  if (!options.length) return drawn !== null ? { t: "keep" } : { t: "draw" };
  if (level === "Easy") {
    const card = pick(options, rng);
    return { t: "play", card, suit: isWild(card) ? pick(SUITS, rng) : null };
  }
  const scored = options.map((card) => {
    const suit = suitOf(card) ?? bestSuit(hand.filter((c) => c !== card), rng);
    // Answering a stack: the +2 goes first, so the +4 is still there for later.
    const score = t.stack > 0 ? -drawsOf(card) : level === "Hard" ? hardScore(t, seat, hand, card, suit) : mediumScore(card);
    return { card, suit, score: score + rng() * 0.5 };
  });
  const best = scored.reduce((a, b) => (b.score > a.score ? b : a));
  return { t: "play", card: best.card, suit: isWild(best.card) ? best.suit : null };
}

/** Plays one step of a turn for `seat`, calling UNO on the way (Easy sometimes forgets). */
export function botStep(g: GameState, seat: number, level: Level, rng: Rng): GameState | null {
  if (g.over || g.turn !== seat) return null;
  const m = botMove(publicView(g), seat, g.hands[seat], g.drawn, level, rng);
  if (m.t === "draw") return draw(g, seat, rng);
  if (m.t === "keep") return keep(g, seat);
  const calls = g.hands[seat].length === 2 && (level !== "Easy" || rng() >= EASY_FORGETS);
  return play((calls ? callUno(g, seat) : null) ?? g, seat, m.card, m.suit);
}

/** Plays the rest of a turn at once. */
export function botTurn(g: GameState, level: Level, rng: Rng): GameState {
  const { turn, turns } = g;
  let s = g;
  while (!s.over && s.turn === turn && s.turns === turns) s = botStep(s, turn, level, rng)!;
  return s;
}
