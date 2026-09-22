"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bot, ChevronDown, Handshake, RotateCcw, Trophy } from "lucide-react";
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
import { COLS, ROWS, at, canDrop, chooseMove, drop, emptyBoard, isFull, other, winLine, type Board, type Level, type Player } from "./engine";
import { useGamePhase } from "@/lib/gamePhase";

const MODES = ["Two players", "Vs computer"] as const;
type Mode = (typeof MODES)[number];
const DISC = ["", "#FFB7C5", "#FFD98E"]; // player 1 pink, player 2 yellow
const LEVEL_HELP: Record<Level, string> = {
  Easy: "Makes the odd mistake.",
  Medium: "Thinks a few moves ahead.",
  Hard: "Plays like it means it.",
};

interface Game {
  board: Board;
  turn: Player;
  status: "playing" | "won" | "draw";
  winner: Player | null;
  line: [number, number][];
  moves: number;
  last: { row: number; col: number } | null;
  seed: number;
}

const fresh = (starter: Player, seed: number): Game => ({ board: emptyBoard(), turn: starter, status: "playing", winner: null, line: [], moves: 0, last: null, seed });

/** Drop the current player's disc in `col`; a no-op if the column is full or the game is over. */
function place(g: Game, col: number, seed = g.seed): Game {
  if (g.status !== "playing") return g;
  const d = drop(g.board, col, g.turn);
  if (!d) return g;
  const last = { row: d.row, col };
  const moves = g.moves + 1;
  const line = winLine(d.board, d.row, col);
  if (line) return { ...g, board: d.board, status: "won", winner: g.turn, line, moves, last, seed };
  if (isFull(d.board)) return { ...g, board: d.board, status: "draw", moves, last, seed };
  return { ...g, board: d.board, turn: other(g.turn), moves, last, seed };
}

export default function FourInARow() {
  const [mode, setMode] = useState<Mode>("Vs computer");
  const [level, setLevel] = useState<Level>("Medium");
  const [names, setNames] = useState(["Player 1", "Player 2"]);
  const [screen, setScreen] = useState<"setup" | "game">("setup");
  useGamePhase(screen === "setup");
  const [starter, setStarter] = useState<Player>(1);
  const [game, setGame] = useState<Game>(() => fresh(1, 1));
  const [showResult, setShowResult] = useState(false); // the card appears after the winning line has been shown
  const cpu = mode === "Vs computer";
  const labels = cpu ? [cleanNames(names)[0], "Computer"] : cleanNames(names).slice(0, 2);
  const cpuTurn = cpu && game.turn === 2 && game.status === "playing";

  function start(replay = false) {
    sfx.select();
    const first: Player = replay ? other(starter) : 1;
    setStarter(first);
    setGame(fresh(first, randomSeed()));
    setShowResult(false);
    track("game_start", { game_id: "four-in-a-row", replay, mode, difficulty: cpu ? level : undefined });
    setScreen("game");
  }

  function humanDrop(col: number) {
    if (game.status !== "playing" || cpuTurn || !canDrop(game.board, col)) return;
    sfx.tap();
    setGame((g) => place(g, col));
  }

  // The computer thinks for a moment so its move is easy to follow.
  useEffect(() => {
    if (screen !== "game" || !cpuTurn) return;
    const id = window.setTimeout(() => {
      const m = chooseMove(game.board, 2, level, game.seed);
      sfx.tap();
      setGame((g) => place(g, m.col, m.seed));
    }, 650);
    return () => window.clearTimeout(id);
  }, [screen, cpuTurn, game.board, game.seed, level]);

  // Keys 1-7 drop a disc in that column.
  useEffect(() => {
    if (screen !== "game") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !/^[1-7]$/.test(e.key)) return;
      if (game.status !== "playing" || cpuTurn) return;
      const col = Number(e.key) - 1;
      if (!canDrop(game.board, col)) return;
      sfx.tap();
      setGame((g) => place(g, col));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, game.status, game.board, cpuTurn]);

  // Give the winning line a moment to shine before the result card replaces the board.
  useEffect(() => {
    if (screen !== "game" || game.status === "playing") return;
    const id = window.setTimeout(() => setShowResult(true), game.status === "won" ? 1500 : 800);
    return () => window.clearTimeout(id);
  }, [screen, game.status]);

  // Result: sound and analytics, once per finished game.
  useEffect(() => {
    if (screen !== "game" || game.status === "playing") return;
    if (game.status === "draw") sfx.flip();
    else (cpu && game.winner === 2 ? sfx.wrong : sfx.win)();
    track("game_end", {
      game_id: "four-in-a-row", mode, difficulty: cpu ? level : undefined, moves: game.moves,
      result: game.status === "draw" ? "draw" : `p${game.winner}`, winner_type: game.status === "draw" ? undefined : cpu ? (game.winner === 1 ? "human" : "computer") : "player",
    });
  }, [screen, game.status]); // eslint-disable-line react-hooks/exhaustive-deps -- once per ending

  if (screen === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Connect four to win.</p>
          <p className="mt-1 text-muted">Take turns dropping discs. First to line up four in a row wins.</p>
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

  const over = game.status !== "playing";

  // When the game ends, the result card takes the place of the board.
  if (over && showResult) {
    const draw = game.status === "draw";
    return (
      <ResultCard
        icon={draw
          ? <Handshake size={56} strokeWidth={1.5} className="text-lav-text" aria-hidden="true" />
          : <Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={draw ? "It’s a draw!" : cpu && game.winner === 2 ? "The computer wins" : `${labels[game.winner! - 1]} wins!`}
        subtitle={draw ? `The board filled up after ${game.moves} moves.` : `Four in a row after ${game.moves} moves.`}
        actions={[
          { label: "Play again", onClick: () => start(true) },
          { label: "Change setup", onClick: () => { sfx.tap(); setScreen("setup"); }, icon: <RotateCcw size={18} aria-hidden="true" /> },
        ]}
      />
    );
  }
  const winCells = new Set(game.line.map(([r, c]) => r * COLS + c));
  const chip = (p: Player) => (
    <div className={`flex min-w-0 flex-1 items-center gap-2 rounded-2xl border-2 px-2.5 py-2 ${game.turn === p && !over ? "border-lav-strong bg-lav-soft" : "border-line bg-card"}`}>
      {cpu && p === 2
        ? <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-lav-soft text-lav-text"><Bot size={18} aria-hidden="true" /></span>
        : <PlayerAvatar index={p - 1} size={30} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold leading-tight">{labels[p - 1]}</span>
        <span className="block text-xs text-muted">{cpuTurn && p === 2 ? "Thinking…" : game.turn === p && !over ? "Your move" : ""}</span>
      </span>
      <span className="size-4 shrink-0 rounded-full border-2 border-night" style={{ background: DISC[p] }} aria-hidden="true" />
    </div>
  );

  return (
    <Enter key="game" className="grid gap-4">
      <div className="flex gap-2">{chip(1)}{chip(2)}</div>

      <div className="relative mx-auto rounded-[2rem] bg-lav-strong p-2.5 shadow-[0_8px_0_0_var(--lav-edge)]" data-sfx="off" style={{ width: "min(100%, 38rem, calc((100dvh - 16rem) * 7 / 6))", minWidth: "min(100%, 18rem)" }}>
        <div className="grid grid-cols-7 gap-1.5 overflow-hidden rounded-3xl" role="group" aria-label="Board: choose a column to drop a disc">
          {Array.from({ length: COLS }, (_, col) => {
            const open = !over && !cpuTurn && canDrop(game.board, col);
            return (
              <button
                key={col} type="button" disabled={!open} onClick={() => humanDrop(col)}
                aria-label={`Drop a disc in column ${col + 1}${canDrop(game.board, col) ? "" : " (full)"}`}
                className={`group relative flex flex-col gap-1.5 rounded-2xl p-0.5 outline-offset-2 transition-colors disabled:cursor-default ${open ? "hover:bg-white/15 focus-visible:bg-white/15" : ""}`}
              >
                <ChevronDown size={18} strokeWidth={3} aria-hidden="true" className="pointer-events-none absolute -top-0.5 left-1/2 z-10 hidden -translate-x-1/2 text-white group-hover:block group-focus-visible:block" />
                {Array.from({ length: ROWS }, (_, i) => {
                  const row = ROWS - 1 - i; // draw the top row first
                  const p = at(game.board, row, col);
                  const isLast = game.last?.row === row && game.last?.col === col;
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

      <p className="text-center font-semibold text-muted" aria-live="polite">
          {over ? (game.status === "draw" ? "It’s a draw." : "Four in a row!") : cpuTurn ? "The computer is thinking…" : `${labels[game.turn - 1]}, pick a column. Keys 1 to 7 work too.`}
        </p>
    </Enter>
  );
}
