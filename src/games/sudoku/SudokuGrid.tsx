"use client";
import { PEERS } from "./solver";
import { isWrong, type Sudoku } from "./engine";

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** A wrong number shown for a moment and not kept (Easy). */
export interface Rejected { i: number; d: number }

/**
 * The 9 by 9 grid. The selected cell lights up its row, column and box, and every matching number.
 * Text is sized in `cqw`, hundredths of the grid's width, so it fills the cells at every screen size.
 */
export default function SudokuGrid({ game, selected, rejected, onSelect }: { game: Sudoku; selected: number | null; rejected: Rejected | null; onSelect: (i: number) => void }) {
  const near = new Set(selected === null ? [] : PEERS[selected]), same = selected === null ? 0 : game.values[selected];
  return (
    <div role="group" aria-label="Sudoku grid" className="@container grid aspect-square w-full grid-cols-9 grid-rows-9 overflow-hidden rounded-2xl border-[3px] border-ink bg-card">
      {game.values.map((value, i) => {
        const r = Math.floor(i / 9), c = i % 9, given = !!game.givens[i], away = rejected?.i === i, v = away ? rejected.d : value, wrong = away || isWrong(game, i), notes = DIGITS.filter((d) => game.notes[i] & (1 << (d - 1)));
        const tone = i === selected && !away ? "bg-lav-strong text-white" : wrong ? "bg-pink-soft text-suit-red" : v && v === same ? "bg-sun text-night" : near.has(i) ? "bg-lav-soft" : "";
        return (
          <button
            key={i} type="button" onClick={() => onSelect(i)} aria-pressed={i === selected}
            aria-label={`Row ${r + 1}, column ${c + 1}: ${v ? `${v}${given ? ", fixed" : wrong ? ", wrong" : ""}` : notes.length ? `notes ${notes.join(" ")}` : "empty"}`}
            className={`relative grid min-h-0 min-w-0 place-items-center font-display text-[7.6cqw] leading-none ${tone} ${given ? "font-extrabold" : "font-semibold"} ${!tone || tone === "bg-lav-soft" ? (given ? "text-ink" : "text-lav-text") : ""} ${
              c === 8 ? "" : c % 3 === 2 ? "border-r-2 border-r-ink" : "border-r border-r-line"} ${r === 8 ? "" : r % 3 === 2 ? "border-b-2 border-b-ink" : "border-b border-b-line"}`}
          >
            {v ? <span className={wrong ? "underline decoration-2 underline-offset-2" : ""}>{v}</span> : notes.length > 0 && (
              <span aria-hidden="true" className={`grid size-full grid-cols-3 place-items-center p-px text-[3.3cqw] font-bold ${i === selected ? "" : "text-muted"}`}>
                {DIGITS.map((d) => <span key={d} className={same === d ? "text-lav-text" : ""}>{notes.includes(d) ? d : ""}</span>)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
