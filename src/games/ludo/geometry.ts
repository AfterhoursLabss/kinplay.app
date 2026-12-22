/**
 * Where everything sits on the Ludo board, in board units (one square = 1, centre at 0,0, y down).
 * The four-sided board is the classic 15 x 15 cross. The six-sided board puts the same arms
 * round a hexagon, with the yards in the gaps between arms.
 */
import { ARM, HOME_LEN, TOKENS, YARD, finishPos, lastTrack, startSquare, type BoardKind } from "./engine";

export interface Pt { x: number; y: number }
const add = (a: Pt, b: Pt, k = 1): Pt => ({ x: a.x + b.x * k, y: a.y + b.y * k });

/** Arm k points left for k = 0 and goes clockwise from there. */
export function armFrame(b: BoardKind, arm: number) {
  const a = Math.PI + (arm * 2 * Math.PI) / b;
  const d = { x: Math.cos(a), y: Math.sin(a) };
  const n = { x: -d.y, y: d.x }; // the "in" column side (clockwise travel goes inward on it)
  const inner = 1.5 / Math.tan(Math.PI / b); // half the centre's width: 1.5 for a square, 2.6 for a hexagon
  return { d, n, inner, angle: a };
}

/** A square of an arm: `row` 0 is next to the centre, 5 the outer end; `col` -1 out, 0 middle, 1 in. */
export function cell(b: BoardKind, arm: number, row: number, col: number) {
  const { d, n, inner } = armFrame(b, arm);
  const at = (r: number, c: number) => add(add({ x: 0, y: 0 }, d, inner + r), n, c);
  return {
    centre: at(row + 0.5, col),
    corners: [at(row, col - 0.5), at(row + 1, col - 0.5), at(row + 1, col + 0.5), at(row, col + 0.5)],
  };
}

/** Arm, row and column of a global track square. */
export function trackCell(square: number) {
  const arm = Math.floor(square / ARM);
  const i = square % ARM;
  if (i < 6) return { arm, row: i, col: -1 };
  if (i === 6) return { arm, row: 5, col: 0 };
  return { arm, row: 12 - i, col: 1 };
}

/** Home column square k (0 = first after the track) of an arm. */
export const homeCell = (arm: number, k: number) => ({ arm, row: HOME_LEN - 1 - k, col: 0 });

/** The yard of an arm sits in the gap clockwise after it. */
export function yard(b: BoardKind, arm: number) {
  const { angle } = armFrame(b, arm);
  const bis = angle + Math.PI / b;
  const dir = { x: Math.cos(bis), y: Math.sin(bis) };
  if (b === 4) {
    const c = { x: Math.sign(Math.round(dir.x * 10)) * 4.5, y: Math.sign(Math.round(dir.y * 10)) * 4.5 };
    return { centre: c, size: 6, spot: 1.25, round: false };
  }
  // Hexagon vertex at radius 3, then out along the bisector until the circle touches both arms.
  return { centre: { x: dir.x * 8, y: dir.y * 8 }, size: 4.8, spot: 0.85, round: true };
}

/** The centre triangle of an arm (its home column leads into it). */
export function homeTriangle(b: BoardKind, arm: number): Pt[] {
  const { d, n, inner } = armFrame(b, arm);
  const mid = add({ x: 0, y: 0 }, d, inner);
  return [{ x: 0, y: 0 }, add(mid, n, -1.5), add(mid, n, 1.5)];
}

/** Where a token is drawn. Tokens in the yard and in the centre each have their own spot. */
export function tokenPoint(b: BoardKind, arm: number, pos: number, token: number): Pt {
  if (pos === YARD) {
    const y = yard(b, arm);
    const sx = token % 2 ? 1 : -1;
    const sy = token < 2 ? -1 : 1;
    return { x: y.centre.x + sx * y.spot, y: y.centre.y + sy * y.spot };
  }
  if (pos >= finishPos(b)) {
    const [o, p, q] = homeTriangle(b, arm);
    const c = { x: (o.x + p.x + q.x) / 3, y: (o.y + p.y + q.y) / 3 };
    const { n, d } = armFrame(b, arm);
    const off = [[-0.45, 0.1], [0.45, 0.1], [-0.15, -0.3], [0.15, 0.4]][token % TOKENS];
    return add(add(c, n, off[0] * (b === 4 ? 1 : 0.8)), d, off[1] * 0.6);
  }
  if (pos > lastTrack(b)) {
    const h = homeCell(arm, pos - lastTrack(b) - 1);
    return cell(b, h.arm, h.row, h.col).centre;
  }
  const t = trackCell((startSquare(b, arm) + pos) % (b * ARM));
  return cell(b, t.arm, t.row, t.col).centre;
}

/** The board's drawing box, with a little margin. */
export function bounds(b: BoardKind) {
  if (b === 4) return { x: -7.9, y: -7.9, w: 15.8, h: 15.8 };
  const pts: Pt[] = [];
  for (let a = 0; a < 6; a++) {
    pts.push(...cell(6, a, 5, -1).corners, ...cell(6, a, 5, 1).corners);
    const y = yard(6, a);
    pts.push(add(y.centre, { x: 1, y: 0 }, y.size / 2), add(y.centre, { x: -1, y: 0 }, y.size / 2), add(y.centre, { x: 0, y: 1 }, y.size / 2), add(y.centre, { x: 0, y: -1 }, y.size / 2));
  }
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const m = 0.45;
  const x = Math.min(...xs) - m;
  const y = Math.min(...ys) - m;
  return { x, y, w: Math.max(...xs) + m - x, h: Math.max(...ys) + m - y };
}

export const poly = (pts: Pt[]) => pts.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(" ");
