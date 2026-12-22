/** Online Chain Reaction rules: colours, timers, away players and Play again. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { COLOURS_8 } from "../../lib/colours";
import { nextRandom } from "../../lib/prng";
import type { Ctx, Seat } from "../../lib/online/types";
import { timeline } from "./anim";
import { moves, removePlayer } from "./engine";
import { AGAIN_MS, AWAY_TURNS, FIRST_MS, TURN_MS, chainOnline as G, type ChainOnline } from "./online";

const seats: Seat[] = Array.from({ length: 8 }, (_, i) => ({ uid: `u${i}`, name: `P${i}` }));
let seed = 7;
const rng = () => { const [v, s] = nextRandom(seed); seed = s; return v; };
const ctx = (now: number, away: number[] = []): Ctx => ({ now, rng, away: new Set(away) });

/** Runs the next timer the way the host does. */
function tick(s: ChainOnline, now: number, away: number[] = []): [ChainOnline, number] {
  const t = G.timers(s, ctx(now, away)).sort((a, b) => a.at - b.at)[0];
  assert.ok(t, "something is scheduled");
  const at = Math.max(now, t.at);
  return [t.fire(s, ctx(at, away)) ?? s, at];
}
function playing(n = 3): [ChainOnline, number] {
  let s = G.start(seats.slice(0, n), { players: n }, ctx(0));
  for (let i = 0; i < n; i++) {
    s = G.move(s, i, { t: "colour", c: COLOURS_8[i] }, ctx(0))!;
    s = G.move(s, i, { t: "ready", on: true }, ctx(0))!;
  }
  assert.equal(s.phase, "first");
  assert.equal(G.move(s, s.game!.turn, { t: "place", cell: 0, key: 0 }, ctx(1)), null, "no orb while showing who starts");
  const [p, now] = tick(s, 0);
  assert.deepEqual([now, p.phase, p.deadline], [FIRST_MS, "play", FIRST_MS + TURN_MS]);
  return [p, now];
}

test("colours: eight to pick from, never shared, freed when someone leaves; Ready needs one", () => {
  let s = G.start(seats.slice(0, 3), { players: 3 }, ctx(0));
  assert.equal(G.move(s, 0, { t: "ready", on: true }, ctx(0)), null);
  s = G.move(s, 0, { t: "colour", c: "cyan" }, ctx(0))!;
  assert.equal(G.move(s, 1, { t: "colour", c: "cyan" }, ctx(0)), null);
  s = G.move(s, 0, { t: "ready", on: true }, ctx(0))!;
  assert.equal(G.move(s, 0, { t: "colour", c: "red" }, ctx(0)), null, "locked once ready");
  const [freed] = tick(s, 10, [0]);
  assert.deepEqual([freed.picks[0], freed.ready[0]], [null, false]);
});

test("only the player whose turn it is places an orb, after the explosions, on the board they saw", () => {
  const [s, now] = playing(2);
  const a = s.game!.turn, b = 1 - a;
  assert.equal(G.move(s, b, { t: "place", cell: 0, key: 0 }, ctx(now)), null);
  const x = G.move(s, a, { t: "place", cell: 0, key: 0 }, ctx(now))!;
  assert.equal(x.deadline, x.last!.until + TURN_MS);
  assert.equal(G.move(x, b, { t: "place", cell: 9, key: 1 }, ctx(now + 10)), null, "still animating");
  assert.equal(G.move(x, b, { t: "place", cell: 9, key: 0 }, ctx(x.last!.until)), null, "stale tap");
  assert.equal(G.move(x, b, { t: "place", cell: 0, key: 1 }, ctx(x.last!.until)), null, "not their cell");
  assert.ok(G.move(x, b, { t: "place", cell: 9, key: 1 }, ctx(x.last!.until)));
});

test("time up places an orb, without counting as away", () => {
  const [s, now] = playing();
  const [x, at] = tick(s, now);
  assert.equal(at, now + TURN_MS);
  assert.equal(x.game!.orbs.reduce((a, b) => a + b), 1);
  assert.deepEqual(x.awayTurns, [0, 0, 0]);
});

test("someone away is removed with their orbs after 5 turns, and coming back resets the count", () => {
  let [s, now] = playing(3);
  while (s.awayTurns[1] < 2) [s, now] = tick(s, now, [1]);
  [s, now] = tick(s, now);
  assert.equal(s.awayTurns[1], 0);
  let turns = 0;
  for (let guard = 0; !s.game!.out[1] && guard < 200; guard++) {
    const before = s.awayTurns[1];
    [s, now] = tick(s, now, [1]);
    if (s.awayTurns[1] > before) turns++;
  }
  assert.equal(turns, AWAY_TURNS);
  assert.ok(!s.game!.owner.includes(1));
  assert.notEqual(s.game!.turn, 1);
});

test("the winner shows once the last explosions have played", () => {
  let [s, now] = playing(2);
  for (let guard = 0; s.game!.winner === null; guard++) { assert.ok(guard < 2000); [s, now] = tick(s, now); }
  assert.equal(s.phase, "play");
  const { starts } = timeline(s.last!);
  assert.equal(s.last!.until, s.last!.at + starts.at(-1)!);
  const [o, at] = tick(s, now);
  assert.deepEqual([o.phase, at], ["over", s.last!.until]);
});

test("Play again: at least two, and the board follows the new count", () => {
  const [s, now] = playing(5);
  assert.equal(s.game!.rows, 12);
  let g = s.game!;
  for (const i of [0, 1, 2, 3]) g = removePlayer(g, i);
  let o: ChainOnline = { ...s, phase: "over", deadline: null, game: g };
  o = G.move(o, 1, { t: "again", on: true }, ctx(now))!;
  assert.equal(G.timers(o, ctx(now)).length, 0, "one isn't enough");
  o = G.move(o, 4, { t: "again", on: true }, ctx(now))!;
  const [w] = tick(o, now);
  assert.equal(w.againAt, now + AGAIN_MS);
  const [n] = tick(w, now);
  assert.deepEqual([n.phase, n.game!.rows, n.last], ["first", 9, null]);
  assert.deepEqual(n.sat, [true, false, true, true, false]);
  assert.ok([1, 4].includes(n.game!.turn));
});

test("random rooms with drop-offs always finish", () => {
  for (let i = 0; i < 21; i++) {
    let [s, now] = playing(2 + (i % 7));
    let away: number[] = [];
    for (let guard = 0; s.phase !== "over"; guard++) {
      assert.ok(guard < 6000, "never ends");
      if (rng() < 0.03) away = s.picks.flatMap((_, k) => (rng() < 0.25 ? [k] : []));
      const g = s.game!;
      if (g.winner === null && s.phase === "play" && !away.includes(g.turn)) {
        now = Math.max(now, s.last?.until ?? 0);
        const cells = moves(g);
        s = G.move(s, g.turn, { t: "place", cell: cells[Math.floor(rng() * cells.length)], key: s.last?.key ?? 0 }, ctx(now, away))!;
        assert.ok(s, "an allowed move is accepted");
      } else [s, now] = tick(s, now, away);
    }
    assert.ok(!s.game!.out[s.game!.winner!]);
  }
});
