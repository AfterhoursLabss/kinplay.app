/** Slice the Fruit rules. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { HEIGHT, MODES, difficulty, endSwipe, newGame, resize, slice, step, type Game, type Item, type Mode } from "./engine";

const item = (kind: Item["kind"], x: number, y = 50, extra: Partial<Item> = {}): Item => ({ id: x * 100 + y, kind, x, y, vx: 0, vy: 0, r: 5, angle: 0, spin: 0, ...extra });
const table = (mode: Mode, items: Item[], extra: Partial<Game> = {}): Game => ({ ...newGame(mode, 100, 1), items, wait: 99, ...extra });
const across = (g: Game) => slice(g, 0, 50, 100, 50);
const run = (g: Game, seconds: number, each: (g: Game) => Game = (x) => x) => { for (let t = 0; t < seconds; t += 1 / 60) g = each(step(g, 1 / 60)); return g; };

test("a swipe cuts every fruit it crosses, for one point each", () => {
  const g = across(table("Classic", [item("apple", 20), item("lemon", 60, 54), item("plum", 80, 70)]));
  assert.deepEqual([g.score, g.items.map((i) => i.kind)], [2, ["plum"]]);
  assert.equal(endSwipe(g).score, 2, "two fruits are not a combo");
  assert.equal(slice(g, 10, 10, 10, 10), g, "a still finger cuts nothing");
});

test("three or more in one swipe pay as many points again", () => {
  const three = [item("apple", 20), item("lemon", 40), item("plum", 60)];
  assert.equal(endSwipe(across(table("Classic", three))).score, 6);
  assert.equal(endSwipe(across(table("Relaxed", [...three, item("peach", 80)]))).score, 8);
  const label = endSwipe({ ...newGame("Classic", 56, 1), swipe: { count: 3, idle: 0, x: 54, y: 2 } }).effects[0];
  assert.deepEqual([label.x, label.y], [36, 16], "the combo label stays on screen");
  // The same swipe may turn on the way.
  let g = slice(table("Classic", three), 0, 50, 45, 50);
  g = slice(g, 45, 50, 70, 50);
  assert.equal(endSwipe(g).score, 6);
  // Two swipes don't add up.
  g = endSwipe(slice(table("Classic", three), 0, 50, 45, 50));
  assert.equal(endSwipe(slice(g, 45, 50, 70, 50)).score, 3);
});

test("a finger left on the screen starts a new swipe after a gap", () => {
  let g = slice(table("Relaxed", [item("apple", 20), item("lemon", 40)]), 0, 50, 45, 50);
  g = run(g, 0.7);
  assert.equal(g.swipe, null);
  g = across({ ...g, items: [item("plum", 60)] });
  assert.equal(endSwipe(g).score, 3);
});

test("bombs: Classic ends, Timed loses 10 but never goes under zero", () => {
  const c = across(table("Classic", [item("bomb", 20), item("apple", 40)]));
  assert.deepEqual([c.over, c.why, c.score], [true, "bomb", 1]);
  assert.equal(across(c), c);
  assert.equal(across(table("Timed", [item("bomb", 20)], { score: 25 })).score, 15);
  const low = across(table("Timed", [item("bomb", 20)], { score: 4 }));
  assert.deepEqual([low.score, low.over], [0, false]);
});

test("misses count only in Classic, and the third ends it; a lost bomb is harmless", () => {
  const falling = (kind: Item["kind"]) => item(kind, 50, HEIGHT + 4, { vy: 30 });
  let g = table("Classic", [falling("apple"), falling("bomb")]);
  g = run(g, 0.2);
  assert.deepEqual([g.misses, g.over, g.items.length], [1, false, 0]);
  g = run({ ...g, items: [falling("plum"), falling("plum")] }, 0.2);
  assert.deepEqual([g.misses, g.over, g.why], [3, true, "misses"]);
  for (const m of ["Timed", "Relaxed"] as const) assert.equal(run(table(m, [falling("apple"), falling("apple"), falling("apple")]), 0.2).misses, 0);
});

test("fruit on its way up is not missed", () => {
  assert.equal(run(table("Classic", [item("apple", 50, HEIGHT + 6, { vy: -90 })]), 0.3).misses, 0);
});

test("Timed lasts 60 seconds and Relaxed 90; a combo in hand still counts", () => {
  for (const [m, s] of [["Timed", 60], ["Relaxed", 90]] as const) {
    assert.equal(run(newGame(m, 60, 3), s - 1).over, false);
    const g = run(newGame(m, 60, 3), s + 0.1);
    assert.deepEqual([g.over, g.why, g.left], [true, "time", 0]);
  }
  const g = across(table("Timed", [item("apple", 20), item("lemon", 40), item("plum", 60)], { left: 0.01 }));
  assert.equal(step(g, 0.02).score, 6);
});

test("it gets harder with the score, up to a limit", () => {
  for (const m of MODES) {
    let last = difficulty(m, 0);
    for (let s = 1; s < 1000; s++) {
      const d = difficulty(m, s);
      assert.ok(d.speed >= last.speed && d.group >= last.group && d.pause <= last.pause && d.bombs >= last.bombs);
      assert.ok(d.speed <= 1.45 && d.group <= 5 && d.pause >= 0.75 && d.bombs <= 0.26);
      if (m === "Relaxed") assert.equal(d.bombs, 0);
      last = d;
    }
  }
});

test("tossed fruit stays inside the screen and peaks where it can be reached", () => {
  for (const width of [45, 60, 170]) for (let seed = 0; seed < 25; seed++) {
    const top = new Map<number, number>(); let bombs = 0, fruit = 0;
    run({ ...newGame("Timed", width, seed), score: seed * 8 }, 25, (g) => {
      for (const i of g.items) {
        assert.ok(i.x >= i.r - 0.01 && i.x <= width - i.r + 0.01, `x ${i.x} of ${width}`);
        if (!top.has(i.id)) { if (i.kind === "bomb") bombs++; else fruit++; }
        top.set(i.id, Math.min(top.get(i.id) ?? 999, i.y));
      }
      return { ...g, score: seed * 8 };
    });
    assert.ok(fruit > bombs);
    assert.ok([...top.values()].filter((y) => y < HEIGHT).every((y) => y > 5), "never above the top edge");
  }
});

test("turning the phone keeps fruit on screen", () => {
  const g = resize(table("Classic", [item("apple", 90, 50, { vx: 10 })]), 50);
  assert.deepEqual([g.width, g.items[0].x, g.items[0].vx], [50, 45, 5]);
});
