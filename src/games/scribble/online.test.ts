/** Scribble rules: turns, guesses, scoring, secrecy, dropping out and Play again. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasBadWord } from "../../lib/badWords";
import type { Ctx, Seat } from "../../lib/online/types";
import { nextRandom } from "../../lib/prng";
import {
  AGAIN_MS, ALONE_MS, CHOOSE_MS, DRAW_MS, FIRST_MS, RESULT_MS, drawerOf, guessPoints, isClose, judge, keepDrawing, parseCustom, removeSeat,
  scribbleOnline as G, standings, stopTurn, type ScribbleState,
} from "./online";
import { ALL_WORDS } from "./words";

const seats: Seat[] = Array.from({ length: 10 }, (_, i) => ({ uid: `u${i}`, name: `P${i}` }));
let seed = 11;
const rng = () => { const [v, s] = nextRandom(seed); seed = s; return v; };
const ctx = (now: number, away: number[] = []): Ctx => ({ now, rng, away: new Set(away) });
const start = (n: number, rounds = 2, customWords: string[] = [], away: number[] = []) => G.start(seats.slice(0, n), { players: 10, rounds, customCount: 0, customWords }, ctx(0, away));

/** Runs the next timer the way the host does. */
function tick(s: ScribbleState, now: number, away: number[] = []): [ScribbleState, number] {
  const t = G.timers(s, ctx(now, away)).sort((a, b) => a.at - b.at)[0];
  assert.ok(t, "something is scheduled");
  const at = Math.max(now, t.at);
  return [t.fire(s, ctx(at, away)) ?? s, at];
}
/** A game with the first word being drawn. */
function drawing(n = 3, rounds = 2): [ScribbleState, number] {
  const [c, now] = tick(start(n, rounds), 0);
  const s = G.move(c, drawerOf(c), { t: "pick", i: 0, turn: c.turn }, ctx(now))!;
  return [s, now];
}
const others = (s: ScribbleState) => s.order.filter((i) => i !== drawerOf(s));
const guess = (s: ScribbleState, seat: number, text: string, now: number) => G.move(s, seat, { t: "guess", text, turn: s.turn }, ctx(now));

test("words are unique, clean and short", () => {
  const all = ALL_WORDS.map((w) => w.word.toLowerCase().replace(/\s/g, ""));
  assert.equal(new Set(all).size, all.length, all.filter((w, i) => all.indexOf(w) !== i).join());
  assert.ok(all.length >= 85 * 3);
  for (const { word } of ALL_WORDS) assert.ok(!hasBadWord(word) && word.length <= 24, word);
});

test("the bad-word filter catches disguises and leaves ordinary words alone", () => {
  for (const w of ["shit", "You SHIT", "sh1t", "fuuuck", "f.u.c.k", "s h i t", "a$$", "chutiya", "bull shit"]) assert.ok(hasBadWord(w), w);
  for (const w of ["class", "Scunthorpe", "grass", "peacock", "cocktail", "Niger", "assistant", "pass", "analysis", "Dickens", "button", "Asha", "a b c", ""]) assert.ok(!hasBadWord(w), w);
});

test("guesses: capitals and spaces are ignored, one letter off is close", () => {
  assert.equal(judge("  ICE   Cream ", "ice cream"), "correct");
  assert.equal(judge("icecream", "ice cream"), "correct");
  for (const g of ["elephan", "elephantt", "elephamt", "lephant", "eelephant"]) assert.equal(judge(g, "elephant"), "close", g);
  for (const g of ["elepha", "lion", "elehpant", "elephants x"]) assert.equal(judge(g, "elephant"), "wrong", g);
  assert.ok(!isClose("cat", "cat"));
});

test("custom words are split, cleaned and filtered", () => {
  assert.deepEqual(parseCustom("Grandpa's scooter, mango  tree\nMANGO TREE,, x, shit, <b>, आम"), { words: ["Grandpa's scooter", "mango tree", "आम"], rejected: ["x", "shit", "<b>"] });
  const [s] = tick(start(2, 2, ["our school", "Nani"]), 0);
  assert.deepEqual(s.choices.filter((c) => c.category === "Your words").map((c) => c.word).sort(), ["Nani", "our school"]);
});

test("points: 100 at once, 50 at the end, 20 to the drawer", () => {
  assert.deepEqual([guessPoints(DRAW_MS), guessPoints(DRAW_MS / 2), guessPoints(0), guessPoints(-5)], [100, 75, 50, 50]);
  const [s, now] = drawing(3);
  const [a, b] = others(s);
  let x = guess(s, a, s.word!.word.toUpperCase(), now + 40_000)!;
  x = guess(x, b, s.word!.word, now + 60_000)!;
  assert.deepEqual([x.scores[a], x.scores[b], x.scores[drawerOf(s)]], [75, 63, 40]);
  const [r, at] = tick(x, now + 60_000);
  assert.deepEqual([r.phase, r.reason, at], ["result", "guessed", now + 60_000]);
});

test("a turn: who starts, 5 words for 15 seconds, 80 seconds to draw, then the result", () => {
  const f = start(4);
  assert.equal(f.phase, "first");
  const [c, t1] = tick(f, 0);
  assert.deepEqual([c.phase, t1, c.choices.length, new Set(c.choices.map((w) => w.word)).size], ["choose", FIRST_MS, 5, 5]);
  assert.equal(G.move(c, others(c)[0], { t: "pick", i: 0, turn: c.turn }, ctx(t1)), null, "only the drawer picks");
  assert.equal(G.move(c, drawerOf(c), { t: "pick", i: 5, turn: c.turn }, ctx(t1)), null);
  const [d, t2] = tick(c, t1);
  assert.deepEqual([d.phase, t2], ["draw", t1 + CHOOSE_MS]);
  assert.ok(c.choices.some((w) => w.word === d.word!.word), "one is picked for them");
  const [r, t3] = tick(d, t2);
  assert.deepEqual([r.phase, r.reason, t3], ["result", "time", t2 + DRAW_MS]);
  const [n, t4] = tick(r, t3);
  assert.deepEqual([n.phase, t4, n.turn], ["choose", t3 + RESULT_MS, 2]);
  assert.equal(G.move(n, others(n)[0], { t: "guess", text: "x", turn: 1 }, ctx(t4)), null, "late taps are ignored");
});

test("everyone draws once a round, from a random first drawer in joining order", () => {
  const firsts = new Set<number>();
  for (let k = 0; k < 40; k++) {
    let [s, now] = [start(4, 3), 0];
    const drew: number[] = [], words: string[] = [];
    while (s.phase !== "over") {
      [s, now] = tick(s, now);
      if (s.phase === "draw") { drew.push(drawerOf(s)); words.push(s.word!.word); }
    }
    firsts.add(drew[0]);
    assert.deepEqual(drew, Array.from({ length: 12 }, (_, i) => (drew[0] + i) % 4));
    assert.equal(new Set(words).size, 12, "no word twice");
  }
  assert.equal(firsts.size, 4);
});

test("the most words a game can need, 10 players for 8 rounds, never repeats one", () => {
  let [s, now] = [start(10, 8), 0];
  while (s.phase !== "over") { [s, now] = tick(s, now); if (s.phase === "choose") assert.equal(s.choices.length, 5); }
  assert.equal(s.used.length, 80);
  assert.equal(new Set(s.used).size, 80);
});

test("nothing about the word reaches the guessers", () => {
  const [s0, now] = drawing(4);
  const drawer = drawerOf(s0), [a, b, c] = others(s0), word = s0.word!.word;
  let s = guess(s0, a, word, now + 1000)!;
  s = guess(s, b, word.slice(1), now + 1000)!;
  s = guess(s, b, "zzzz", now + 1000)!;
  const pub = JSON.stringify(G.view(s));
  assert.equal(G.view(s).word, null);
  assert.ok(!pub.includes(`"${word}"`) && !pub.includes(s.word!.category) && !pub.includes("choices") && !pub.includes("used"));
  assert.deepEqual(G.view(s).chat.map((m) => [m.seat, m.text]), [[a, null], [b, word.slice(1)], [b, "zzzz"]]);
  assert.deepEqual([G.secret!(s, drawer).word, G.secret!(s, a).word, G.secret!(s, b).word, G.secret!(s, c).word], [word, word, null, null]);
  assert.equal(G.secret!(s, b).close.length, 1, "told it was close");
  assert.equal(G.secret!(s, c).close.length, 0, "others are not told");
  const [ch] = tick(start(3), 0);
  assert.equal(G.secret!(ch, drawerOf(ch)).choices.length, 5);
  assert.equal(G.secret!(ch, others(ch)[0]).choices.length, 0);
});

test("who may type: not the drawer, not after guessing, not rude words, not after time", () => {
  const [s, now] = drawing(3);
  const [a, b] = others(s), word = s.word!.word;
  assert.equal(guess(s, drawerOf(s), "hello", now), null);
  assert.equal(guess(guess(s, a, word, now)!, a, "it is easy", now), null);
  assert.equal(guess(s, b, "shit", now), null);
  assert.equal(guess(s, b, "   ", now), null);
  assert.equal(guess(s, b, word, s.deadline), null);
  let many = s;
  for (let i = 0; i < 200; i++) many = guess(many, b, `guess ${i}`, now)!;
  assert.ok(many.chat.length <= 80 && many.scores[b] === 0, "as many wrong guesses as you like");
});

test("only the drawer may write to the canvas, only while drawing, and each turn starts clean", () => {
  const [s, now] = drawing(3);
  assert.deepEqual(G.stage!(s), { key: "1", seat: drawerOf(s) });
  const [r, at] = tick(s, now);
  assert.deepEqual(G.stage!(r), { key: "1", seat: null });
  assert.equal(G.stage!(tick(r, at)[0]).key, "2");
});

test("reports go to the host, who ends the turn or lets it go on", () => {
  const [s, now] = drawing(3);
  const [a] = others(s);
  assert.equal(G.move(s, drawerOf(s), { t: "report", turn: s.turn }, ctx(now)), null);
  const x = G.move(s, a, { t: "report", turn: s.turn }, ctx(now))!;
  assert.ok(x.openReport);
  assert.equal(G.move(x, a, { t: "report", turn: s.turn }, ctx(now)), null, "once each");
  assert.deepEqual([keepDrawing(x)!.phase, keepDrawing(x)!.openReport], ["draw", false]);
  assert.deepEqual([stopTurn(x, ctx(now))!.phase, stopTurn(x, ctx(now))!.reason], ["result", "stopped"]);
});

test("someone who drops off loses their drawing turns, and the turn ends if they were drawing", () => {
  const [s, now] = drawing(4);
  const d = drawerOf(s), next = (d + 1) % 4;
  const [r, at] = tick(s, now, [d]);
  assert.deepEqual([r.reason, at], ["left", now]);
  const [n] = tick(r, at, [d, next]);
  assert.equal(drawerOf(n), (d + 2) % 4, "the next one is away too, so they are skipped");
  const [k] = tick(n, at, [drawerOf(n)]);
  assert.deepEqual([k.phase, drawerOf(k)], ["choose", (d + 3) % 4], "leaving while choosing passes the turn on");
  assert.deepEqual(k.scores.length, 4, "scores stay");
});

test("a turn doesn't wait for guessers who are offline", () => {
  const [s, now] = drawing(3);
  const [a, b] = others(s);
  const x = guess(s, a, s.word!.word, now)!;
  assert.equal(tick(x, now, [b])[0].reason, "guessed");
  assert.equal(tick(x, now)[1], now + DRAW_MS);
});

test("alone for 60 seconds ends the game; someone coming back cancels it", () => {
  const [s, now] = drawing(3);
  const gone = others(s);
  const [w] = tick(s, now, gone);
  assert.equal(w.aloneAt, now + ALONE_MS);
  assert.equal(tick(w, now + 5000, [gone[0]])[0].aloneAt, null);
  const [o, at] = tick(w, now + 5000, gone);
  assert.deepEqual([o.phase, at], ["over", now + ALONE_MS]);
  const res: ScribbleState = { ...w, phase: "result", deadline: now + 1000 };
  assert.deepEqual(G.timers(res, ctx(now + 2000, gone)).map((t) => t.at), [now + ALONE_MS], "no turns are used up while waiting");
});

test("a removed player is out for good", () => {
  const [s, now] = drawing(3);
  const d = drawerOf(s);
  const x = removeSeat(s, d)!;
  const [r, at] = tick(x, now);
  assert.deepEqual([r.phase, r.reason], ["result", "left"]);
  let [n, t] = [r, at];
  while (n.phase !== "over") { [n, t] = tick(n, t); if (n.phase === "draw") assert.notEqual(drawerOf(n), d); }
  assert.ok(!standings(G.view(n)).some((p) => p.seat === d));
  assert.equal(G.move(n, d, { t: "again", on: true }, ctx(t)), null);
});

test("ties share the win", () => {
  assert.deepEqual(standings({ scores: [50, 90, 90, 10], playing: [true, true, true, false], removed: [false, false, false, false] }), [{ seat: 1, score: 90, place: 1 }, { seat: 2, score: 90, place: 1 }, { seat: 0, score: 50, place: 3 }]);
});

test("Play again starts fresh with those who chose it", () => {
  const [d, now] = drawing(4);
  let s: ScribbleState = { ...d, phase: "over", scores: [5, 5, 5, 5] };
  s = G.move(s, 1, { t: "again", on: true }, ctx(now))!;
  assert.equal(G.timers(s, ctx(now)).length, 0, "one is not enough");
  s = G.move(s, 3, { t: "again", on: true }, ctx(now))!;
  [s] = tick(s, now);
  const [r, at] = tick(s, now);
  assert.equal(at, now + AGAIN_MS);
  assert.deepEqual([r.phase, r.game, r.playing, r.scores, [...r.order].sort()], ["first", 2, [false, true, false, true], [0, 0, 0, 0], [1, 3]]);
  assert.ok(r.turn > d.turn, "turn numbers never repeat in a room");
  assert.equal(guess({ ...r, phase: "draw", word: d.word, deadline: at + 999 }, 0, "x", at), null, "the others only watch");
  assert.equal(tick(s, now, [0, 2])[0].phase, "first", "starts at once when everyone connected has chosen");
});

test("random games with people dropping in and out always finish, with scores that add up", () => {
  for (let k = 0; k < 60; k++) {
    let [s, now] = [start(2 + (k % 9), 2 + (k % 4)), 0];
    let away: number[] = [];
    const earned = s.scores.map(() => 0);
    for (let i = 0; s.phase !== "over"; i++) {
      assert.ok(i < 5000);
      if (rng() < 0.1) away = s.playing.flatMap((_, x) => (rng() < 0.25 ? [x] : []));
      const seat = Math.floor(rng() * s.playing.length);
      const text = rng() < 0.4 && s.word ? s.word.word : "something else";
      const m = rng() < 0.6 && !away.includes(seat) ? guess(s, seat, text, now) : null;
      if (m) { m.scores.forEach((x, j) => { earned[j] += x - s.scores[j]; }); s = m; } else [s, now] = tick(s, now, away);
      assert.ok(s.round <= s.rounds);
    }
    assert.deepEqual(s.scores, earned);
  }
});
