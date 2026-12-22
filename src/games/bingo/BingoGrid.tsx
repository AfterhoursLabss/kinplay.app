"use client";
import { motion } from "framer-motion";
import { linesOf, type Grid } from "./engine";

/** Number size by grid size, so 8 x 8 stays readable on a phone. */
const TEXT: Record<number, string> = {
  5: "text-2xl sm:text-3xl", 6: "text-xl sm:text-3xl", 7: "text-lg sm:text-2xl", 8: "text-base sm:text-2xl",
};

/**
 * A player's grid. Struck numbers turn mint with a line through them, and each completed line is
 * drawn across the grid. `tappable` says which squares react right now.
 */
export default function BingoGrid({ size, grid, struck, lines = [], tappable, onTap, wrong = null, label }: {
  size: number; grid: Grid; struck?: ReadonlySet<number>; lines?: number[]; tappable: (square: number) => boolean;
  onTap: (square: number) => void; wrong?: { square: number; key: number } | null; label: string;
}) {
  const all = linesOf(size);
  const centre = (sq: number) => [(sq % size) + 0.5, Math.floor(sq / size) + 0.5];
  return (
    // An 8 x 8 grid uses the whole width of a phone; every grid is capped so the button below stays on screen.
    <div
      className={`${size === 8 ? "-mx-3 sm:mx-auto sm:w-full" : "mx-auto w-full"} sm:max-w-[max(24rem,calc(100dvh-28rem))] lg:max-w-[max(24rem,calc(100dvh-13rem))]`}
    >
      <div
        role="group" aria-label={label}
        className={`relative grid rounded-3xl border-2 border-line bg-card ${size === 8 ? "gap-1 p-1 sm:gap-2 sm:p-3" : size === 7 ? "gap-1 p-1.5 sm:gap-2 sm:p-3" : "gap-1.5 p-2 sm:gap-2 sm:p-3"}`}
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {grid.map((n, sq) => {
          const done = n > 0 && !!struck?.has(n);
          const can = tappable(sq);
          const shake = wrong?.square === sq;
          return (
            <motion.button
              key={shake ? `${sq}-${wrong.key}` : sq} type="button" aria-disabled={!can} data-square={sq}
              aria-label={n ? `${n}${done ? ", struck" : ""}` : `Empty square, row ${Math.floor(sq / size) + 1}, column ${(sq % size) + 1}`}
              onClick={() => { if (can) onTap(sq); }}
              animate={shake ? { x: [0, -5, 5, -3, 0] } : undefined} transition={{ duration: 0.25 }}
              className={`btn-3d grid aspect-square min-w-0 select-none place-items-center rounded-xl border-2 font-display font-extrabold tabular-nums touch-manipulation [--depth:3px] ${TEXT[size]} ${
                done ? "border-mint bg-mint text-night line-through decoration-2 [--edge:var(--mint-edge)]"
                : shake ? "border-pink bg-pink text-night [--edge:var(--pink-edge)]"
                : n ? "border-line bg-card text-ink [--edge:var(--line)]"
                : "border-dashed border-line bg-cream [--edge:transparent]"
              } ${can ? "cursor-pointer" : "!cursor-default"}`}
            >
              {n || ""}
            </motion.button>
          );
        })}
        {lines.length > 0 && (
          <svg viewBox={`0 0 ${size} ${size}`} className="pointer-events-none absolute inset-0 size-full p-1.5 sm:p-3" aria-hidden="true">
            {lines.map((i) => {
              const [[x1, y1], [x2, y2]] = [centre(all[i][0]), centre(all[i].at(-1)!)];
              return (
                <motion.line
                  key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-lav-strong" strokeWidth={0.09} strokeLinecap="round" opacity={0.75}
                  initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3 }}
                />
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
