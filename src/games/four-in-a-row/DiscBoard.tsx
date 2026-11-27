"use client";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { COLS, ROWS, at, canDrop, type Board } from "./engine";

export const DISC = ["", "#FFB7C5", "#FFD98E"]; // player 1 pink, player 2 yellow

/** The 7x6 board: tap a column to drop a disc. The last disc falls in; a winning line pulses. */
export default function DiscBoard({ board, line, last, canPlay, onDrop }: {
  board: Board; line: [number, number][]; last: { row: number; col: number } | null; canPlay: boolean; onDrop: (col: number) => void;
}) {
  const winCells = new Set(line.map(([r, c]) => r * COLS + c));
  return (
      <div className="relative mx-auto rounded-[2rem] bg-lav-strong p-2.5 shadow-[0_8px_0_0_var(--lav-edge)]" data-sfx="off" style={{ width: "min(100%, 38rem, calc((100dvh - 16rem) * 7 / 6))", minWidth: "min(100%, 18rem)" }}>
        <div className="grid grid-cols-7 gap-1.5 overflow-hidden rounded-3xl" role="group" aria-label="Board: choose a column to drop a disc">
          {Array.from({ length: COLS }, (_, col) => {
            const open = canPlay && canDrop(board, col);
            return (
              <button
                key={col} type="button" disabled={!open} onClick={() => onDrop(col)}
                aria-label={`Drop a disc in column ${col + 1}${canDrop(board, col) ? "" : " (full)"}`}
                className={`group relative flex flex-col gap-1.5 rounded-2xl p-0.5 outline-offset-2 transition-colors disabled:cursor-default ${open ? "hover:bg-white/15 focus-visible:bg-white/15" : ""}`}
              >
                <ChevronDown size={18} strokeWidth={3} aria-hidden="true" className="pointer-events-none absolute -top-0.5 left-1/2 z-10 hidden -translate-x-1/2 text-white group-hover:block group-focus-visible:block" />
                {Array.from({ length: ROWS }, (_, i) => {
                  const row = ROWS - 1 - i; // draw the top row first
                  const p = at(board, row, col);
                  const isLast = last?.row === row && last?.col === col;
                  const win = winCells.has(row * COLS + col);
                  return (
                    <span key={row} className="relative block aspect-square overflow-hidden rounded-full bg-cream shadow-[inset_0_3px_0_rgba(41,38,56,0.22)]">
                      {p !== 0 && (
                        <motion.span
                          initial={isLast ? { y: `${-(ROWS - row) * 118}%` } : false} animate={{ y: 0 }}
                          transition={{ type: "spring", stiffness: 230, damping: 19, mass: 0.9 }}
                          className={`absolute inset-[7%] grid place-items-center rounded-full border-2 border-night ${win ? "ring-[3px] ring-white motion-safe:animate-pulse" : ""}`}
                          style={{ background: DISC[p] }} aria-label={p === 1 ? "Pink disc" : "Yellow disc"}
                        >
                          {/* a shape as well as a colour, so the players can be told apart without colour vision */}
                          <span className={`size-[38%] rounded-full border-2 border-night ${p === 1 ? "bg-night" : "bg-transparent"}`} />
                        </motion.span>
                      )}
                    </span>
                  );
                })}
              </button>
            );
          })}
        </div>
      </div>
  );
}
