"use client";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, Eraser, Lightbulb, Pencil, RotateCcw, Trophy, Undo2 } from "lucide-react";
import Enter from "@/components/game/Enter";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import Stat from "@/components/game/Stat";
import { track } from "@/lib/analytics";
import { useBestScore } from "@/lib/bestScore";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { LEVELS, type Level } from "@/lib/levels";
import { randomSeed } from "@/lib/prng";
import { useSaved } from "@/lib/saved";
import { button, panel } from "@/lib/ui";
import { MAX_HINTS, MAX_MISTAKES, cellsLeft, checkSaved, erase, hint, hintCell, newPuzzle, numberLeft, place, retry, toggleNote, turnsAway, undo, type Sudoku as Game } from "./engine";
import SudokuGrid, { type Rejected } from "./SudokuGrid";

const LEVEL_HELP: Record<Level, string> = {
  Easy: "Look for the only number that fits a cell, or the only cell for a number. Wrong numbers clear themselves.",
  Medium: "You will also need pairs and numbers locked in a row, column or box. The 5th mistake ends the game.",
  Hard: "Triples and patterns such as X-Wing. Notes are a must. The 3rd mistake ends the game.",
};
const ARROWS: Record<string, number> = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
/** How long the last number stays on the board before the result. */
const RESULT_MS = 1100;
/** How long Easy shows a wrong number before clearing it. */
const REJECT_MS = 1000;

/** A square tool under the grid: icon over a short label. */
function Tool({ icon, label, on, disabled, onClick }: { icon: ReactNode; label: string; on?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button" aria-pressed={on} disabled={disabled} onClick={onClick}
      className={`btn-3d grid min-h-13 place-items-center gap-0.5 rounded-2xl border-2 px-1 py-1.5 text-sm font-bold [--depth:3px] disabled:opacity-50 ${
        on ? "border-lav-strong bg-lav-strong text-white [--edge:var(--lav-edge)]" : "border-line bg-card text-ink [--edge:var(--line)]"}`}
    >
      {icon}
      {label}
    </button>
  );
}

export default function Sudoku() {
  const [game, setGame] = useState<Game | null>(null);
  const [saved, save] = useSaved<Game>("sudoku", checkSaved);
  const [level, setLevel] = useState<Level>("Easy");
  const [selected, setSelected] = useState<number | null>(null);
  const [notes, setNotes] = useState(false);
  const [rejected, setRejected] = useState<Rejected | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [easy, submitEasy] = useBestScore("sudoku-solved:Easy");
  const [medium, submitMedium] = useBestScore("sudoku-solved:Medium");
  const [hard, submitHard] = useBestScore("sudoku-solved:Hard");
  const solved: Record<Level, number> = { Easy: easy, Medium: medium, Hard: hard };
  const submit = { Easy: submitEasy, Medium: submitMedium, Hard: submitHard };
  useGamePhase(!game);

  function open(next: Game) {
    sfx.select();
    setGame(next);
    save(next);
    setSelected(null);
    setNotes(false);
    setRejected(null);
    setShowResult(false);
  }
  function start(which: "new" | "retry" | "another") {
    const next = which === "retry" && game ? retry(game) : newPuzzle(game?.level ?? level, randomSeed());
    track("game_start", { game_id: "sudoku", replay: which !== "new", difficulty: next.level });
    open(next);
  }
  function back() {
    sfx.tap();
    if (game) setLevel(game.level);
    setGame(null);
  }

  /** Shows an action, saves the puzzle, and reports the end of it. */
  function apply(next: Game) {
    if (!game || next === game) return;
    setGame(next);
    setRejected(null);
    save(next.phase === "play" ? next : null);
    if (next.phase === "solved") { sfx.win(); submit[next.level](solved[next.level] + 1); }
    else if (next.mistakes > game.mistakes) sfx.wrong();
    else if (cellsLeft(next) < cellsLeft(game)) sfx.correct();
    else sfx.tap();
    if (next.phase !== "play") track("game_end", { game_id: "sudoku", difficulty: next.level, result: next.phase, mistakes: next.mistakes, hints: next.hints });
  }
  function enter(d: number) {
    if (!game || selected === null) return;
    if (!notes && turnsAway(game, selected, d)) { sfx.wrong(); setRejected({ i: selected, d }); }
    else apply(notes ? toggleNote(game, selected, d) : place(game, selected, d));
  }
  function takeHint() {
    if (!game) return;
    setSelected(hintCell(game, selected) ?? selected);
    apply(hint(game, selected));
  }

  const playing = game?.phase === "play";
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey) return;
      if (e.ctrlKey || e.metaKey) { if (e.key === "z") { e.preventDefault(); apply(undo(game!)); } return; }
      const step = ARROWS[e.key], key = e.key.toLowerCase();
      if (step) {
        e.preventDefault();
        const at = selected ?? 40, sameRow = Math.floor((at + step) / 9) === Math.floor(at / 9);
        if (selected === null) setSelected(40);
        else if (at + step >= 0 && at + step < 81 && (Math.abs(step) === 9 || sameRow)) setSelected(at + step);
      } else if (/^[1-9]$/.test(key)) enter(Number(key));
      else if (key === "backspace" || key === "delete" || key === "0") { if (selected !== null) apply(erase(game!, selected)); }
      else if (key === "n") setNotes((n) => !n);
      else if (key === "u") apply(undo(game!));
      else if (key === "h") takeHint();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (!rejected) return;
    const id = window.setTimeout(() => setRejected(null), REJECT_MS);
    return () => window.clearTimeout(id);
  }, [rejected]);

  const ended = !!game && !playing;
  useEffect(() => {
    if (!ended) return;
    const id = window.setTimeout(() => setShowResult(true), RESULT_MS);
    return () => window.clearTimeout(id);
  }, [ended]);

  const max = game && MAX_MISTAKES[game.level];
  if (!game) {
    return (
      <Enter key="start" className="mx-auto grid w-full max-w-lg gap-5">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Every number, once.</p>
          <p className="mt-1 text-muted">Fill each row, column and box with 1 to 9. No guessing needed, ever.</p>
        </div>
        {saved && (
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => open(saved)}>
            Continue <span className="text-base font-semibold opacity-90">{saved.level}, {cellsLeft(saved)} to go</span>
          </button>
        )}
        <div className={`${panel} grid gap-3`}>
          <Segmented label="Level" options={LEVELS} value={level} onChange={setLevel} />
          <p className="text-sm text-muted">{LEVEL_HELP[level]}</p>
          <button type="button" className={button(saved ? "ghost" : "primary", saved ? "lg" : "xl", "mt-2 w-full")} onClick={() => start("new")}>{saved ? "New puzzle" : "Start"}</button>
          {saved && <p className="text-center text-sm text-muted">A new puzzle replaces the one you saved.</p>}
        </div>
        <div>
          <p className="mb-2 text-center font-display font-bold">Puzzles solved</p>
          <dl className="grid grid-cols-3 gap-2">
            <Stat label="Easy" value={easy} tone="bg-mint-soft" />
            <Stat label="Medium" value={medium} tone="bg-sun-soft" />
            <Stat label="Hard" value={hard} tone="bg-pink-soft" />
          </dl>
        </div>
      </Enter>
    );
  }

  if (ended && showResult) {
    const won = game.phase === "solved";
    return (
      <ResultCard
        icon={won ? <Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" /> : undefined}
        title={won ? "Solved!" : "Game over"}
        subtitle={won ? `${game.level} puzzle${max === null ? "" : `, ${game.mistakes ? `${game.mistakes} ${game.mistakes === 1 ? "mistake" : "mistakes"}` : "no mistakes"}`}.` : `That was the ${max === 3 ? "3rd" : `${max}th`} mistake. ${cellsLeft(game)} cells were left.`}
        actions={[
          ...(won ? [] : [{ label: "Retry", onClick: () => start("retry"), icon: <RotateCcw size={20} aria-hidden="true" /> }]),
          { label: "New puzzle", onClick: () => start("another") },
          { label: "Back", onClick: back, icon: <ChevronLeft size={18} aria-hidden="true" /> },
        ]}
      >
        <dl className={`grid gap-2 ${max === null ? "grid-cols-2" : "grid-cols-3"}`}>
          {max !== null && <Stat label="Mistakes" value={`${game.mistakes}/${max}`} tone="bg-pink-soft" />}
          <Stat label="Hints used" value={game.hints} tone="bg-sun-soft" />
          <Stat label={`${game.level} solved`} value={solved[game.level]} tone="bg-mint-soft" />
        </dl>
      </ResultCard>
    );
  }

  return (
    <Enter key="game" className="mx-auto grid w-full max-w-[min(100%,40rem)] gap-3 sm:gap-4 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
      <div className="flex items-center justify-between gap-2 lg:col-start-2 lg:row-start-1 lg:self-end">
        <button type="button" className={button("ghost", "sm", "min-h-11")} onClick={back}><ChevronLeft size={18} aria-hidden="true" /> Back</button>
        <p className="font-display text-lg font-bold">{game.level}</p>
        <p aria-live="polite" className={`rounded-2xl px-3 py-2 font-bold ${max === null && !rejected ? "bg-mint-soft" : "bg-pink-soft"}`}>
          {max !== null ? <>Mistakes <span className="tabular-nums">{game.mistakes}/{max}</span></> : rejected ? `${rejected.d} is wrong` : <><span className="tabular-nums">{cellsLeft(game)}</span> to go</>}
        </p>
      </div>
      <div className="mx-auto w-full lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-w-[calc(100dvh-8rem)]">
        <SudokuGrid game={game} selected={selected} rejected={rejected} onSelect={(i) => { sfx.tap(); setSelected(i); }} />
      </div>
      <div className="grid content-start gap-3 lg:col-start-2 lg:row-start-2">
        <div className="grid grid-cols-4 gap-2">
          <Tool icon={<Pencil size={20} aria-hidden="true" />} label={notes ? "Notes on" : "Notes"} on={notes} onClick={() => { sfx.tap(); setNotes(!notes); }} />
          <Tool icon={<Undo2 size={20} aria-hidden="true" />} label="Undo" disabled={!game.history.length || ended} onClick={() => apply(undo(game))} />
          <Tool icon={<Eraser size={20} aria-hidden="true" />} label="Erase" disabled={ended} onClick={() => selected !== null && apply(erase(game, selected))} />
          <Tool icon={<Lightbulb size={20} aria-hidden="true" />} label={`Hint (${MAX_HINTS - game.hints})`} disabled={game.hints >= MAX_HINTS || ended} onClick={takeHint} />
        </div>
        <div className="grid grid-cols-5 gap-2 lg:grid-cols-3" role="group" aria-label="Numbers">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
            const left = numberLeft(game, d);
            return (
              <button
                key={d} type="button" disabled={left === 0 || ended} onClick={() => enter(d)} aria-label={`${d}, ${left} left`}
                className="btn-3d relative grid h-12 place-items-center rounded-2xl border-2 border-line bg-card font-display text-3xl font-extrabold text-lav-text [--depth:3px] [--edge:var(--line)] disabled:opacity-40 sm:h-14 lg:h-16"
              >
                {d}
                <span aria-hidden="true" className="absolute bottom-0.5 right-1.5 font-sans text-xs font-bold text-muted">{left}</span>
              </button>
            );
          })}
        </div>
        <p className="text-center text-sm text-muted">{selected === null ? "Tap a cell, then a number." : notes ? "Notes are on: numbers go in small." : <span className="hidden [@media(pointer:fine)]:inline">Arrows and 1 to 9 work too. N for notes, U to undo.</span>}</p>
      </div>
    </Enter>
  );
}
