/**
 * No-limit Texas Hold'em table. Pure functions: every call returns a new table.
 * Seat 0 is the human; the others are computer players. The deck is shuffled from a seed in state.
 */
import { evaluate, fullDeck, type Card } from "./cards";
import { nextRandom } from "../../lib/prng";

export type Street = "preflop" | "flop" | "turn" | "river";
export type Action = { type: "fold" } | { type: "check" } | { type: "call" } | { type: "raise"; to: number };

export interface Seat {
  name: string;
  stack: number;
  hole: Card[];
  /** Chips put in on the current street. */
  bet: number;
  /** Chips put in over the whole hand. */
  total: number;
  folded: boolean;
  allIn: boolean;
  /** Has acted since the last full raise on this street. */
  acted: boolean;
  /** Busted: no chips left, sits out. */
  out: boolean;
  /** Short label of the last thing this seat did this hand ("Check", "Raise to 80"). */
  last: string | null;
}

export interface Pot { amount: number; winners: number[]; eligible: number[]; hand: string | null }

export interface HandResult {
  pots: Pot[];
  /** True when two or more players reached the river and showed their cards. */
  showdown: boolean;
  /** Seats whose hole cards are turned face up. */
  shown: number[];
  /** Chips each seat won this hand (gross). */
  won: number[];
  /** The five cards that won the main pot, for highlighting. */
  winningCards: Card[];
}

export interface Table {
  seats: Seat[];
  dealer: number;
  sb: number;
  bb: number;
  handNo: number;
  seed: number;
  phase: "betting" | "over";
  street: Street;
  board: Card[];
  deck: Card[];
  toAct: number | null;
  currentBet: number;
  /** Size of the last full raise on this street (the minimum raise increment). */
  minRaise: number;
  /** Raises made on this street. */
  raises: number;
  /** Who made the last bet or raise before the flop (for continuation bets). */
  preflopRaiser: number | null;
  result: HandResult | null;
}

/** Blinds go up every HANDS_PER_LEVEL hands so a game always finishes. */
export const BLINDS: readonly [number, number][] = [[10, 20], [15, 30], [25, 50], [50, 100], [75, 150], [100, 200], [150, 300], [250, 500], [400, 800]];
export const HANDS_PER_LEVEL = 8;
export const blindsFor = (handNo: number) => BLINDS[Math.min(BLINDS.length - 1, Math.floor((handNo - 1) / HANDS_PER_LEVEL))];

const pot = (t: Table) => t.seats.reduce((a, s) => a + s.total, 0);
export const potSize = pot;
export const inHand = (s: Seat) => !s.out && !s.folded;
const canAct = (s: Seat) => inHand(s) && !s.allIn;

function nextSeat(t: Table, from: number, ok: (s: Seat) => boolean): number | null {
  const n = t.seats.length;
  for (let i = 1; i <= n; i++) {
    const j = (from + i) % n;
    if (ok(t.seats[j])) return j;
  }
  return null;
}

function shuffle(deck: Card[], seed: number): [Card[], number] {
  const a = [...deck];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    const [r, ns] = nextRandom(s);
    s = ns;
    const j = Math.floor(r * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return [a, s];
}

export function newTable(names: string[], stack: number, seed: number): Table {
  if (names.length < 2) throw new Error("Need at least two players");
  if (!(stack > 0)) throw new Error("Stacks must be positive");
  const seats: Seat[] = names.map((name) => ({ name, stack, hole: [], bet: 0, total: 0, folded: false, allIn: false, acted: false, out: false, last: null }));
  const [r, s] = nextRandom(seed);
  // The button starts one seat before a random dealer, because startHand moves it on.
  const dealer = (Math.floor(r * names.length) + names.length - 1) % names.length;
  const t: Table = {
    seats, dealer, sb: 0, bb: 0, handNo: 0, seed: s, phase: "over", street: "preflop", board: [], deck: [],
    toAct: null, currentBet: 0, minRaise: 0, raises: 0, preflopRaiser: null, result: null,
  };
  return startHand(t);
}

/** Players still holding chips. */
export const alive = (t: Table) => t.seats.filter((s) => !s.out).length;

/** Moves the button, posts blinds and deals a new hand. */
export function startHand(prev: Table): Table {
  if (prev.phase !== "over") throw new Error("The hand is still being played");
  if (alive(prev) < 2) throw new Error("The game is over");
  const handNo = prev.handNo + 1;
  const [sb, bb] = blindsFor(handNo);
  const seats = prev.seats.map((s) => ({ ...s, hole: [], bet: 0, total: 0, folded: false, allIn: false, acted: false, last: null }));
  const [deck, seed] = shuffle(fullDeck(), prev.seed);
  const t: Table = {
    ...prev, seats, handNo, sb, bb, seed, phase: "betting", street: "preflop", board: [], deck,
    toAct: null, currentBet: 0, minRaise: bb, raises: 0, preflopRaiser: null, result: null,
  };
  t.dealer = nextSeat(t, prev.dealer, (s) => !s.out)!;
  const live = seats.filter((s) => !s.out).length;
  // Heads-up the dealer posts the small blind; otherwise the next two seats post.
  const sbSeat = live === 2 ? t.dealer : nextSeat(t, t.dealer, (s) => !s.out)!;
  const bbSeat = nextSeat(t, sbSeat, (s) => !s.out)!;
  post(t, sbSeat, sb);
  post(t, bbSeat, bb);
  t.currentBet = bb;
  // Two cards each, one at a time, starting left of the dealer.
  for (let round = 0; round < 2; round++) {
    let i = t.dealer;
    for (let k = 0; k < live; k++) {
      i = nextSeat(t, i, (s) => !s.out)!;
      t.seats[i].hole.push(t.deck.pop()!);
    }
  }
  return settle(t, bbSeat);
}

function post(t: Table, i: number, amount: number) {
  const s = t.seats[i];
  const paid = Math.min(amount, s.stack);
  s.stack -= paid; s.bet += paid; s.total += paid;
  if (s.stack === 0) s.allIn = true;
}

export interface Legal {
  toCall: number;
  canCheck: boolean;
  canRaise: boolean;
  /** Raise targets are what the seat's bet becomes this street ("raise to"). */
  minRaiseTo: number;
  maxRaiseTo: number;
}

export function legal(t: Table, i = t.toAct ?? 0): Legal {
  const s = t.seats[i];
  const toCall = Math.min(t.currentBet - s.bet, s.stack);
  const maxRaiseTo = s.bet + s.stack;
  const minRaiseTo = Math.min(t.currentBet + t.minRaise, maxRaiseTo);
  // Someone must still be able to answer a raise, and the seat must have chips beyond a call.
  const others = t.seats.some((o, j) => j !== i && canAct(o));
  return { toCall, canCheck: toCall === 0, canRaise: others && maxRaiseTo > t.currentBet, minRaiseTo, maxRaiseTo };
}

const clone = (t: Table): Table => ({ ...t, seats: t.seats.map((s) => ({ ...s, hole: [...s.hole] })), board: [...t.board], deck: [...t.deck] });

export function act(prev: Table, action: Action): Table {
  if (prev.phase !== "betting" || prev.toAct === null) throw new Error("Nobody is to act");
  const i = prev.toAct;
  const L = legal(prev, i);
  const t = clone(prev);
  const s = t.seats[i];
  switch (action.type) {
    case "fold":
      s.folded = true; s.last = "Fold";
      break;
    case "check":
      if (!L.canCheck) throw new Error("Cannot check facing a bet");
      s.last = "Check";
      break;
    case "call": {
      if (L.toCall === 0) throw new Error("Nothing to call");
      post(t, i, L.toCall);
      s.last = s.allIn ? "All in" : "Call";
      break;
    }
    case "raise": {
      if (!L.canRaise) throw new Error("Cannot raise now");
      const to = Math.round(action.to);
      if (to > L.maxRaiseTo) throw new Error("Not enough chips");
      if (to < L.minRaiseTo) throw new Error("Raise is too small");
      const increment = to - t.currentBet;
      post(t, i, to - s.bet);
      // A full raise reopens the betting; a short all-in does not change the minimum raise.
      if (increment >= t.minRaise) t.minRaise = increment;
      const wasBet = t.currentBet === 0;
      t.currentBet = to;
      t.raises++;
      if (t.street === "preflop") t.preflopRaiser = i;
      for (const o of t.seats) if (o !== s) o.acted = false;
      s.last = s.allIn ? "All in" : wasBet ? `Bet ${to}` : `Raise to ${to}`;
      break;
    }
  }
  s.acted = true;
  return settle(t, i);
}

/** After an action (or the blinds), pass the turn or finish the street. Mutates `t`, which is already a copy. */
function settle(t: Table, from: number): Table {
  const live = t.seats.map((s, i) => (inHand(s) ? i : -1)).filter((i) => i >= 0);
  if (live.length === 1) return finish(t, false);

  const needs = (s: Seat) => canAct(s) && (!s.acted || s.bet < t.currentBet);
  const next = nextSeat(t, from, needs);
  if (next !== null) { t.toAct = next; return t; }

  // Street over: bets move into the pot (each seat's `total` already counts them).
  for (const s of t.seats) { s.bet = 0; s.acted = false; }
  t.currentBet = 0; t.minRaise = t.bb; t.raises = 0;
  const actors = t.seats.filter(canAct).length;
  while (true) {
    if (t.street === "river") return finish(t, true);
    dealStreet(t);
    // With at most one player able to bet, run the rest of the board out.
    if (actors >= 2) break;
  }
  t.toAct = nextSeat(t, t.dealer, canAct);
  return t;
}

function dealStreet(t: Table) {
  t.deck.pop(); // burn
  if (t.street === "preflop") { t.board.push(t.deck.pop()!, t.deck.pop()!, t.deck.pop()!); t.street = "flop"; }
  else if (t.street === "flop") { t.board.push(t.deck.pop()!); t.street = "turn"; }
  else { t.board.push(t.deck.pop()!); t.street = "river"; }
}

/** Splits the chips into a main pot and side pots by how much each player put in. */
export function buildPots(seats: readonly Seat[]): { amount: number; eligible: number[] }[] {
  const contenders = seats.map((s, i) => (inHand(s) ? i : -1)).filter((i) => i >= 0);
  const levels = [...new Set(contenders.map((i) => seats[i].total))].filter((x) => x > 0).sort((a, b) => a - b);
  const pots: { amount: number; eligible: number[] }[] = [];
  let prev = 0;
  for (const level of levels) {
    const amount = seats.reduce((a, s) => a + Math.max(0, Math.min(s.total, level) - prev), 0);
    const eligible = contenders.filter((i) => seats[i].total >= level);
    const last = pots[pots.length - 1];
    if (last && last.eligible.length === eligible.length) last.amount += amount;
    else pots.push({ amount, eligible });
    prev = level;
  }
  // Chips from folded players above every contender's level (rare) go to the last pot.
  const leftover = seats.reduce((a, s) => a + Math.max(0, s.total - prev), 0);
  if (leftover && pots.length) pots[pots.length - 1].amount += leftover;
  return pots;
}

function finish(t: Table, showdown: boolean): Table {
  t.toAct = null;
  t.phase = "over";
  const won = t.seats.map(() => 0);
  const live = t.seats.map((s, i) => (inHand(s) ? i : -1)).filter((i) => i >= 0);
  let result: HandResult;
  if (!showdown) {
    const w = live[0];
    const amount = pot(t);
    won[w] = amount;
    result = { pots: [{ amount, winners: [w], eligible: [w], hand: null }], showdown: false, shown: [], won, winningCards: [] };
  } else {
    const values = new Map(live.map((i) => [i, evaluate([...t.seats[i].hole, ...t.board])]));
    // Odd chips go to the first winner left of the button.
    const order = (a: number, b: number) => ((a - t.dealer - 1 + t.seats.length) % t.seats.length) - ((b - t.dealer - 1 + t.seats.length) % t.seats.length);
    const pots: Pot[] = buildPots(t.seats).map(({ amount, eligible }) => {
      const top = Math.max(...eligible.map((i) => values.get(i)!.score));
      const winners = eligible.filter((i) => values.get(i)!.score === top).sort(order);
      const share = Math.floor(amount / winners.length);
      winners.forEach((w, k) => { won[w] += share + (k < amount - share * winners.length ? 1 : 0); });
      return { amount, winners, eligible, hand: eligible.length > 1 ? values.get(winners[0])!.name : null };
    });
    const main = pots[0];
    result = { pots, showdown: true, shown: live, won, winningCards: values.get(main.winners[0])!.best };
  }
  t.seats.forEach((s, i) => {
    s.stack += won[i];
    s.bet = 0;
    if (s.stack === 0) s.out = true;
  });
  t.result = result;
  return t;
}

/**
 * Everything a computer player is allowed to know: its own cards, the board and what everyone
 * has done in public. Other players' hole cards and the deck are never in here.
 */
export interface PlayerView {
  seat: number;
  hole: Card[];
  board: Card[];
  street: Street;
  pot: number;
  toCall: number;
  myBet: number;
  myStack: number;
  currentBet: number;
  canRaise: boolean;
  minRaiseTo: number;
  maxRaiseTo: number;
  bb: number;
  raises: number;
  /** Opponents still in the hand. */
  opponents: number;
  /** Players yet to act after this one on this street (0 = last to act, good position). */
  behind: number;
  wasPreflopRaiser: boolean;
  /** Smallest stack among opponents still in the hand, counting what they've bet this street. */
  effectiveStack: number;
}

export function viewFor(t: Table, i: number): PlayerView {
  const L = legal(t, i);
  const me = t.seats[i];
  const opps = t.seats.filter((s, j) => j !== i && inHand(s));
  const behind = t.seats.filter((s, j) => j !== i && canAct(s) && !s.acted).length;
  return {
    seat: i, hole: [...me.hole], board: [...t.board], street: t.street, pot: pot(t), toCall: L.toCall,
    myBet: me.bet, myStack: me.stack, currentBet: t.currentBet, canRaise: L.canRaise, minRaiseTo: L.minRaiseTo,
    maxRaiseTo: L.maxRaiseTo, bb: t.bb, raises: t.raises, opponents: opps.length, behind,
    wasPreflopRaiser: t.preflopRaiser === i,
    effectiveStack: Math.min(me.stack, ...opps.map((o) => o.stack + o.bet)),
  };
}

/**
 * The table as everyone may see it: no deck, no shuffle seed, and no hole cards except those
 * turned face up at a showdown. Online play publishes only this.
 */
export function redact(t: Table): Table {
  const shown = new Set(t.result?.shown ?? []);
  return { ...t, deck: [], seed: 0, board: [...t.board], seats: t.seats.map((s, i) => ({ ...s, hole: shown.has(i) ? [...s.hole] : [] })) };
}
