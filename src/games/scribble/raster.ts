/**
 * The drawing itself. Everyone receives the same list of small text commands ("ops") and paints them
 * into the same 1000 x 750 grid of colour numbers with the code below, not with the browser's own
 * drawing, so strokes and fills come out identical on every phone, tablet and laptop. The canvas is
 * then only scaled to fit. No React and no DOM, so it is tested on its own.
 *
 * Ops: "p,<stroke>,<colour>,<size>,<points>" part of a pen or eraser stroke
 *      "f,<colour>,<point>"                  fill
 *      "u" undo, "c" clear
 * A point is 4 base-36 characters (x then y). A long stroke is sent as several "p" ops with the same number.
 */
export const W = 1000;
export const H = 750;
/** Pen radii, small to large. The eraser is twice as wide. */
export const RADII = [4, 10, 22] as const;
/** Colour 0 is the paper, which is what the eraser paints. 1 to 12 are the pens. */
export const PAPER = 0;
export const COLOURS = 12;
/** Kept in step with database.rules.json. */
export const MAX_OP = 600;
const MAX_POINTS = 140;

export type Point = readonly [x: number, y: number];
export type Op =
  | { t: "p"; stroke: string; colour: number; size: number; pts: Point[] }
  | { t: "f"; colour: number; at: Point }
  | { t: "u" }
  | { t: "c" };

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.round(n)));
export const toPoint = (x: number, y: number): Point => [clamp(x * W, W - 1), clamp(y * H, H - 1)];

const two = (n: number) => n.toString(36).padStart(2, "0");
const pack = (pts: readonly Point[]) => pts.map(([x, y]) => two(x) + two(y)).join("");
function unpack(s: string): Point[] | null {
  if (!s.length || s.length % 4 || !/^[0-9a-z]+$/.test(s)) return null;
  const pts: Point[] = [];
  for (let i = 0; i < s.length; i += 4) {
    const x = parseInt(s.slice(i, i + 2), 36), y = parseInt(s.slice(i + 2, i + 4), 36);
    if (x >= W || y >= H) return null;
    pts.push([x, y]);
  }
  return pts;
}

/** One or more ops for a stretch of a stroke. Each piece starts where the one before it ended. */
export function strokeOps(stroke: string, colour: number, size: number, pts: readonly Point[]): string[] {
  const out: string[] = [];
  for (let i = 0; i === 0 || i < pts.length - 1; i += MAX_POINTS - 1) out.push(`p,${stroke},${colour},${size},${pack(pts.slice(i, i + MAX_POINTS))}`);
  return out;
}
export const fillOp = (colour: number, at: Point) => `f,${colour},${pack([at])}`;

/** Reads an op. Anything malformed is null and is skipped, so a bad message can't break the canvas. */
export function parseOp(s: string): Op | null {
  if (s === "u" || s === "c") return { t: s };
  if (typeof s !== "string" || s.length > MAX_OP) return null;
  const f = s.split(",");
  const colour = Number(f[f[0] === "p" ? 2 : 1]);
  if (!Number.isInteger(colour) || colour < 0 || colour > COLOURS) return null;
  if (f[0] === "p" && f.length === 5) {
    const size = Number(f[3]), pts = unpack(f[4]);
    return pts && f[1] && Number.isInteger(size) && size >= 0 && size < RADII.length ? { t: "p", stroke: f[1], colour, size, pts } : null;
  }
  if (f[0] === "f" && f.length === 3) {
    const pts = unpack(f[2]);
    return pts?.length === 1 ? { t: "f", colour, at: pts[0] } : null;
  }
  return null;
}

/** The ops still on the page after undo and clear. A whole stroke is undone at once, and a clear can be undone. */
export function visibleOps(ops: readonly string[]): Op[] {
  const steps: Op[][] = [];
  for (const s of ops) {
    const op = parseOp(s);
    if (!op) continue;
    const last = steps[steps.length - 1]?.[0];
    if (op.t === "u") steps.pop();
    else if (op.t === "p" && last?.t === "p" && last.stroke === op.stroke) steps[steps.length - 1].push(op);
    else steps.push([op]);
  }
  const cleared = steps.map((x) => x[0].t).lastIndexOf("c");
  return steps.slice(cleared + 1).flat();
}
/** Whether there is anything to undo. */
export function canUndo(ops: readonly string[]): boolean {
  let n = 0, stroke = "";
  for (const s of ops) {
    const op = parseOp(s);
    if (!op) continue;
    if (op.t === "u") { n = Math.max(0, n - 1); stroke = ""; }
    else if (op.t !== "p") { n++; stroke = ""; }
    else if (op.stroke !== stroke) { n++; stroke = op.stroke; }
  }
  return n > 0;
}

/** Holds the pixels (one colour number each) and the area changed since the last `takeDirty`. */
export class Painter {
  readonly px = new Uint8Array(W * H);
  private applied: string[] = [];
  private x0 = 0; private y0 = 0; private x1 = W; private y1 = H;

  /** Brings the picture up to date with `ops`, painting only what is new when it can. */
  sync(ops: readonly string[]) {
    const n = this.applied.length;
    const tail = ops.slice(n);
    if (ops.length < n || this.applied.some((o, i) => o !== ops[i]) || tail.includes("u")) {
      this.px.fill(PAPER);
      this.mark(0, 0, W, H);
      visibleOps(ops).forEach((op) => this.paint(op));
    } else {
      for (const s of tail) { const op = parseOp(s); if (op) this.paint(op); }
    }
    this.applied = [...ops];
  }

  paint(op: Op) {
    if (op.t === "c") { this.px.fill(PAPER); this.mark(0, 0, W, H); }
    else if (op.t === "f") this.flood(op.at, op.colour);
    else if (op.t === "p") {
      const r = RADII[op.size] * (op.colour === PAPER ? 2 : 1);
      op.pts.forEach((p, i) => this.line(op.pts[Math.max(0, i - 1)], p, r, op.colour));
    }
  }

  /** The rectangle to redraw, or null if nothing changed. */
  takeDirty(): { x: number; y: number; w: number; h: number } | null {
    const d = this.x1 > this.x0 ? { x: this.x0, y: this.y0, w: this.x1 - this.x0, h: this.y1 - this.y0 } : null;
    this.x0 = W; this.y0 = H; this.x1 = 0; this.y1 = 0;
    return d;
  }

  private mark(x0: number, y0: number, x1: number, y1: number) {
    this.x0 = Math.min(this.x0, x0); this.y0 = Math.min(this.y0, y0);
    this.x1 = Math.max(this.x1, x1); this.y1 = Math.max(this.y1, y1);
  }

  /** A line with round ends: every pixel within `r` of the segment from `a` to `b`. */
  private line([ax, ay]: Point, [bx, by]: Point, r: number, colour: number) {
    const x0 = Math.max(0, Math.min(ax, bx) - r), x1 = Math.min(W - 1, Math.max(ax, bx) + r);
    const y0 = Math.max(0, Math.min(ay, by) - r), y1 = Math.min(H - 1, Math.max(ay, by) + r);
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy, r2 = r * r;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const k = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
        const ex = ax + k * dx - x, ey = ay + k * dy - y;
        if (ex * ex + ey * ey <= r2) this.px[y * W + x] = colour;
      }
    }
    this.mark(x0, y0, x1 + 1, y1 + 1);
  }

  private flood([sx, sy]: Point, colour: number) {
    const { px } = this, from = px[sy * W + sx];
    if (from === colour) return;
    const stack = [sy * W + sx];
    while (stack.length) {
      const i = stack.pop()!;
      if (px[i] !== from) continue;
      const row = i - (i % W);
      let l = i, r = i;
      while (l > row && px[l - 1] === from) l--;
      while (r < row + W - 1 && px[r + 1] === from) r++;
      px.fill(colour, l, r + 1);
      for (const next of [row - W, row + W]) {
        if (next < 0 || next >= px.length) continue;
        for (let x = l - row; x <= r - row; x++) {
          // Queue only the start of each run of matching pixels.
          if (px[next + x] === from && (x === l - row || px[next + x - 1] !== from)) stack.push(next + x);
        }
      }
      this.mark(l - row, row / W, r - row + 1, row / W + 1);
    }
  }
}
