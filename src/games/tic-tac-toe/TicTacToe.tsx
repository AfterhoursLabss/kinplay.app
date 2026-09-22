"use client";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bot, Handshake, RotateCcw } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import PlayerSetup, { cleanNames } from "@/components/game/PlayerSetup";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { LEVELS } from "@/lib/levels";
import { randomSeed } from "@/lib/prng";
import { button, panel } from "@/lib/ui";
import { chooseMove, emptyBoard, isFull, other, play, winner, type Board, type Level, type Mark } from "./engine";
import { useGamePhase } from "@/lib/gamePhase";

const MODES = ["Two players", "Vs computer"] as const;
type Mode = (typeof MODES)[number];
const LEVEL_HELP: Record<Level, string> = {
  Easy: "Makes plenty of mistakes.",
  Medium: "Blocks and wins, but can be tricked.",
  Hard: "Never loses. The best you can do is a draw.",
};

/** A hand-drawn style X or O that draws itself in. */
function MarkIcon({ kind, draw = false, className = "" }: { kind: Mark; draw?: boolean; className?: string }) {
  const stroke = kind === "X" ? "stroke-lav-text" : "stroke-[#E56A86]";
  const anim = (delay: number) => (draw ? { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 0.22, delay, ease: "easeOut" as const } } : {});
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" fill="none" strokeWidth="13" strokeLinecap="round">
      {kind === "X" ? (
        <>
          <motion.path d="M26 26 L74 74" className={stroke} {...anim(0)} />
          <motion.path d="M74 26 L26 74" className={stroke} {...anim(0.18)} />
        </>
      ) : (
        <motion.circle cx="50" cy="50" r="27" className={stroke} {...anim(0)} />
      )}
    </svg>
  );
}

interface Game {
  board: Board;
  turn: Mark;
  status: "playing" | "won" | "draw";
  winMark: Mark | null;
  line: readonly number[];
  moves: number;
  seed: number;
}
const fresh = (seed: number): Game => ({ board: emptyBoard(), turn: "X", status: "playing", winMark: null, line: [], moves: 0, seed });

function place(g: Game, i: number, seed = g.seed): Game {
  if (g.status !== "playing") return g;
  const board = play(g.board, i, g.turn);
  if (!board) return g;
  const moves = g.moves + 1;
  const w = winner(board);
  if (w) return { ...g, board, status: "won", winMark: w.mark, line: w.line, moves, seed };
  if (isFull(board)) return { ...g, board, status: "draw", moves, seed };
  return { ...g, board, turn: other(g.turn), moves, seed };
}

export default function TicTacToe() {
  const [mode, setMode] = useState<Mode>("Vs computer");
  const [level, setLevel] = useState<Level>("Medium");
  const [names, setNames] = useState(["Player 1", "Player 2"]);
  const [screen, setScreen] = useState<"setup" | "game">("setup");
  useGamePhase(screen === "setup");
  const [p1Mark, setP1Mark] = useState<Mark>("X"); // player 1's mark this round; X always moves first
  const [tally, setTally] = useState({ p1: 0, p2: 0, draws: 0 });
  const [game, setGame] = useState<Game>(() => fresh(1));
  const [showResult, setShowResult] = useState(false);
  const cpu = mode === "Vs computer";
  const labels = cpu ? [cleanNames(names)[0], "Computer"] : cleanNames(names).slice(0, 2);
  const playerOf = (m: Mark): 1 | 2 => (m === p1Mark ? 1 : 2);
  const cpuMark = other(p1Mark);
  const over = game.status !== "playing";
  const cpuTurn = cpu && !over && game.turn === cpuMark;

  function start(replay = false) {
    sfx.select();
    const mark: Mark = replay ? other(p1Mark) : "X"; // marks swap each round so the starter alternates
    setP1Mark(mark);
    if (!replay) setTally({ p1: 0, p2: 0, draws: 0 });
    setGame(fresh(randomSeed()));
    setShowResult(false);
    track("game_start", { game_id: "tic-tac-toe", replay, mode, difficulty: cpu ? level : undefined });
    setScreen("game");
  }

  /** Apply a move. If it ends the round, also update the scoreboard, play the sound and record it. */
  const commit = useCallback((next: Game) => {
    setGame(next);
    if (next.status === "playing") return;
    const w = next.status === "won" ? (next.winMark === p1Mark ? 1 : 2) : 0;
    setTally((t) => (w === 1 ? { ...t, p1: t.p1 + 1 } : w === 2 ? { ...t, p2: t.p2 + 1 } : { ...t, draws: t.draws + 1 }));
    if (next.status === "draw") sfx.flip(); else (cpu && w === 2 ? sfx.wrong : sfx.win)();
    track("game_end", {
      game_id: "tic-tac-toe", mode, difficulty: cpu ? level : undefined, moves: next.moves,
      result: next.status === "draw" ? "draw" : `p${w}`, winner_type: next.status === "draw" ? undefined : cpu ? (w === 1 ? "human" : "computer") : "player",
    });
  }, [p1Mark, cpu, mode, level]);

  function humanPlay(i: number) {
    if (over || cpuTurn || game.board[i] !== null) return;
    sfx.tap();
    commit(place(game, i));
  }

  // The computer pauses briefly so its move is easy to follow.
  useEffect(() => {
    if (screen !== "game" || !cpuTurn) return;
    const id = window.setTimeout(() => {
      const m = chooseMove(game.board, cpuMark, level, game.seed);
      sfx.tap();
      commit(place(game, m.cell, m.seed));
    }, 550);
    return () => window.clearTimeout(id);
  }, [screen, cpuTurn, game, cpuMark, level, commit]);

  // Keys 1-9 pick a square (left to right, top to bottom).
  useEffect(() => {
    if (screen !== "game") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !/^[1-9]$/.test(e.key)) return;
      const i = Number(e.key) - 1;
      if (game.status !== "playing" || cpuTurn || game.board[i] !== null) return;
      sfx.tap();
      commit(place(game, i));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, game, cpuTurn, commit]);

  // Let the winning line show for a moment, then the result card replaces the board.
  useEffect(() => {
    if (screen !== "game" || game.status === "playing") return;
    const id = window.setTimeout(() => setShowResult(true), game.status === "won" ? 1300 : 700);
    return () => window.clearTimeout(id);
  }, [screen, game.status]);

  if (screen === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Three in a row wins.</p>
          <p className="mt-1 text-muted">Take turns placing X and O. Get three in a line before your opponent does.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <Segmented label="Who are you playing?" options={MODES} value={mode} onChange={setMode} />
          {cpu && (
            <div>
              <Segmented label="Computer level" options={LEVELS} value={level} onChange={setLevel} />
              <p className="mt-2 text-sm text-muted">{LEVEL_HELP[level]}</p>
            </div>
          )}
          <PlayerSetup key={mode} names={cpu ? names.slice(0, 1) : names} onChange={(n) => setNames(cpu ? [n[0], names[1]] : n)} min={cpu ? 1 : 2} max={cpu ? 1 : 2} />
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Start the game</button>
      </Enter>
    );
  }

  if (over && showResult) {
    const draw = game.status === "draw";
    const w = draw ? 0 : playerOf(game.winMark!);
    return (
      <ResultCard
        icon={draw ? <Handshake size={56} strokeWidth={1.5} className="text-lav-text" aria-hidden="true" /> : <MarkIcon kind={game.winMark!} draw className="size-20" />}
        title={draw ? "It’s a draw!" : cpu && w === 2 ? "The computer wins" : `${labels[w - 1]} wins!`}
        subtitle={draw ? "Nobody got three in a row." : `Three in a row after ${game.moves} moves.`}
        actions={[
          { label: "Play again", onClick: () => start(true) },
          { label: "Change setup", onClick: () => { sfx.tap(); setScreen("setup"); }, icon: <RotateCcw size={18} aria-hidden="true" /> },
        ]}
      >
        <div className="grid grid-cols-3 gap-2">
          {[[labels[0], tally.p1], ["Draws", tally.draws], [labels[1], tally.p2]].map(([label, value]) => (
            <div key={label as string} className="min-w-0 rounded-2xl bg-lav-soft px-2 py-3">
              <p className="truncate text-xs font-bold text-muted">{label}</p>
              <p className="font-display text-2xl font-extrabold tabular-nums">{value}</p>
            </div>
          ))}
        </div>
      </ResultCard>
    );
  }

  const chip = (p: 1 | 2) => {
    const mark = p === 1 ? p1Mark : other(p1Mark);
    const active = !over && playerOf(game.turn) === p;
    return (
      <div className={`flex min-w-0 flex-1 items-center gap-2 rounded-2xl border-2 px-2.5 py-2 ${active ? "border-lav-strong bg-lav-soft" : "border-line bg-card"}`}>
        {cpu && p === 2
          ? <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-lav-soft text-lav-text"><Bot size={18} aria-hidden="true" /></span>
          : <PlayerAvatar index={p - 1} size={30} />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold leading-tight">{labels[p - 1]}</span>
          <span className="block text-xs text-muted">{cpuTurn && p === 2 ? "Thinking…" : active ? "Your move" : `${tally[p === 1 ? "p1" : "p2"]} won`}</span>
        </span>
        <MarkIcon kind={mark} className="size-7 shrink-0" />
      </div>
    );
  };

  // Centre of a cell in the 0-100 space of the winning-line overlay.
  const at = (i: number) => ({ x: [16, 50, 84][i % 3], y: [16, 50, 84][Math.floor(i / 3)] });
  const from = game.line.length ? at(game.line[0]) : null;
  const to = game.line.length ? at(game.line[2]) : null;

  return (
    <Enter key="game" className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="flex gap-2">{chip(1)}{chip(2)}</div>

      <div className="relative mx-auto" data-sfx="off" style={{ width: "min(100%, 30rem, calc(100dvh - 21rem))", minWidth: "min(100%, 16rem)" }}>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Board. Choose a square, or press keys 1 to 9.">
          {game.board.map((cell, i) => {
            const open = !over && !cpuTurn && cell === null;
            return (
              <button
                key={i} type="button" disabled={!open} onClick={() => humanPlay(i)}
                aria-label={`Square ${i + 1}: ${cell ?? "empty"}`}
                className={`group relative grid aspect-square place-items-center rounded-2xl border-2 bg-card shadow-[0_4px_0_0_var(--line)] outline-offset-2 transition-colors disabled:cursor-default ${
                  game.line.includes(i) ? "border-lav-strong bg-lav-soft" : "border-line"
                } ${open ? "hover:bg-lav-soft focus-visible:bg-lav-soft" : ""}`}
              >
                {cell ? (
                  <MarkIcon kind={cell} draw className="size-[72%]" />
                ) : open ? (
                  <MarkIcon kind={game.turn} className="size-[72%] opacity-0 transition-opacity group-hover:opacity-25 group-focus-visible:opacity-25" />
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

      <p className="text-center font-semibold text-muted" aria-live="polite">
        {over ? (game.status === "draw" ? "It’s a draw." : "Three in a row!") : cpuTurn ? "The computer is thinking…" : `${labels[playerOf(game.turn) - 1]}, pick a square. Keys 1 to 9 work too.`}
      </p>
    </Enter>
  );
}
