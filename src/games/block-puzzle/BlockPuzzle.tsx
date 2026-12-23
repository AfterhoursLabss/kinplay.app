"use client";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, RotateCcw, Trophy } from "lucide-react";
import Enter from "@/components/game/Enter";
import ResultCard from "@/components/game/ResultCard";
import Stat from "@/components/game/Stat";
import { track } from "@/lib/analytics";
import { useBestScore } from "@/lib/bestScore";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { randomSeed } from "@/lib/prng";
import { useSaved } from "@/lib/saved";
import { button, panel } from "@/lib/ui";
import { PIECES, SIZE, checkSaved, fits, fitsSomewhere, newGame, place, snap, type Game } from "./engine";
import { Board, PieceView } from "./parts";

/** On touch screens a dragged piece floats this far above the finger. */
const LIFT_PX = 56;
/** Moving less than this is a tap, not a drag. */
const TAP_PX = 6;
const RESULT_MS = 1100;

/** A piece being dragged: where it is on screen, the size of a board square, and where it would land. */
interface Drag { slot: number; x0: number; y0: number; fx: number; fy: number; touch: boolean; moved: boolean; left: number; top: number; cell: number; spot: [number, number] | null }
/** A piece picked with a tap or the keyboard, and where it is aimed. */
interface Aim { slot: number; row: number; col: number }

export default function BlockPuzzle() {
  const [game, setGame] = useState<Game | null>(null);
  const [saved, save] = useSaved<Game>("block-puzzle", checkSaved);
  const [best, submitBest] = useBestScore("block-puzzle");
  const [record, setRecord] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [aim, setAim] = useState<Aim | null>(null);
  const [showResult, setShowResult] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const wasDragged = useRef(false);
  useGamePhase(!game);

  function open(next: Game) {
    sfx.select();
    setGame(next);
    setAim(null);
    setDrag(null);
    setRecord(false);
    setShowResult(false);
  }
  function start(replay = false) {
    track("game_start", { game_id: "block-puzzle", replay });
    const next = newGame(randomSeed());
    save(next);
    open(next);
  }
  function back() {
    sfx.tap();
    setGame(null);
  }

  function put(slot: number, row: number, col: number) {
    if (!game) return;
    const next = place(game, slot, row, col);
    if (next === game) { sfx.wrong(); return; }
    setGame(next);
    setAim(null);
    save(next.over ? null : next);
    if (next.score > best) { submitBest(next.score); setRecord(best > 0 || record); }
    if (next.over) {
      sfx.wrong();
      track("game_end", { game_id: "block-puzzle", score: next.score, moves: next.moves });
    } else if (next.last?.lines) { if (next.last.lines > 1 || next.combo > 1) sfx.win(); else sfx.correct(); }
    else sfx.flip();
  }

  /** Where a dragged piece is for a pointer position, and the board square it would land on. */
  function follow(d: Drag, x: number, y: number): Drag {
    const piece = PIECES[game!.tray[d.slot]!], box = board.current!.getBoundingClientRect(), cell = box.width / SIZE;
    const left = x - d.fx * piece.cols * cell, top = d.touch ? y - piece.rows * cell - LIFT_PX : y - d.fy * piece.rows * cell;
    return { ...d, left, top, cell, moved: d.moved || Math.hypot(x - d.x0, y - d.y0) > TAP_PX, spot: snap(game!.board, piece, (top - box.top) / cell, (left - box.left) / cell) };
  }
  function grab(e: PointerEvent<HTMLButtonElement>, slot: number) {
    wasDragged.current = false;
    if (!game || game.over || e.button !== 0 || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = (e.currentTarget.firstElementChild ?? e.currentTarget).getBoundingClientRect(), part = (v: number) => Math.min(1, Math.max(0, v));
    setDrag(follow({
      slot, x0: e.clientX, y0: e.clientY, fx: part((e.clientX - box.left) / box.width), fy: part((e.clientY - box.top) / box.height),
      touch: e.pointerType !== "mouse", moved: false, left: 0, top: 0, cell: 0, spot: null,
    }, e.clientX, e.clientY));
  }
  function hold(e: PointerEvent) {
    if (drag) setDrag(follow(drag, e.clientX, e.clientY));
  }
  function release(e: PointerEvent) {
    if (!drag) return;
    const d = follow(drag, e.clientX, e.clientY);
    setDrag(null);
    if (!d.moved) return; // a tap: the click that follows picks the piece
    wasDragged.current = true;
    if (d.spot) put(d.slot, ...d.spot);
  }

  /** Picks a piece without dragging and aims it at the free place nearest the middle. */
  function pick(slot: number) {
    if (wasDragged.current) { wasDragged.current = false; return; }
    const id = game?.tray[slot];
    if (!game || id == null || game.over) return;
    sfx.tap();
    if (aim?.slot === slot) { setAim(null); return; }
    const p = PIECES[id], mid = (r: number, c: number) => Math.hypot(r - (SIZE - p.rows) / 2, c - (SIZE - p.cols) / 2);
    const free = game.board.map((_, i) => [Math.floor(i / SIZE), i % SIZE]).filter(([r, c]) => fits(game.board, p, r, c)).sort((a, b) => mid(a[0], a[1]) - mid(b[0], b[1]))[0];
    if (free) setAim({ slot, row: free[0], col: free[1] });
  }
  /** With a piece picked, a tap on the board puts it there. */
  function tapBoard(e: MouseEvent) {
    if (!aim || !game) return;
    const p = PIECES[game.tray[aim.slot]!], box = board.current!.getBoundingClientRect(), cell = box.width / SIZE;
    const spot = snap(game.board, p, (e.clientY - box.top) / cell - p.rows / 2, (e.clientX - box.left) / cell - p.cols / 2);
    if (spot) put(aim.slot, ...spot); else sfx.wrong();
  }

  useEffect(() => {
    if (!aim || !game) return;
    const p = PIECES[game.tray[aim.slot]!];
    const onKey = (e: KeyboardEvent) => {
      const by = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (by) setAim({ ...aim, row: Math.max(0, Math.min(SIZE - p.rows, aim.row + by[0])), col: Math.max(0, Math.min(SIZE - p.cols, aim.col + by[1])) });
      else if (e.key === "Enter" || e.key === " ") put(aim.slot, aim.row, aim.col);
      else if (e.key === "Escape") setAim(null);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const over = !!game?.over;
  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => setShowResult(true), RESULT_MS);
    return () => window.clearTimeout(id);
  }, [over]);

  if (!game) {
    return (
      <Enter key="start" className="mx-auto grid w-full max-w-lg gap-5">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Fit the blocks. Clear the lines.</p>
          <p className="mt-1 text-muted">Drag the three pieces onto the board. Fill a row or column to clear it.</p>
        </div>
        <div className={`${panel} grid gap-3`}>
          <ul className="list-disc space-y-1.5 pl-5 text-muted">
            <li>Place the pieces in any order. They can’t be turned.</li>
            <li>Clear several lines at once, or on moves in a row, for extra points.</li>
            <li>There is no timer. The game ends when nothing fits.</li>
          </ul>
          <p className="flex items-center gap-2 rounded-2xl bg-sun-soft px-4 py-3 font-semibold"><Trophy size={18} aria-hidden="true" /> Your best score: {best}</p>
        </div>
        <div className="grid gap-3">
          {saved && <button type="button" className={button("primary", "xl", "w-full")} onClick={() => open(saved)}>Continue <span className="text-base font-semibold opacity-90">{saved.score} points</span></button>}
          <button type="button" className={button(saved ? "ghost" : "primary", saved ? "lg" : "xl", "w-full")} onClick={() => start()}>{saved ? "New game" : "Play"}</button>
          {saved && <p className="text-center text-sm text-muted">A new game replaces the one you saved.</p>}
        </div>
      </Enter>
    );
  }

  if (over && showResult) {
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={record ? "New best!" : "Nothing fits"} subtitle={`${game.moves} pieces placed.`}
        actions={[
          { label: "Play again", onClick: () => start(true), icon: <RotateCcw size={20} aria-hidden="true" /> },
          { label: "Back", onClick: back, icon: <ChevronLeft size={18} aria-hidden="true" /> },
        ]}
      >
        <dl className="grid grid-cols-2 gap-2">
          <Stat label="Score" value={game.score} tone="bg-lav-soft" />
          <Stat label="Best score" value={Math.max(best, game.score)} tone="bg-sun-soft" />
        </dl>
      </ResultCard>
    );
  }

  const held = drag?.moved ? PIECES[game.tray[drag.slot]!] : null;
  const ghost = held && drag ? (drag.spot && { piece: held, row: drag.spot[0], col: drag.spot[1], ok: true })
    : aim && { piece: PIECES[game.tray[aim.slot]!], row: aim.row, col: aim.col, ok: fits(game.board, PIECES[game.tray[aim.slot]!], aim.row, aim.col) };

  return (
    <Enter key="game" className="mx-auto grid w-full max-w-[min(100%,36rem,max(20rem,calc(100dvh-23rem)))] gap-4 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-center lg:gap-8">
      <dl className="grid grid-cols-3 gap-2 lg:col-start-2 lg:self-end">
        <Stat label="Score" value={game.score} tone="bg-lav-soft" />
        <Stat label="Best" value={Math.max(best, game.score)} tone="bg-sun-soft" />
        <Stat label="Combo" value={game.combo} tone="bg-pink-soft" />
      </dl>
      <div className="mx-auto w-full lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-w-[calc(100dvh-8rem)]">
        <div className="rounded-3xl bg-lav-soft p-2 shadow-[0_6px_0_0_var(--line)]">
          <div ref={board} data-board onClick={tapBoard} className={`aspect-square ${aim ? "cursor-pointer" : ""}`}><Board game={game} ghost={ghost || null} /></div>
        </div>
      </div>
      <div className="grid gap-3 lg:col-start-2 lg:self-start">
        <div data-sfx="off" className="grid grid-cols-3 gap-2" role="group" aria-label="Your pieces">
          {game.tray.map((id, slot) => {
            const p = id === null ? null : PIECES[id], usable = !!p && fitsSomewhere(game.board, p);
            return (
              <button
                key={slot} type="button" disabled={!p} aria-pressed={aim?.slot === slot} onClick={() => pick(slot)}
                aria-label={p ? `${p.name}, ${p.rows} by ${p.cols}${usable ? "" : ", doesn't fit"}` : "Placed"}
                onPointerDown={(e) => grab(e, slot)} onPointerMove={hold} onPointerUp={release} onPointerCancel={() => setDrag(null)}
                className={`grid aspect-square touch-none select-none place-items-center rounded-2xl border-2 bg-card [container-type:inline-size] ${aim?.slot === slot ? "border-lav-strong" : "border-line"} ${p ? "cursor-grab active:cursor-grabbing" : "opacity-40"}`}
              >
                {p && <span className={`${held && drag?.slot === slot ? "opacity-0" : usable ? "" : "opacity-35"}`}><PieceView piece={p} cell="17cqw" /></span>}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className="min-h-5 text-center text-sm text-muted">
          {over ? "No piece fits any more." : aim ? "Tap the board, or use the arrows and Enter." : game.combo > 1 ? `${game.combo} clearing moves in a row!` : "Drag a piece onto the board."}
        </p>
        <button type="button" className={button("ghost", "md", "w-full")} onClick={back}><ChevronLeft size={18} aria-hidden="true" /> Back</button>
      </div>
      {held && drag && createPortal(
        <div className="pointer-events-none fixed z-50 drop-shadow-lg" style={{ left: drag.left, top: drag.top }}><PieceView piece={held} cell={`${drag.cell}px`} /></div>,
        document.body,
      )}
    </Enter>
  );
}
