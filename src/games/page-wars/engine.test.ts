/** Rules tests for Page Wars. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickTarget } from "./ai";
import { BOOK } from "./handbook";
import { ARMED, MAGAZINE, applyPage, characterOf, chooseTarget, flip, isGameOver, newGame, pickPage, sideOf, type GameState, type Side } from "./engine";

/** A page ending in `digit` (the engine only cares about the last digit). */
const pageFor = (digit: number) => 20 + digit;
/** Make `side` hit its own `digit` n times, with the other side wasting turns in between. */
function build(s: GameState, side: Side, digit: number, n: number) {
  for (let i = 0; i < n; i++) {
    if (s.turn !== side) s = applyPage(s, pageFor(side === "odd" ? 1 : 0)); // the opponent lands on one of our digits: wasted
    s = applyPage(s, pageFor(digit));
    if (s.phase === "choosing-target") return s;
  }
  return s;
}

test("digit ownership: 0 is Even, odd digits are Odd", () => {
  assert.equal(sideOf(0), "even");
  for (const d of [2, 4, 6, 8]) assert.equal(sideOf(d), "even");
  for (const d of [1, 3, 5, 7, 9]) assert.equal(sideOf(d), "odd");
  const s = newGame(1);
  assert.equal(s.characters.length, 10);
  assert.deepEqual(s.characters.filter((c) => c.owner === "odd").map((c) => c.digit), [1, 3, 5, 7, 9]);
  assert.deepEqual(s.characters.filter((c) => c.owner === "even").map((c) => c.digit), [0, 2, 4, 6, 8]);
});

test("stages advance one at a time in order and stop at armed", () => {
  let s = newGame(1);
  const kinds: string[] = [];
  for (let i = 1; i <= 6; i++) {
    s = applyPage(s, pageFor(7)); // Odd's 7
    kinds.push(s.log.at(-1)!.kind);
    assert.equal(characterOf(s, 7)!.stage, i);
    s = applyPage(s, pageFor(3)); // Even lands on Odd's 3: wasted
  }
  assert.deepEqual(kinds, ["build", "build", "build", "build", "build", "armed"]);
  assert.equal(characterOf(s, 7)!.stage, ARMED);
  // The next 7 loads a bullet, not another stage.
  s = applyPage(s, pageFor(7));
  assert.equal(s.phase, "idle");
  assert.equal(characterOf(s, 7)!.stage, ARMED);
  assert.equal(characterOf(s, 7)!.ammo, 1);
});

test("a gun loads 3 bullets before it fires, fires 3, then must reload", () => {
  let s = build(newGame(1), "odd", 7, 6);
  const hit = () => { if (s.turn !== "odd") s = applyPage(s, pageFor(1)); s = applyPage(s, pageFor(7)); };
  const loads: string[] = [];
  for (let i = 1; i <= MAGAZINE; i++) {
    hit();
    const r = s.log.at(-1)!;
    loads.push(r.kind);
    assert.equal(s.phase, "idle");
    assert.equal(r.kind === "load" && r.ammo, i);
  }
  assert.deepEqual(loads, ["load", "load", "load"]);
  assert.equal(characterOf(s, 7)!.ready, true);
  for (const [i, target] of [0, 2, 4].entries()) {
    hit();
    const r = s.log.at(-1)!;
    assert.equal(s.phase, "choosing-target");
    assert.equal(r.kind === "shoot" && r.left, MAGAZINE - 1 - i);
    s = chooseTarget(s, target);
  }
  // Empty: the next hit loads again.
  assert.equal(characterOf(s, 7)!.ammo, 0);
  assert.equal(characterOf(s, 7)!.ready, false);
  hit();
  assert.equal(s.log.at(-1)!.kind, "load");
  assert.equal(characterOf(s, 7)!.kills, 3);
});

test("the opponent's digit wastes the turn and changes nothing else", () => {
  const s = newGame(1);
  const next = applyPage(s, pageFor(4)); // Odd flips an Even digit
  assert.deepEqual(next.characters, s.characters);
  assert.equal(next.turn, "even");
  assert.deepEqual(next.log.at(-1), { kind: "wasted", side: "odd", page: 24, digit: 4, reason: "theirs" });
});

test("shooting takes down exactly one living enemy; dead characters cannot act", () => {
  let s = build(newGame(1), "odd", 1, 6 + MAGAZINE);
  s = applyPage(s.turn === "odd" ? s : applyPage(s, pageFor(1)), pageFor(1));
  assert.equal(s.phase, "choosing-target");
  assert.throws(() => chooseTarget(s, 3), /other side/);
  const before = s.characters.filter((c) => c.alive).length;
  s = chooseTarget(s, 4);
  assert.equal(s.characters.filter((c) => c.alive).length, before - 1);
  assert.equal(characterOf(s, 4)!.alive, false);
  assert.equal(characterOf(s, 1)!.kills, 1);
  assert.equal(s.log.at(-1)!.kind, "shoot");
  assert.equal((s.log.at(-1) as { target?: number }).target, 4);
  // Even lands on its dead 4: wasted, still dead, stage unchanged.
  assert.equal(s.turn, "even");
  const stage = characterOf(s, 4)!.stage;
  s = applyPage(s, pageFor(4));
  assert.equal(s.log.at(-1)!.kind, "dead-character");
  assert.equal(characterOf(s, 4)!.alive, false);
  assert.equal(characterOf(s, 4)!.stage, stage);
  // A dead character cannot be shot again (the 1 still has 2 bullets).
  s = applyPage(s, pageFor(1));
  assert.throws(() => chooseTarget(s, 4), /already down/);
});

test("win when all five enemies are down", () => {
  let s = build(newGame(1), "odd", 9, 6);
  for (const target of [0, 2, 4, 6, 8]) {
    do {
      if (s.turn !== "odd") s = applyPage(s, pageFor(1));
      s = applyPage(s, pageFor(9));
    } while (s.phase === "idle"); // loading
    assert.equal(s.phase, "choosing-target");
    s = chooseTarget(s, target);
  }
  assert.equal(s.phase, "game-over");
  assert.equal(s.winner, "odd");
  assert.ok(isGameOver(s));
  assert.throws(() => flip(s), /over/);
});

test("house rule: quick game has 3 characters each and other digits are unused", () => {
  let s = newGame(1, { quick: true, bonusTurn: false });
  assert.deepEqual(s.characters.map((c) => c.digit), [1, 3, 5, 0, 2, 4]);
  s = applyPage(s, pageFor(7));
  assert.deepEqual(s.log.at(-1), { kind: "wasted", side: "odd", page: 27, digit: 7, reason: "unused" });
  s = applyPage(s, pageFor(6));
  assert.equal(s.log.at(-1)!.kind, "wasted");
  // Three takedowns win a quick game.
  s = build(s, "odd", 5, 6 + MAGAZINE);
  for (const t of [0, 2, 4]) {
    if (s.turn !== "odd") s = applyPage(s, pageFor(1));
    s = applyPage(s, pageFor(5));
    s = chooseTarget(s, t);
  }
  assert.equal(s.winner, "odd");
});

test("house rule: bonus turn only after a takedown", () => {
  let s = newGame(1, { quick: false, bonusTurn: true });
  s = applyPage(s, pageFor(3));
  assert.equal(s.turn, "even", "drawing a part passes the turn");
  // Arm and load Odd's 1, then shoot: with the rule on, Odd flips again.
  s = build(s, "odd", 1, 6 + MAGAZINE);
  assert.equal(s.log.at(-1)!.kind, "load");
  assert.equal(s.turn, "even", "loading a bullet passes the turn");
  s = applyPage(s, pageFor(1)); // Even wastes a turn on Odd's 1
  s = applyPage(s, pageFor(1));
  assert.equal(s.phase, "choosing-target");
  s = chooseTarget(s, 0);
  assert.equal(s.turn, "odd", "a takedown keeps the turn");
  // Without the rule the turn always passes after a shot.
  let plain = build(newGame(1), "odd", 1, 6 + MAGAZINE);
  if (plain.turn !== "odd") plain = applyPage(plain, pageFor(1));
  plain = chooseTarget(applyPage(plain, pageFor(1)), 0);
  assert.equal(plain.turn, "even");
});

test("each side reads its own page: Even the left (even), Odd the right (odd)", () => {
  let s = newGame(3);
  for (let i = 0; i < 400 && s.phase === "idle"; i++) {
    const side = s.turn;
    s = flip(s);
    assert.equal(sideOf(s.page! % 10), side, `page ${s.page} for ${side}`);
    if (s.phase === "choosing-target") s = chooseTarget(s, s.characters.find((c) => c.owner !== s.turn && c.alive)!.digit);
  }
});

test("pure: no input state is mutated", () => {
  const s = newGame(5);
  const snap = JSON.stringify(s);
  flip(s); applyPage(s, 31);
  assert.equal(JSON.stringify(s), snap);
});

test("rejects bad input", () => {
  const s = newGame(1);
  assert.throws(() => applyPage(s, 1));
  assert.throws(() => applyPage(s, 241));
  assert.throws(() => chooseTarget(s, 2), /Nobody is shooting/);
});

test("fairness: each of a side's five digits comes up 20% of the time", () => {
  for (const side of ["odd", "even"] as const) {
    let seed = 12345;
    const counts = Array(10).fill(0);
    for (let i = 0; i < 100_000; i++) {
      const [page, next] = pickPage(seed, side);
      seed = next;
      assert.ok(page >= 2 && page <= 240);
      assert.equal(sideOf(page % 10), side);
      counts[page % 10]++;
    }
    for (const d of side === "odd" ? [1, 3, 5, 7, 9] : [0, 2, 4, 6, 8]) assert.ok(Math.abs(counts[d] / 100_000 - 0.2) < 0.005, `digit ${d}: ${counts[d] / 100_000}`);
  }
});

test("same seed, same game (replayable)", () => {
  const run = () => { let s = newGame(99); const pages: number[] = []; for (let i = 0; i < 30 && s.phase === "idle"; i++) { s = flip(s); pages.push(s.page!); } return pages; };
  assert.deepEqual(run(), run());
});

test("AI: Normal shoots armed enemies first, then the most drawn; Easy picks any living one", () => {
  let s = newGame(1);
  s = { ...s, turn: "odd", characters: s.characters.map((c) => (c.digit === 6 ? { ...c, stage: 6 } : c.digit === 2 ? { ...c, stage: 4 } : c.digit === 8 ? { ...c, alive: false, stage: 6 } : c)) };
  assert.equal(pickTarget(s, "Normal", Math.random), 6);
  // A loaded gun is worse than one still loading.
  const loaded = { ...s, characters: s.characters.map((c) => (c.digit === 0 ? { ...c, stage: 6 as const, ammo: 1, ready: true } : c.digit === 6 ? { ...c, ammo: 2 } : c)) };
  assert.equal(pickTarget(loaded, "Normal", Math.random), 0);
  s = { ...s, characters: s.characters.map((c) => (c.digit === 6 ? { ...c, alive: false } : c)) };
  assert.equal(pickTarget(s, "Normal", Math.random), 2);
  for (let i = 0; i < 50; i++) assert.ok([0, 2, 4].includes(pickTarget(s, "Easy", Math.random)));
});

test("simulation: random games always end with a winner and keep invariants", () => {
  let rs = 7;
  const rng = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; };
  for (let g = 0; g < 400; g++) {
    let s = newGame(g * 31 + 1, { quick: g % 3 === 0, bonusTurn: g % 2 === 0 }, g % 2 ? "odd" : "even");
    let guard = 0;
    while (s.phase !== "game-over") {
      s = s.phase === "choosing-target" ? chooseTarget(s, pickTarget(s, g % 2 ? "Easy" : "Normal", rng)) : flip(s);
      for (const c of s.characters) {
        assert.ok(c.stage >= 0 && c.stage <= 6);
        assert.ok((c.ammo ?? 0) >= 0 && (c.ammo ?? 0) <= MAGAZINE);
        if (c.stage < 6) assert.equal(c.ammo, 0);
      }
      assert.ok(++guard < 5000, "game too long");
    }
    assert.ok(s.winner === "odd" || s.winner === "even");
    const loser = s.winner === "odd" ? "even" : "odd";
    assert.ok(s.characters.filter((c) => c.owner === loser).every((c) => !c.alive));
    assert.ok(s.characters.some((c) => c.owner === s.winner && c.alive));
  }
});

test("the book has every page from 1 to 240, each with a title and some text", () => {
  assert.equal(BOOK.length, 240);
  BOOK.forEach((p, i) => {
    assert.equal(p.number, i + 1);
    assert.ok(p.title && p.title.length > 0, `page ${p.number} has a title`);
    assert.ok(p.template === "stats" || (p.body && p.body.length > 0), `page ${p.number} has text`);
  });
});

test("game length: typical full games (for the book's odds page)", () => {
  const lengths: number[] = [];
  for (let g = 0; g < 2000; g++) {
    let s = newGame(g * 7919 + 3);
    while (s.phase !== "game-over") s = s.phase === "choosing-target" ? chooseTarget(s, pickTarget(s, "Normal", Math.random)) : flip(s);
    lengths.push(s.flips);
  }
  lengths.sort((a, b) => a - b);
  const q = (f: number) => lengths[Math.floor(f * lengths.length)];
  console.log(`flips per game: 10% ${q(0.1)}, median ${q(0.5)}, 90% ${q(0.9)}, min ${lengths[0]}`);
});
