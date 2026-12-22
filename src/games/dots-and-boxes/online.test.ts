/** Online Dots and Boxes rules: colours, timers, away players and Play again. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { COLOURS } from "../../lib/colours";
import { nextRandom } from "../../lib/prng";
import type { Ctx, Seat } from "../../lib/online/types";
import { removePlayer, winners } from "./engine";
import { AGAIN_MS, AWAY_LINE_MS, AWAY_TURNS, FIRST_MS, TURN_MS, dotsOnline as G, type DotsOnline } from "./online";

const seats: Seat[] = ["a", "b", "c"].map((uid) => ({ uid, name: uid }));
let seed = 5;
const rng = () => { const [v, s] = nextRandom(seed); seed = s; return v; };
const ctx = (now: number, away: number[] = []): Ctx => ({ now, rng, away: new Set(away) });

/** Runs the next timer the way the host does. */
function tick(s: DotsOnline, now: number, away: number[] = []): [DotsOnline, number] {
  const t = G.timers(s, ctx(now, away)).sort((a, b) => a.at - b.at)[0];
  assert.ok(t, "something is scheduled");
  const at = Math.max(now, t.at);
  return [t.fire(s, ctx(at, away)) ?? s, at];
}
function playing(n = 3, dots = 4): [DotsOnline, number] {
  let s = G.start(seats.slice(0, n), { players: n, dots }, ctx(0));
  for (let i = 0; i < n; i++) {
    s = G.move(s, i, { t: "colour", c: COLOURS[i] }, ctx(0))!;
    s = G.move(s, i, { t: "ready", on: true }, ctx(0))!;
  }
  assert.equal(s.phase, "first");
  assert.equal(G.move(s, s.game!.turn, { t: "line", line: 0 }, ctx(1)), null, "no line while showing who starts");
  const [p, now] = tick(s, 0);
  assert.equal(now, FIRST_MS);
  assert.equal(p.deadline, now + TURN_MS);
  return [p, now];
}

test("a taken colour can't be picked, and Ready needs a colour", () => {
  let s = G.start(seats, { players: 3, dots: 5 }, ctx(0));
  assert.equal(s.size, 5);
  assert.equal(G.move(s, 0, { t: "ready", on: true }, ctx(0)), null);
  s = G.move(s, 0, { t: "colour", c: "red" }, ctx(0))!;
  assert.equal(G.move(s, 1, { t: "colour", c: "red" }, ctx(0)), null);
  s = G.move(s, 0, { t: "ready", on: true }, ctx(0))!;
  assert.equal(G.move(s, 0, { t: "colour", c: "blue" }, ctx(0)), null, "locked once ready");
  const [freed] = tick(s, 10, [0]);
  assert.deepEqual([freed.picks[0], freed.ready[0]], [null, false]);
});

test("the timer draws a line, and restarts for each one", () => {
  const [s, now] = playing();
  const seat = s.game!.turn;
  const [x, at] = tick(s, now);
  assert.equal(at, now + TURN_MS);
  assert.equal(x.game!.lines.filter((l) => l === seat).length, 1);
  assert.equal(x.deadline, at + TURN_MS);
  assert.deepEqual(x.awayTurns, [0, 0, 0], "only turns played while offline count");
});

test("someone away is removed after 5 turns, and coming back resets the count", () => {
  let [s, now] = playing(3, 9);
  while (s.awayTurns[1] < 2) [s, now] = tick(s, now, [1]);
  [s] = tick(s, now);
  assert.equal(s.awayTurns[1], 0);
  while (!s.game!.out[1]) { [s, now] = tick(s, now, [1]); assert.ok(s.awayTurns[1] <= AWAY_TURNS); }
  assert.equal(s.awayTurns[1], AWAY_TURNS);
  assert.notEqual(s.game!.turn, 1);
  assert.equal(G.move({ ...s, game: { ...s.game!, turn: 1 } }, 1, { t: "line", line: 999 }, ctx(now)), null);
});

test("the last player left wins", () => {
  let [s, now] = playing(2, 9);
  while (s.phase === "play") [s, now] = tick(s, now, [1]);
  assert.deepEqual(winners(s.game!), [0]);
  assert.ok(s.game!.lines.includes(null), "it ends early");
});

test("extra lines for someone away come quickly", () => {
  const [s, now] = playing(2);
  const g = { ...s.game!, taken: 1 };
  assert.equal(tick({ ...s, game: g }, now, [g.turn])[1], now + AWAY_LINE_MS);
});

test("Play again restarts with those who want it", () => {
  const [p, now] = playing();
  let s: DotsOnline = { ...p, phase: "over", deadline: null, game: { ...removePlayer(p.game!, 2), over: true } };
  s = G.move(s, 0, { t: "again", on: true }, ctx(now))!;
  assert.equal(G.timers(s, ctx(now)).length, 0, "one is not enough");
  s = G.move(s, 2, { t: "again", on: true }, ctx(now))!;
  [s] = tick(s, now);
  assert.equal(s.againAt, now + AGAIN_MS);
  const [r, at] = tick(s, now);
  assert.equal(at, now + AGAIN_MS);
  assert.deepEqual([r.phase, r.sat, r.game!.out], ["first", [false, true, false], [false, true, false]]);
  assert.notEqual(r.game!.turn, 1);
  assert.deepEqual(r.picks, p.picks);
  assert.equal(tick(s, now, [1])[0].phase, "first", "starts at once when everyone connected has chosen");
});

test("random games with people dropping in and out always finish", () => {
  for (let k = 0; k < 40; k++) {
    let [s, now] = playing(3, 4 + (k % 6));
    let away: number[] = [];
    for (let i = 0; s.phase !== "over"; i++) {
      assert.ok(i < 2000);
      if (rng() < 0.05) away = [0, 1, 2].filter(() => rng() < 0.3);
      [s, now] = tick(s, now, away);
      assert.ok(s.phase === "over" || !s.game!.out[s.game!.turn]);
    }
    assert.ok(winners(s.game!).length >= 1);
  }
});
