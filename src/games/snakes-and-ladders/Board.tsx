import { LADDERS, LAST, SIZE, SNAKES, squareToCell } from "./engine";

export const TOKEN_COLORS = ["#FFB7C5", "#A8D8C8", "#FFD98E", "#C9C1FB"];
const SNAKE_COLORS = ["#FFB7C5", "#A8D8C8", "#FFD98E", "#C9C1FB", "#FFCBA4"];
const INK = "#292638";

/** Centre of a square in the board's 0-100 coordinate space (y grows downwards). */
export const centre = (n: number) => {
  const { row, col } = squareToCell(n);
  return { x: col * (100 / SIZE) + 100 / SIZE / 2, y: (SIZE - 1 - row) * (100 / SIZE) + 100 / SIZE / 2 };
};

/** The number written in the cell at visual row `r` (0 = top) and column `c`. */
export const numberAt = (r: number, c: number) => {
  const row = SIZE - 1 - r;
  return row % 2 === 0 ? row * SIZE + c + 1 : row * SIZE + (SIZE - 1 - c) + 1;
};

function snakePath(a: { x: number; y: number }, b: { x: number; y: number }, bend: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const off = Math.min(13, len * 0.3) * bend;
  const c1 = { x: a.x + dx * 0.25 + nx * off, y: a.y + dy * 0.25 + ny * off };
  const c2 = { x: a.x + dx * 0.75 - nx * off, y: a.y + dy * 0.75 - ny * off };
  return `M${a.x} ${a.y} C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}`;
}

/** The ladders and snakes, drawn over the numbered grid. Decorative: the rules live in the engine. */
export function Overlay() {
  return (
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
      {Object.entries(LADDERS).map(([from, to]) => {
        const a = centre(+from);
        const b = centre(to);
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const ux = (b.x - a.x) / len;
        const uy = (b.y - a.y) / len;
        const nx = -uy * 1.25;
        const ny = ux * 1.25;
        const rungs = Math.max(2, Math.floor(len / 3.6));
        return (
          <g key={from} strokeLinecap="round">
            {[1, -1].map((s) => (
              <line key={s} x1={a.x + nx * s} y1={a.y + ny * s} x2={b.x + nx * s} y2={b.y + ny * s} className="stroke-ink" strokeWidth="1.4" />
            ))}
            {Array.from({ length: rungs }, (_, k) => {
              const t = ((k + 0.5) / rungs) * len;
              const px = a.x + ux * t;
              const py = a.y + uy * t;
              return <line key={k} x1={px + nx} y1={py + ny} x2={px - nx} y2={py - ny} className="stroke-ink" strokeWidth="1.1" />;
            })}
            {[1, -1].map((s) => (
              <line key={`c${s}`} x1={a.x + nx * s} y1={a.y + ny * s} x2={b.x + nx * s} y2={b.y + ny * s} stroke="#FFCBA4" strokeWidth="0.7" />
            ))}
          </g>
        );
      })}
      {Object.entries(SNAKES).map(([head, tail], i) => {
        const a = centre(+head);
        const b = centre(tail);
        const d = snakePath(a, b, i % 2 === 0 ? 1 : -1);
        const colour = SNAKE_COLORS[i % SNAKE_COLORS.length];
        return (
          <g key={head} strokeLinecap="round" fill="none">
            <path d={d} stroke={INK} strokeWidth="3.1" />
            <path d={d} stroke={colour} strokeWidth="2" />
            <path d={d} stroke={INK} strokeWidth="0.45" strokeDasharray="0.1 3.4" opacity="0.45" />
            <circle cx={a.x} cy={a.y} r="2.3" fill={colour} stroke={INK} strokeWidth="0.7" />
            <circle cx={a.x - 0.9} cy={a.y - 0.7} r="0.65" fill="#fff" stroke="none" />
            <circle cx={a.x + 0.9} cy={a.y - 0.7} r="0.65" fill="#fff" stroke="none" />
            <circle cx={a.x - 0.9} cy={a.y - 0.7} r="0.3" fill={INK} stroke="none" />
            <circle cx={a.x + 0.9} cy={a.y - 0.7} r="0.3" fill={INK} stroke="none" />
            <circle cx={b.x} cy={b.y} r="1.1" fill={colour} stroke={INK} strokeWidth="0.6" />
          </g>
        );
      })}
    </svg>
  );
}

/** The coloured squares of the board (numbers are drawn separately, on top of the snakes). */
export function Grid() {
  return (
    <div className="absolute inset-0 grid grid-cols-10 grid-rows-10" aria-hidden="true">
      {Array.from({ length: LAST }, (_, i) => {
        const r = Math.floor(i / SIZE);
        const c = i % SIZE;
        const n = numberAt(r, c);
        const tint = n in LADDERS ? "bg-mint-soft" : n in SNAKES ? "bg-pink-soft" : n === LAST ? "bg-sun-soft" : (r + c) % 2 ? "bg-lav-soft/50" : "bg-card";
        return <div key={n} className={`border-[0.5px] border-line/70 ${tint}`} />;
      })}
    </div>
  );
}

/** Square numbers, above the snakes and ladders so they stay readable. */
export function Numbers() {
  return (
    <div className="pointer-events-none absolute inset-0 grid grid-cols-10 grid-rows-10" aria-hidden="true">
      {Array.from({ length: LAST }, (_, i) => {
        const n = numberAt(Math.floor(i / SIZE), i % SIZE);
        return (
          <span
            key={n} className={`${n === LAST ? "pl-[20%]" : "pl-[12%]"} pt-[8%] text-[clamp(7px,2.4vw,10px)] font-extrabold leading-none text-ink/70`}
            style={{ paintOrder: "stroke", WebkitTextStroke: "2.2px var(--card)" }}
          >
            {n}
          </span>
        );
      })}
    </div>
  );
}

const OFFSETS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-2.4, 0], [2.4, 0]],
  3: [[-2.4, -2.2], [2.4, -2.2], [0, 2.4]],
  4: [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]],
};

/** The board with every token on it. Tokens that share a square spread out so all stay visible. */
export function TokenBoard({ display, current, moveMs }: { display: number[]; current: number; moveMs: number }) {
  const tokens = display.map((sq, i) => {
    if (sq === 0) return null;
    const mates = display.map((s, j) => (s === sq ? j : -1)).filter((j) => j >= 0);
    const [dx, dy] = OFFSETS[mates.length][mates.indexOf(i)];
    const c = centre(sq);
    return { i, left: c.x + dx, top: c.y + dy };
  });
  return (
    <div
      className="relative mx-auto aspect-square overflow-hidden rounded-3xl border-2 border-line shadow-[0_6px_0_0_var(--line)]" data-sfx="off"
      style={{ width: "min(100%, 42rem, calc(100dvh - 27rem))", minWidth: "min(100%, 20rem)" }}
    >
      <Grid />
      <Overlay />
      <Numbers />
      {tokens.map((t) => t && (
        <div
          key={t.i} aria-hidden="true"
          className={`absolute grid aspect-square w-[5%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-night text-[clamp(6px,1.9vw,9px)] font-extrabold text-night ${t.i === current ? "ring-2 ring-ink ring-offset-1 ring-offset-transparent" : ""}`}
          style={{ left: `${t.left}%`, top: `${t.top}%`, background: TOKEN_COLORS[t.i], transition: `left ${moveMs}ms ease-out, top ${moveMs}ms ease-out` }}
        >
          {t.i + 1}
        </div>
      ))}
    </div>
  );
}
