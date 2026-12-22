/** Online UNO rules: privacy, timers, away players and Play again. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Ctx, Seat } from "../../lib/online/types";
import { nextRandom } from "../../lib/prng";
import { inPlay, playable, publicView, ranking } from "./engine";
import { AGAIN_MS, AWAY_TURNS, FIRST_MS, TURN_MS, unoOnline as G, type UnoOnline } from "./online";

const seats: Seat[] = Array.from({ length: 10 }, (_, i) => ({ uid: `u${i}`, name: `P${i}` }));
let seed = 9;
const rng = () => { const [v, s] = nextRandom(seed); seed = s; return v; };
const ctx = (now: number, away: number[] = []): Ctx => ({ now, rng, away: new Set(away) });

/** Runs the next timer the way the host does. */
function tick(s: UnoOnline, now: number, away: number[] = []): [UnoOnline, number] {
  const t = G.timers(s, ctx(now, away)).sort((a, b) => a.at - b.at)[0];
  assert.ok(t, "something is scheduled");
  const at = Math.max(now, t.at);
  return [t.fire(s, ctx(at, away)) ?? s, at];
}
function playing(n = 3): [UnoOnline, number] {
  const s = G.start(seats.slice(0, n), { players: n }, ctx(0));
  assert.equal(G.move(s, s.game.turn, { t: "draw", turn: 0 }, ctx(1)), null, "nothing while showing who starts");
  const [p, now] = tick(s, 0);
  assert.deepEqual([now, p.phase, p.deadline], [FIRST_MS, "play", FIRST_MS + TURN_MS]);
  return [p, now];
}

test("nobody's cards are published, only how many", () => {
  const [s] = playing(4);
  const v = G.view(s);
  assert.deepEqual(v.table.counts, [7, 7, 7, 7]);
  for (const key of ["hands", "deck", "discard", "drawn"]) assert.ok(!(key in v.table), key);
  assert.deepEqual(G.secret!(s, 2).hand, s.game.hands[2]);
});

test("a turn has 15 seconds, drawing doesn't restart it, and late taps are ignored", () => {
  const [s, now] = playing();
  const seat = s.game.turn;
  const d = G.move(s, seat, { t: "draw", turn: s.game.turns }, ctx(now + 4000))!;
  assert.equal(d.deadline, d.game.drawn !== null ? now + TURN_MS : now + 4000 + TURN_MS);
  const [x, at] = tick(s, now);
  assert.equal(at, now + TURN_MS);
  assert.equal(x.game.turns, s.game.turns + 1);
  assert.deepEqual(x.awayTurns, [0, 0, 0], "only turns played while offline count");
  assert.equal(G.move(x, x.game.turn, { t: "draw", turn: s.game.turns }, ctx(at)), null);
});

test("someone away is removed after 5 turns, and coming back restarts the count", () => {
  let [s, now] = playing(4);
  while (s.awayTurns[1] < 2) [s, now] = tick(s, now, [1]);
  [s] = tick(s, now);
  assert.equal(s.awayTurns[1], 0);
  while (s.phase === "play" && inPlay(s.game, 1)) [s, now] = tick(s, now, [1]);
  if (s.game.removed.length) { assert.equal(s.awayTurns[1], AWAY_TURNS); assert.equal(ranking(s.game).at(-1), 1); }
});

test("with two players, the one left wins when the other is removed", () => {
  let removed = 0;
  for (let k = 0; k < 20; k++) {
    let [s, now] = playing(2);
    while (s.phase !== "over") [s, now] = tick(s, now, [1]);
    if (s.game.removed.length) { removed++; assert.deepEqual(ranking(s.game), [0, 1]); }
  }
  assert.ok(removed > 0);
});

test("UNO is called for someone who dropped off", () => {
  const [s, now] = playing();
  const seat = s.game.turn, other = (seat + 1) % 3;
  const x: UnoOnline = { ...s, game: { ...s.game, catchable: other, hands: s.game.hands.map((h, i) => (i === other ? h.slice(0, 1) : h)) } };
  const [y, at] = tick(x, now, [other]);
  assert.deepEqual([at, y.game.catchable, y.game.called[other], y.deadline], [now, null, true, x.deadline]);
});

test("Play again restarts with those who want it, with decks for the new count", () => {
  const [p, now] = playing(5);
  let s: UnoOnline = { ...p, phase: "over", deadline: null, game: { ...p.game, over: true } };
  s = G.move(s, 0, { t: "again", on: true }, ctx(now))!;
  assert.equal(G.timers(s, ctx(now)).length, 0, "one is not enough");
  s = G.move(s, 3, { t: "again", on: true }, ctx(now))!;
  [s] = tick(s, now);
  const [r, at] = tick(s, now);
  assert.equal(at, now + AGAIN_MS);
  assert.deepEqual([r.phase, r.round, r.game.sat], ["first", 2, [false, true, true, false, true]]);
  assert.equal(r.game.hands.flat().length + r.game.deck.length + r.game.discard.length, 108);
  assert.equal(tick(s, now, [1, 2, 4])[0].phase, "first", "starts at once when everyone connected has chosen");
});

test("random games with people dropping in and out always finish", () => {
  for (let k = 0; k < 40; k++) {
    let [s, now] = playing(2 + (k % 9));
    let away: number[] = [];
    for (let i = 0; s.phase !== "over"; i++) {
      assert.ok(i < 20_000);
      if (rng() < 0.05) away = s.game.sat.flatMap((_, x) => (rng() < 0.25 ? [x] : []));
      const g = s.game, options = playable(publicView(g), g.hands[g.turn], g.drawn);
      const card = options[Math.floor(rng() * options.length)];
      const m = card !== undefined && rng() < 0.6 ? G.move(s, g.turn, { t: "play", card, suit: "red", turn: g.turns }, ctx(now, away)) : null;
      if (m) s = m; else [s, now] = tick(s, now, away);
    }
    assert.equal(new Set(ranking(s.game)).size, s.game.sat.length);
  }
});
