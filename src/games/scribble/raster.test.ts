/** The drawing: op format, undo and clear, fill, and that every device ends up with the same picture. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextRandom } from "../../lib/prng";
import { COLOURS, H, MAX_OP, Painter, W, canUndo, fillOp, parseOp, strokeOps, toPoint, visibleOps, type Point } from "./raster";

const at = (p: Painter, x: number, y: number) => p.px[y * W + x];
const painted = (ops: string[]) => { const p = new Painter(); p.sync(ops); return p; };
const box: Point[] = [[200, 200], [600, 200], [600, 500], [200, 500], [200, 200]];

test("points survive the trip and stay on the page", () => {
  assert.deepEqual(toPoint(0, 0), [0, 0]);
  assert.deepEqual(toPoint(1.4, 2), [W - 1, H - 1]);
  assert.deepEqual(parseOp(strokeOps("a", 5, 2, box)[0]), { t: "p", stroke: "a", colour: 5, size: 2, pts: box });
});

test("a long stroke is split into pieces that join up and fit the database limit", () => {
  const pts: Point[] = Array.from({ length: 500 }, (_, i) => [i, (i * 7) % H]);
  const ops = strokeOps("zz", 12, 1, pts);
  assert.ok(ops.length > 1 && ops.every((o) => o.length <= MAX_OP));
  const parts = ops.map((o) => { const p = parseOp(o); assert.ok(p?.t === "p"); return p.pts; });
  parts.slice(1).forEach((p, i) => assert.deepEqual(p[0], parts[i].at(-1)));
  assert.deepEqual([...parts[0], ...parts.slice(1).flatMap((p) => p.slice(1))], pts);
});

test("malformed ops are ignored", () => {
  for (const bad of ["", "x", "p,1,1,1,", "p,1,99,1,0000", "p,1,1,7,0000", "p,1,1,1,000", "p,1,1,1,zzzz", "f,1,", "f,1,00000000", "f,-1,0000", "p,1,1,1,<b>!", "u".repeat(700)]) {
    assert.equal(parseOp(bad), null, bad);
  }
  assert.ok(painted(["nope", "p,1,1"]).px.every((c) => c === 0));
});

test("fill stops at a line, and the eraser opens a gap", () => {
  const p = painted([...strokeOps("0", 1, 0, box), fillOp(5, [400, 300])]);
  assert.deepEqual([at(p, 400, 300), at(p, 210, 210), at(p, 200, 300), at(p, 50, 50), at(p, 700, 600)], [5, 5, 1, 0, 0]);
  const open = painted([...strokeOps("0", 1, 0, box), ...strokeOps("1", 0, 1, [[600, 350]]), fillOp(5, [400, 300])]);
  assert.deepEqual([at(open, 50, 50), at(open, 999, 749)], [5, 5]);
});

test("undo removes a whole stroke, brings back what clear removed, and is harmless when empty", () => {
  const long = Array.from({ length: 300 }, (_, i): Point => [i * 3, 100]);
  const a = strokeOps("0", 1, 1, long), b = strokeOps("5", 2, 1, [[500, 600]]);
  assert.deepEqual(visibleOps([...a, ...b, "u", "u"]), []);
  assert.equal(visibleOps([...a, ...b, "u"]).length, a.length);
  assert.deepEqual(visibleOps([...a, "c"]), []);
  assert.equal(visibleOps([...a, "c", "u"]).length, a.length);
  assert.equal(visibleOps(["u", "u", ...b]).length, 1);
  assert.deepEqual([canUndo([]), canUndo(a), canUndo([...a, "u"]), canUndo([...a, "c"]), canUndo(["u", ...b])], [false, true, false, true, true]);
});

test("drawing live, joining late and replaying all give exactly the same picture", () => {
  let seed = 4;
  const rnd = (n: number) => { const [v, s] = nextRandom(seed); seed = s; return Math.floor(v * n); };
  const live = new Painter(), ops: string[] = [];
  for (let i = 0; i < 160; i++) {
    const k = rnd(20);
    if (k < 13) {
      const pts: Point[] = [[rnd(W), rnd(H)]];
      for (let j = 0; j < 6; j++) pts.push([Math.min(W - 1, Math.max(0, pts[j][0] + rnd(160) - 80)), Math.min(H - 1, Math.max(0, pts[j][1] + rnd(160) - 80))]);
      const op = strokeOps(i.toString(36), rnd(COLOURS + 1), rnd(3), pts);
      // The drawer paints each segment as the finger moves, before the op comes back.
      const o = parseOp(op[0]);
      if (o?.t === "p") for (let j = 1; j < pts.length; j++) live.paint({ ...o, pts: [pts[j - 1], pts[j]] });
      ops.push(...op);
    } else ops.push(k < 16 ? fillOp(rnd(COLOURS + 1), [rnd(W), rnd(H)]) : k < 19 ? "u" : "c");
    live.sync(ops);
  }
  assert.deepEqual(Buffer.compare(Buffer.from(live.px), Buffer.from(painted(ops).px)), 0);
  assert.ok(live.px.some((c) => c > 0));
});

test("only the changed area is redrawn", () => {
  const p = new Painter();
  assert.deepEqual(p.takeDirty(), { x: 0, y: 0, w: W, h: H });
  assert.equal(p.takeDirty(), null);
  p.sync(strokeOps("0", 1, 1, [[100, 100], [120, 100]]));
  assert.deepEqual(p.takeDirty(), { x: 90, y: 90, w: 41, h: 21 });
});
