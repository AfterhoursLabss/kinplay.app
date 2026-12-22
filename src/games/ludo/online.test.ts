/** Online Ludo rules: colour picks, the turn timer and away players. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Ctx, Seat } from "../../lib/online/types";
import { AWAY_TURNS, TURN_MS, ludoOnline as G, type LudoOnline } from "./online";

const seats: Seat[] = [{ uid: "a", name: "A" }, { uid: "b", name: "B" }, { uid: "c", name: "C" }];
const ctx = (now: number, away: number[] = [], r = 0.5): Ctx => ({ now, rng: () => r, away: new Set(away) });

function picked(): LudoOnline {
  let s = G.start(seats, { players: 3 }, ctx(0));
  s = G.move(s, 0, { t: "colour", c: "red" }, ctx(0))!;
  assert.equal(G.move(s, 1, { t: "colour", c: "red" }, ctx(0)), null, "a taken colour can't be picked");
  s = G.move(s, 1, { t: "colour", c: "blue" }, ctx(0))!;
  s = G.move(s, 2, { t: "colour", c: "green" }, ctx(0))!;
  s = G.move(s, 0, { t: "ready", on: true }, ctx(0))!;
  s = G.move(s, 1, { t: "ready", on: true }, ctx(0))!;
  assert.equal(s.phase, "pick");
  return G.move(s, 2, { t: "ready", on: true }, ctx(1000))!;
}

test("the game starts when everyone has a colour and is ready", () => {
  const s0 = G.start(seats, { players: 3 }, ctx(0));
  assert.equal(G.move(s0, 0, { t: "ready", on: true }, ctx(0)), null, "ready needs a colour");
  const s = picked();
  assert.equal(s.phase, "play");
  assert.deepEqual(s.game!.players.map((p) => p.colour), ["red", "blue", "green"]);
  assert.equal(s.deadline, 1000 + TURN_MS);
});

test("a player who leaves while picking frees their colour", () => {
  let s = G.start(seats, { players: 3 }, ctx(0));
  s = G.move(s, 1, { t: "colour", c: "blue" }, ctx(0))!;
  const t = G.timers(s, ctx(5, [1]));
  assert.equal(t.length, 1);
  s = t[0].fire(s, ctx(5, [1]))!;
  assert.equal(s.picks[1], null);
});

test("only the player whose turn it is can roll, and not mid-animation", () => {
  const s = picked();
  const turn = s.game!.turn;
  const other = (turn + 1) % 3;
  assert.equal(G.move(s, other, { t: "roll", key: s.key }, ctx(2000)), null);
  assert.equal(G.move(s, turn, { t: "roll", key: s.key - 1 }, ctx(2000)), null, "stale key");
  const r = G.move(s, turn, { t: "roll", key: s.key }, ctx(2000))!;
  assert.equal(r.log.at(-1)!.kind, "roll");
  assert.equal(G.move(r, r.game!.turn, { t: "roll", key: r.key }, ctx(2001)), null, "still animating");
});

test("time up: the game rolls for you", () => {
  const s = picked();
  const timer = G.timers(s, ctx(1000)).find((t) => t.at === s.deadline)!;
  const r = timer.fire(s, ctx(s.deadline!))!;
  assert.equal(r.log.at(-1)!.kind, "roll");
  assert.ok((r.log.at(-1) as { auto?: boolean }).auto);
});

test("an away player is removed after 5 turns played for them; coming back resets the count", () => {
  let s = picked();
  const away = s.game!.turn;
  let now = 1000;
  let guard = 0;
  let wasBack = false;
  while (!s.game!.players[away].out) {
    if (++guard > 500) assert.fail("never removed");
    const ts = G.timers(s, ctx(now, [away])).sort((a, b) => a.at - b.at);
    const t = ts[0];
    now = Math.max(now, t.at);
    s = t.fire(s, ctx(now, [away], (guard * 0.37) % 1)) ?? s;
    if (s.awayTurns[away] === 2 && !wasBack) {
      // They come back for a moment: the count starts again.
      const back = G.timers(s, ctx(now)).find((x) => x.at === now)!;
      s = back.fire(s, ctx(now))!;
      assert.equal(s.awayTurns[away], 0);
      wasBack = true;
    }
  }
  assert.ok(wasBack);
  assert.ok(s.awayTurns[away] >= AWAY_TURNS);
  assert.equal(s.log.at(-1)!.kind, "left");
  assert.ok(s.game!.players[away].tokens.every((t) => t === -1));
});
