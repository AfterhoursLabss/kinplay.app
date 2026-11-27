"use client";
import { motion } from "framer-motion";
import type { Board, Mark } from "./engine";
import MarkIcon from "./MarkIcon";

/** The 3x3 board with a hover preview of `turn` and the winning line drawn over it. */
export default function BoardGrid({ board, line, turn, canPlay, onPlay }: {
  board: Board; line: readonly number[]; turn: Mark; canPlay: boolean; onPlay: (i: number) => void;
}) {
  // Centre of a cell in the 0-100 space of the winning-line overlay.
  const at = (i: number) => ({ x: [16, 50, 84][i % 3], y: [16, 50, 84][Math.floor(i / 3)] });
  const from = line.length ? at(line[0]) : null;
  const to = line.length ? at(line[2]) : null;
  return (
    <div className="relative mx-auto" data-sfx="off" style={{ width: "min(100%, 30rem, calc(100dvh - 21rem))", minWidth: "min(100%, 16rem)" }}>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Board. Choose a square, or press keys 1 to 9.">
        {board.map((cell, i) => {
          const open = canPlay && cell === null;
          return (
            <button
              key={i} type="button" disabled={!open} onClick={() => onPlay(i)}
              aria-label={`Square ${i + 1}: ${cell ?? "empty"}`}
              className={`group relative grid aspect-square place-items-center rounded-2xl border-2 bg-card shadow-[0_4px_0_0_var(--line)] outline-offset-2 transition-colors disabled:cursor-default ${
                line.includes(i) ? "border-lav-strong bg-lav-soft" : "border-line"
              } ${open ? "hover:bg-lav-soft focus-visible:bg-lav-soft" : ""}`}
            >
              {cell ? (
                <MarkIcon kind={cell} draw className="size-[72%]" />
              ) : open ? (
                <MarkIcon kind={turn} className="size-[72%] opacity-0 transition-opacity group-hover:opacity-25 group-focus-visible:opacity-25" />
              ) : null}
            </button>
          );
        })}
      </div>
      {from && to && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
          <motion.line
            x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeWidth="4.5" strokeLinecap="round" className="stroke-ink"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.25, ease: "easeOut" }}
          />
        </svg>
      )}
    </div>
  );
}
