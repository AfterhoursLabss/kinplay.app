/**
 * UNO with stacking (docs/games/uno.md), kept free of UI so it can be tested on its own. Pure
 * functions: every change returns a new state, or null when it isn't allowed. Shuffles use the
 * random source passed in.
 */
import { decksFor, drawsOf, faceOf, isNumber, isWild, newDeck, suitOf, type Card, type Suit } from "./cards";

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const HAND = 7;
export const CATCH_CARDS = 2;

export type Rng = () => number;

/** The latest thing that happened, for messages, sounds and motion. */
export type GameEvent =
  | { kind: "play"; seat: number; card: Card; suit: Suit; skipped: number | null; place: number | null }
  | { kind: "draw"; seat: number; count: number; penalty: boolean }
  | { kind: "keep"; seat: number }
  | { kind: "uno"; seat: number }
  | { kind: "caught"; seat: number; by: number; count: number }
  | { kind: "left"; seat: number };

/** What everyone at the table can see. */
export interface TableState {
  /** Cards each player holds. */
  counts: number[];
  top: Card;
  /** The colour to match (after a Wild, the one that was chosen). */
  suit: Suit;
  turn: number;
  dir: 1 | -1;
  /** Cards waiting for whoever doesn't stack. 0 = no stack. */
  stack: number;
  /** Cards left in the draw pile. */
  pile: number;
  /** The player whose turn it is has drawn a card they may play. */
  drew: boolean;
  /** Seats in finishing order. */
  finished: number[];
  /** Seats removed from the game, first removed first. */
  removed: number[];
  /** Seats not in this game (they didn't join after "Play again"). */
  sat: boolean[];
  /** Who has called UNO. */
  called: boolean[];
  /** Went down to one card without calling UNO; can be caught until the next player acts. */
  catchable: number | null;
  over: boolean;
  last: GameEvent | null;
  /** Goes up with every change. */
  n: number;
  /** Goes up with every turn. */
  turns: number;
}

export interface GameState extends Omit<TableState, "counts" | "top" | "pile" | "drew"> {
  hands: Card[][];
  /** Draw pile, top card last. */
  deck: Card[];
  /** Discard pile, top card last. */
  discard: Card[];
  /** The card just drawn, if it can be played. */
  drawn: Card | null;
}

export function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const publicView = (g: GameState): TableState => ({
  counts: g.hands.map((h) => h.length), top: g.discard.at(-1)!, suit: g.suit, turn: g.turn, dir: g.dir, stack: g.stack, pile: g.deck.length,
  drew: g.drawn !== null, finished: g.finished, removed: g.removed, sat: g.sat, called: g.called, catchable: g.catchable, over: g.over, last: g.last,
  n: g.n, turns: g.turns,
});

export function newGame(sat: boolean[], rng: Rng, cards?: Card[]): GameState {
  const playing = sat.flatMap((s, i) => (s ? [] : [i]));
  const deck = cards ? [...cards] : shuffle(newDeck(decksFor(playing.length)), rng);
  const hands: Card[][] = sat.map(() => []);
  for (let k = 0; k < HAND; k++) for (const i of playing) hands[i].push(deck.pop()!);
  const discard: Card[] = [];
  do discard.push(deck.pop()!); while (!isNumber(discard.at(-1)!));
  return {
    hands, deck, discard, suit: suitOf(discard.at(-1)!)!, turn: playing[Math.floor(rng() * playing.length)], dir: 1, stack: 0, drawn: null,
    finished: [], removed: [], sat, called: sat.map(() => false), catchable: null, over: false, last: null, n: 0, turns: 0,
  };
}

type Seats = Pick<TableState, "sat" | "finished" | "removed">;
export const inPlay = (g: Seats, seat: number) => !g.sat[seat] && !g.finished.includes(seat) && !g.removed.includes(seat);
export const playersLeft = (g: Seats) => g.sat.flatMap((_, i) => (inPlay(g, i) ? [i] : []));

/** The `steps`-th player still in the game after `from`. */
export function seatAfter(g: Seats & { dir: 1 | -1 }, from: number, steps = 1): number {
  const n = g.sat.length;
  let i = from;
  for (let k = 0; k < steps; k++) do i = (i + g.dir + n) % n; while (!inPlay(g, i) && i !== from);
  return i;
}

/** Whether a card may go on the pile now. */
export function canPlay(t: Pick<TableState, "top" | "suit" | "stack">, card: Card): boolean {
  if (t.stack > 0) return faceOf(card) === "+4" || (faceOf(card) === "+2" && faceOf(t.top) === "+2");
  return isWild(card) || suitOf(card) === t.suit || faceOf(card) === faceOf(t.top);
}
/** The cards in a hand that can be played. After drawing, only the drawn card counts. */
export const playable = (t: Pick<TableState, "top" | "suit" | "stack">, hand: Card[], drawn: Card | null) =>
  (drawn !== null ? [drawn] : hand).filter((c) => canPlay(t, c));

/** Final order, best first: finishers, whoever is still in, then removed players with the first removed last. */
export const ranking = (g: Seats): number[] => [...g.finished, ...playersLeft(g), ...[...g.removed].reverse()];

const set = <T,>(list: T[], i: number, v: T) => list.map((x, k) => (k === i ? v : x));

/** Moves cards from the draw pile to a hand, making a new pile from the discards when it runs out. */
function take(g: GameState, seat: number, count: number, rng: Rng): { g: GameState; got: Card[] } {
  let deck = [...g.deck], discard = g.discard;
  const got: Card[] = [];
  while (got.length < count) {
    if (!deck.length) {
      if (discard.length < 2) break; // nothing left: the rest of the penalty is cancelled
      deck = shuffle(discard.slice(0, -1), rng);
      discard = discard.slice(-1);
    }
    got.push(deck.pop()!);
  }
  return { g: { ...g, deck, discard, hands: set(g.hands, seat, [...g.hands[seat], ...got]), called: got.length ? set(g.called, seat, false) : g.called }, got };
}

const pass = (g: GameState, from: number, steps = 1): GameState => ({ ...g, turn: seatAfter(g, from, steps), drawn: null, turns: g.turns + 1 });
const step = (g: GameState, last: GameEvent): GameState => ({ ...g, last, n: g.n + 1 });

/** Plays a card. Wild and +4 need the colour that comes next. */
export function play(g: GameState, seat: number, card: Card, chosen?: Suit | null): GameState | null {
  if (g.over || g.turn !== seat || !g.hands[seat].includes(card) || (g.drawn !== null && g.drawn !== card)) return null;
  if (!canPlay({ top: g.discard.at(-1)!, suit: g.suit, stack: g.stack }, card)) return null;
  const suit = suitOf(card) ?? chosen;
  if (!suit) return null;

  const before = playersLeft(g).length;
  const hand = g.hands[seat].filter((c) => c !== card);
  const done = hand.length === 0;
  const finished = done ? [...g.finished, seat] : g.finished;
  const face = faceOf(card);
  const skips = face === "skip" || (face === "reverse" && before === 2);
  let next: GameState = {
    ...g, suit, finished, hands: set(g.hands, seat, hand), discard: [...g.discard, card], stack: g.stack + drawsOf(card),
    dir: face === "reverse" && !skips ? (g.dir === 1 ? -1 : 1) : g.dir,
    catchable: hand.length === 1 && !g.called[seat] ? seat : null,
    called: hand.length === 1 ? g.called : set(g.called, seat, false),
  };
  const over = playersLeft(next).length <= 1;
  const skipped = skips && !over ? seatAfter(next, seat) : null;
  next = over ? { ...next, over: true, stack: 0, drawn: null } : pass(next, seat, skips ? 2 : 1);
  return step(next, { kind: "play", seat, card, suit, skipped, place: done ? finished.length : null });
}

/** Draws the whole stack and misses the turn, or draws one card, which may then be played or kept. */
export function draw(g: GameState, seat: number, rng: Rng): GameState | null {
  if (g.over || g.turn !== seat || g.drawn !== null) return null;
  const penalty = g.stack > 0;
  const { g: t, got } = take({ ...g, catchable: null }, seat, penalty ? g.stack : 1, rng);
  const event: GameEvent = { kind: "draw", seat, count: got.length, penalty };
  if (penalty) return step(pass({ ...t, stack: 0 }, seat), event);
  if (got.length && canPlay({ top: t.discard.at(-1)!, suit: t.suit, stack: 0 }, got[0])) return step({ ...t, drawn: got[0] }, event);
  return step(pass(t, seat), event);
}

/** Keeps the card just drawn and ends the turn. */
export function keep(g: GameState, seat: number): GameState | null {
  if (g.over || g.turn !== seat || g.drawn === null) return null;
  return step(pass(g, seat), { kind: "keep", seat });
}

/** Whether UNO can be called: just before playing the second-last card, or just after. */
export const canCall = (t: Pick<TableState, "turn" | "called" | "catchable" | "over" | "counts">, seat: number) =>
  !t.over && !t.called[seat] && (t.catchable === seat || (t.turn === seat && t.counts[seat] === 2));

export function callUno(g: GameState, seat: number): GameState | null {
  if (!canCall(publicView(g), seat)) return null;
  return step({ ...g, called: set(g.called, seat, true), catchable: g.catchable === seat ? null : g.catchable }, { kind: "uno", seat });
}

/** Catches `seat` for not calling UNO: they draw 2 cards. */
export function catchPlayer(g: GameState, by: number, seat: number, rng: Rng): GameState | null {
  if (g.over || g.catchable !== seat || by === seat || g.sat[by] || g.removed.includes(by)) return null;
  const { g: t, got } = take({ ...g, catchable: null }, seat, CATCH_CARDS, rng);
  return step(t, { kind: "caught", seat, by, count: got.length });
}

/** Takes someone out of the game; their cards go back into the draw pile. */
export function removePlayer(g: GameState, seat: number, rng: Rng): GameState {
  if (g.over || !inPlay(g, seat)) return g;
  let next: GameState = {
    ...g, removed: [...g.removed, seat], hands: set(g.hands, seat, []), deck: shuffle([...g.deck, ...g.hands[seat]], rng),
    called: set(g.called, seat, false), catchable: g.catchable === seat ? null : g.catchable,
  };
  if (playersLeft(next).length <= 1) next = { ...next, over: true, stack: 0, drawn: null };
  else if (next.turn === seat) next = pass(next, seat);
  return step(next, { kind: "left", seat });
}
