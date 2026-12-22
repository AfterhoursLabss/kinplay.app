/** UNO rules and bots. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Level } from "../../lib/levels";
import { nextRandom } from "../../lib/prng";
import { botMove, botStep } from "./bot";
import { SUITS, decksFor, faceOf, isNumber, newDeck, sortHand, suitOf, type Card, type Face, type Suit } from "./cards";
import { callUno, canPlay, catchPlayer, draw, inPlay, keep, newGame, play, playersLeft, publicView, ranking, removePlayer, type GameState } from "./engine";

const seeded = (seed: number) => () => { const [v, s] = nextRandom(seed); seed = s; return v; };
const rng = seeded(7);
/** The k-th copy of a card. */
const c = (suit: Suit | null, face: Face, k = 0): Card => newDeck(3).filter((x) => suitOf(x) === suit && faceOf(x) === face)[k];
/** A table with these hands, red 5 on top, seat 0 to play. */
function table(hands: Card[][], extra: Partial<GameState> = {}): GameState {
  const used = new Set([...hands.flat(), c("red", 5)]);
  return {
    hands, deck: newDeck(1).filter((x) => !used.has(x)), discard: [c("red", 5)], suit: "red", turn: 0, dir: 1, stack: 0, drawn: null, finished: [], removed: [],
    sat: hands.map(() => false), called: hands.map(() => false), catchable: null, over: false, last: null, n: 0, turns: 0, ...extra,
  };
}
const filler = (k: number): Card[] => [c("green", 1, k), c("green", 2, k), c("green", 3, k)];

test("the deck matches the spec", () => {
  const deck = newDeck(1), n = (f: (x: Card) => boolean) => deck.filter(f).length;
  assert.equal(deck.length, 108);
  for (const s of SUITS) {
    assert.equal(n((x) => suitOf(x) === s && faceOf(x) === 0), 1);
    for (const f of [1, 2, 3, 4, 5, 6, 7, 8, 9, "skip", "reverse", "+2"] as Face[]) assert.equal(n((x) => suitOf(x) === s && faceOf(x) === f), 2);
  }
  assert.equal(n((x) => faceOf(x) === "wild"), 4);
  assert.equal(n((x) => faceOf(x) === "+4"), 4);
  assert.deepEqual([2, 4, 5, 7, 8, 10].map(decksFor), [1, 1, 2, 2, 3, 3]);
});

test("dealing: 7 cards each, a number card on top, every card accounted for", () => {
  for (let players = 2; players <= 10; players++) {
    const g = newGame(Array(players).fill(false), rng);
    assert.ok(g.hands.every((h) => h.length === 7) && isNumber(g.discard.at(-1)!));
    assert.equal(new Set([...g.hands.flat(), ...g.deck, ...g.discard]).size, decksFor(players) * 108);
  }
  const g = newGame([false, true, false], rng);
  assert.equal(g.hands[1].length, 0);
  assert.notEqual(g.turn, 1);
});

test("hands are grouped by colour with Wilds last", () => {
  const hand = [c(null, "+4"), c("blue", 2), c("red", "skip"), c(null, "wild"), c("red", 3), c("yellow", 9)];
  assert.deepEqual(sortHand(hand), [c("red", 3), c("red", "skip"), c("yellow", 9), c("blue", 2), c(null, "wild"), c(null, "+4")]);
});

test("matching by colour, number, symbol or Wild", () => {
  const t = { top: c("red", 5), suit: "red" as Suit, stack: 0 };
  for (const [card, ok] of [[c("red", 1), true], [c("blue", 5), true], [c("blue", 6), false], [c(null, "wild"), true], [c(null, "+4"), true], [c("blue", "skip"), false]] as const) assert.equal(canPlay(t, card), ok);
  assert.ok(canPlay({ top: c("red", "skip"), suit: "red", stack: 0 }, c("blue", "skip")));
  assert.ok(!canPlay({ top: c(null, "wild"), suit: "green", stack: 0 }, c("red", 5)));
});

test("Skip, Reverse, and Reverse as a Skip with two left", () => {
  const h = (card: Card) => [[card, ...filler(0)], filler(1), [c("blue", 1), c("blue", 2)], [c("blue", 3), c("blue", 4)]];
  assert.equal(play(table(h(c("red", "skip"))), 0, c("red", "skip"))!.turn, 2);
  const r = play(table(h(c("red", "reverse"))), 0, c("red", "reverse"))!;
  assert.deepEqual([r.turn, r.dir], [3, -1]);
  assert.equal(play(table(h(c("red", "reverse")).slice(0, 2)), 0, c("red", "reverse"))!.turn, 0);
  assert.equal(play(table(h(c("red", "reverse")), { finished: [1], removed: [3] }), 0, c("red", "reverse"))!.turn, 0);
});

test("a Wild needs a colour, and it becomes the colour to match", () => {
  const g = table([[c(null, "wild"), ...filler(0)], filler(1)]);
  assert.equal(play(g, 0, c(null, "wild")), null);
  assert.equal(play(g, 0, c(null, "wild"), "blue")!.suit, "blue");
  assert.equal(play(g, 1, filler(1)[0]), null, "not their turn");
});

test("stacking: the example from the spec", () => {
  let g = table([[c("red", "+2"), ...filler(0)], [c("blue", "+2"), c("yellow", 1), c("yellow", 2)], [c(null, "+4"), c("yellow", 3), c("yellow", 4)], [c("green", "+2"), c("red", 1), c("yellow", 6)]]);
  g = play(g, 0, c("red", "+2"))!;
  assert.equal(play(g, 1, c("yellow", 1)), null);
  g = play(g, 1, c("blue", "+2"))!;
  g = play(g, 2, c(null, "+4"), "red")!;
  assert.equal(g.stack, 8);
  assert.equal(play(g, 3, c("green", "+2")), null, "a +2 can't answer a +4");
  g = draw(g, 3, rng)!;
  assert.deepEqual([g.hands[3].length, g.stack, g.turn, g.suit], [11, 0, 0, "red"]);
  assert.deepEqual(g.last, { kind: "draw", seat: 3, count: 8, penalty: true });
});

test("drawing one card: play it, keep it, or miss out", () => {
  const g = table([filler(0), filler(1)]);
  const lucky = draw({ ...g, deck: [c("red", 9)] }, 0, rng)!;
  assert.deepEqual([lucky.turn, lucky.drawn], [0, c("red", 9)]);
  assert.equal(draw(lucky, 0, rng), null, "only one card");
  assert.equal(play({ ...lucky, suit: "green" }, 0, filler(0)[0]), null, "only the drawn card may be played");
  assert.equal(play(lucky, 0, c("red", 9))!.turn, 1);
  assert.equal(keep(lucky, 0)!.turn, 1);
  assert.equal(draw({ ...g, deck: [c("blue", 9)] }, 0, rng)!.turn, 1);
});

test("the draw pile is remade from the discards, and penalties stop when cards run out", () => {
  const g = table([filler(0), filler(1)], { deck: [], discard: [c("blue", 7), c("blue", 8), c("red", "+2")], stack: 6 });
  const d = draw(g, 0, rng)!;
  assert.deepEqual([d.hands[0].length, d.stack, d.turn, d.discard], [5, 0, 1, [c("red", "+2")]]);
  const none = draw({ ...d, turn: 1 }, 1, rng)!;
  assert.deepEqual([none.hands[1].length, none.turn], [3, 0]);
});

test("UNO: call before or after, or be caught until the next player acts", () => {
  const g = table([[c("red", 1), c("red", 2)], filler(0), filler(1)]);
  const before = play(callUno(g, 0)!, 0, c("red", 1))!;
  assert.equal(before.catchable, null);
  const late = play(g, 0, c("red", 1))!;
  assert.equal(late.catchable, 0);
  assert.equal(catchPlayer(late, 0, 0, rng), null);
  assert.equal(catchPlayer(late, 2, 0, rng)!.hands[0].length, 3);
  const saved = callUno(late, 0)!;
  assert.equal(catchPlayer(saved, 1, 0, rng), null);
  assert.equal(catchPlayer(draw(late, 1, rng)!, 2, 0, rng), null, "too late");
  assert.equal(callUno(g, 1), null);
  assert.equal(draw({ ...callUno(g, 0)!, deck: [c("blue", 9)] }, 0, rng)!.called[0], false, "a call doesn't last past drawing");
});

test("finishing on a +2 or Skip still counts, and finished players are skipped", () => {
  const g = table([[c("red", "+2")], filler(0), filler(1)]);
  const a = play(g, 0, c("red", "+2"))!;
  assert.deepEqual([a.finished, a.turn, a.stack, a.over], [[0], 1, 2, false]);
  const b = play(table([[c("red", "skip")], filler(0), filler(1)]), 0, c("red", "skip"))!;
  assert.equal(b.turn, 2);
  const r = play(table([[c("red", "reverse")], filler(0), filler(1)]), 0, c("red", "reverse"))!;
  assert.equal(r.turn, 2);
  const end = play(table([[c("red", 1)], filler(0), filler(1)], { finished: [2] }), 0, c("red", 1))!;
  assert.ok(end.over);
  assert.deepEqual(ranking(end), [2, 0, 1]);
});

test("removed players take the lowest places and their cards go back", () => {
  const g = table([filler(0), filler(1), [c("blue", 1)], [c("blue", 2)]]);
  const total = (x: GameState) => x.hands.flat().length + x.deck.length + x.discard.length;
  const a = removePlayer(g, 0, rng);
  assert.deepEqual([a.turn, total(a)], [1, total(g)]);
  const b = removePlayer(a, 3, rng), end = removePlayer(b, 1, rng);
  assert.ok(!b.over && end.over);
  assert.deepEqual(ranking(end), [2, 1, 3, 0]);
});

test("bots: Medium keeps Wilds and answers stacks with a +2 first; Hard hits a player about to win", () => {
  const hand = [c(null, "wild"), c(null, "+4"), c("red", 9), c("red", 2), c("blue", "+2")];
  const g = table([hand, filler(0), filler(1)]);
  assert.deepEqual(botMove(publicView(g), 0, hand, null, "Medium", rng), { t: "play", card: c("red", 9), suit: null });
  const s = { ...publicView(g), top: c("red", "+2"), stack: 2 };
  assert.deepEqual(botMove(s, 0, hand, null, "Medium", rng), { t: "play", card: c("blue", "+2"), suit: null });
  const close = { ...publicView(g), counts: [5, 1, 3] };
  const hit = botMove(close, 0, hand, null, "Hard", rng);
  assert.ok(hit.t === "play" && [c(null, "+4"), c("blue", "+2")].includes(hit.card));
});

/** Plays a whole bot game, checking the rules after every step. */
function simulate(levels: Level[], r: () => number, checks = true): number[] {
  let g = newGame(levels.map(() => false), r);
  const cards = decksFor(levels.length) * 108;
  for (let i = 0; !g.over; i++) {
    assert.ok(i < 20_000, "games end");
    assert.ok(inPlay(g, g.turn));
    const next = botStep(g, g.turn, levels[g.turn], r);
    assert.ok(next, "bots always have a legal step");
    g = next;
    if (g.catchable !== null && levels.some((l, s) => l === "Hard" && s !== g.catchable)) g = catchPlayer(g, levels.findIndex((l, s) => l === "Hard" && s !== g.catchable), g.catchable, r)!;
    if (checks) {
      assert.equal(new Set([...g.hands.flat(), ...g.deck, ...g.discard]).size, cards);
      assert.ok(g.hands.every((h, s) => (h.length > 0) === (playersLeft(g).includes(s))));
    }
  }
  return ranking(g);
}

test("simulated games finish for 2 to 10 players", () => {
  const r = seeded(31);
  for (let players = 2; players <= 10; players++) for (let k = 0; k < 4; k++) {
    const order = simulate(Array.from({ length: players }, (_, i) => (["Easy", "Medium", "Hard"] as const)[i % 3]), r);
    assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: players }, (_, i) => i));
  }
});

test("each level beats the one below on average", () => {
  const r = seeded(77);
  const place = (a: Level, b: Level, games: number) => { // average place (1-4) of level a at a table of two of each
    let sum = 0;
    for (let k = 0; k < games; k++) { const o = simulate(k % 2 ? [a, b, a, b] : [b, a, b, a], r, false); sum += o.reduce((t, seat, i) => t + ((seat + k) % 2 === 1 ? i + 1 : 0), 0) / 2; }
    return sum / games;
  };
  const medium = place("Medium", "Easy", 1000), hard = place("Hard", "Medium", 3000);
  console.log(`average place: Medium vs Easy ${medium.toFixed(2)}, Hard vs Medium ${hard.toFixed(2)} (even is 2.50)`);
  assert.ok(medium < 2.45);
  assert.ok(hard < 2.48);
});
