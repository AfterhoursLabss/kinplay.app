"use client";
import { useEffect, useReducer, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { motion } from "framer-motion";
import { RotateCcw, Trophy, Undo2 } from "lucide-react";
import Enter from "@/components/game/Enter";
import { track } from "@/lib/analytics";
import { useBestScore } from "@/lib/bestScore";
import { sfx } from "@/lib/feedback";
import { randomSeed } from "@/lib/prng";
import { button, panel } from "@/lib/ui";
import { GOAL, SIZE, bestTile, clearGhosts, keepPlaying, move, newGame, undo, type Dir, type State, type Tile } from "./engine";

type Action = { type: "new"; seed: number } | { type: "move"; dir: Dir } | { type: "undo" } | { type: "keep" } | { type: "ghosts" };
const reduce = (s: State, a: Action): State => {
  switch (a.type) {
    case "new": return newGame(a.seed);
    case "move": return move(s, a.dir);
    case "undo": return undo(s);
    case "keep": return keepPlaying(s);
    case "ghosts": return clearGhosts(s);
  }
};

const KEYS: Record<string, Dir> = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right",
};
const SWIPE_PX = 28;

/** Tile colours climb through the pastel palette, ending in a strong purple and finally dark gold. */
function tileStyle(v: number) {
  if (v <= 2) return "bg-card text-ink";
  if (v === 4) return "bg-lav-soft text-ink";
  if (v === 8) return "bg-pink text-night";
  if (v === 16) return "bg-peach text-night";
  if (v === 32) return "bg-sun text-night";
  if (v === 64) return "bg-mint text-night";
  if (v === 128) return "bg-[#C9C1FB] text-night";
  if (v === 256) return "bg-lav text-white";
  if (v === 512) return "bg-lav-strong text-white";
  if (v === 1024) return "bg-[#4B3CC4] text-white";
  return "bg-night text-sun";
}
const fontSize = (v: number) => (v < 100 ? "text-3xl" : v < 1000 ? "text-2xl" : v < 10000 ? "text-xl" : "text-lg");

function TileView({ t, ghost = false }: { t: Tile; ghost?: boolean }) {
  return (
    <div
      className={`absolute transition-[left,top] duration-100 ease-out ${ghost ? "z-0" : "z-10"}`}
      style={{ left: `${(t.col * 100) / SIZE}%`, top: `${(t.row * 100) / SIZE}%`, width: `${100 / SIZE}%`, height: `${100 / SIZE}%` }}
    >
      <motion.div
        initial={t.isNew ? { scale: 0 } : false}
        animate={{ scale: t.merged ? [1, 1.16, 1] : 1 }}
        transition={{ duration: 0.16, delay: t.isNew ? 0.09 : 0 }}
        className={`absolute inset-[4%] grid place-items-center rounded-2xl border-2 border-line font-display font-extrabold shadow-[0_3px_0_0_rgba(41,38,56,0.16)] ${tileStyle(t.value)} ${fontSize(t.value)}`}
        aria-label={`Tile ${t.value}`}
      >
        {t.value}
      </motion.div>
    </div>
  );
}

export default function Game2048() {
  const [screen, setScreen] = useState<"setup" | "game">("setup");
  const [state, dispatch] = useReducer(reduce, undefined, () => newGame(1));
  const [best, submitBest] = useBestScore("2048");
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const prevMoves = useRef(0);
  const { over, won, keepGoing, score, moves, ghosts } = state;

  function start(replay = false) {
    sfx.select();
    dispatch({ type: "new", seed: randomSeed() });
    prevMoves.current = 0;
    track("game_start", { game_id: "2048", replay });
    setScreen("game");
  }

  useEffect(() => {
    if (screen !== "game") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const dir = KEYS[e.key];
      if (!dir) return;
      e.preventDefault();
      dispatch({ type: "move", dir });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen]);

  // Absorbed tiles are drawn for a moment while they slide in, then removed.
  useEffect(() => {
    if (!ghosts.length) return;
    const id = window.setTimeout(() => dispatch({ type: "ghosts" }), 140);
    return () => window.clearTimeout(id);
  }, [ghosts]);

  // Sound for each move (a merge sounds different), and a live best score.
  useEffect(() => {
    if (moves > prevMoves.current) (ghosts.length ? sfx.correct : sfx.flip)();
    prevMoves.current = moves;
  }, [moves, ghosts]);
  useEffect(() => { submitBest(score); }, [score, submitBest]);

  useEffect(() => { if (screen === "game" && won && !keepGoing) sfx.win(); }, [screen, won, keepGoing]);
  useEffect(() => {
    if (screen !== "game" || !over) return;
    sfx.wrong();
    track("game_end", { game_id: "2048", score, best_tile: bestTile(state), moves, won });
  }, [screen, over]); // eslint-disable-line react-hooks/exhaustive-deps -- once per game over

  function onPointerDown(e: ReactPointerEvent) { swipe.current = { x: e.clientX, y: e.clientY }; }
  function onPointerUp(e: ReactPointerEvent) {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    dispatch({ type: "move", dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up" });
  }

  if (screen === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Join the tiles. Reach 2048.</p>
          <p className="mt-1 text-muted">Slide the board. Matching tiles merge into one that’s worth double.</p>
        </div>
        <div className={`${panel} grid gap-3`}>
          <ol className="list-decimal space-y-1.5 pl-5 text-muted">
            <li>Swipe (or use the arrow keys) to slide every tile as far as it will go.</li>
            <li>When two tiles with the same number touch, they merge into one.</li>
            <li>A new tile appears after every move. Keep going until you make 2048.</li>
          </ol>
          <p className="mt-2 flex items-center gap-2 rounded-2xl bg-sun-soft px-4 py-3 font-semibold">
            <Trophy size={18} aria-hidden="true" /> Your best score: {best}
          </p>
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Play</button>
      </Enter>
    );
  }

  return (
    <Enter key="game" className="grid gap-4">
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 rounded-2xl bg-lav-soft px-3 py-2 text-center" aria-live="polite">
          <span className="block text-xs font-bold text-muted">Score</span>
          <span className="block font-display text-xl font-extrabold tabular-nums">{score}</span>
        </p>
        <p className="min-w-0 flex-1 rounded-2xl bg-sun-soft px-3 py-2 text-center">
          <span className="block text-xs font-bold text-muted">Best</span>
          <span className="block font-display text-xl font-extrabold tabular-nums">{Math.max(best, score)}</span>
        </p>
        <button
          type="button" aria-label="Undo the last move" disabled={!state.prev} onClick={() => dispatch({ type: "undo" })}
          className="btn-3d grid size-12 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)]"
        >
          <Undo2 size={20} aria-hidden="true" />
        </button>
        <button
          type="button" aria-label="New game" onClick={() => start(true)}
          className="btn-3d grid size-12 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)]"
        >
          <RotateCcw size={20} aria-hidden="true" />
        </button>
      </div>

      <div
        role="application" aria-label="2048 board. Swipe or use the arrow keys to slide the tiles." data-sfx="off"
        onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (swipe.current = null)}
        className="relative mx-auto aspect-square w-full max-w-sm touch-none select-none rounded-3xl bg-lav-soft p-2 shadow-[0_6px_0_0_var(--line)]"
      >
        <div className="relative size-full">
          {Array.from({ length: SIZE * SIZE }, (_, i) => (
            <div
              key={i} aria-hidden="true" className="absolute"
              style={{ left: `${((i % SIZE) * 100) / SIZE}%`, top: `${(Math.floor(i / SIZE) * 100) / SIZE}%`, width: `${100 / SIZE}%`, height: `${100 / SIZE}%` }}
            >
              <div className="absolute inset-[4%] rounded-2xl bg-card/50" />
            </div>
          ))}
          {ghosts.map((t) => <TileView key={`g${t.id}`} t={t} ghost />)}
          {state.tiles.map((t) => <TileView key={t.id} t={t} />)}
        </div>

        {(over || (won && !keepGoing)) && (
          <div className="absolute inset-0 z-20 grid place-items-center rounded-3xl bg-card/85 p-6 text-center backdrop-blur-[2px]" role="status">
            <div>
              {won && !keepGoing && <Trophy size={44} strokeWidth={1.5} className="mx-auto text-sun" fill="currentColor" aria-hidden="true" />}
              <p className="font-display text-3xl font-extrabold">{won && !keepGoing ? `You made ${GOAL}!` : "No moves left"}</p>
              <p className="mt-1 text-lg">Score <span className="font-bold tabular-nums">{score}</span></p>
              <div className="mt-4 grid gap-2">
                {won && !keepGoing && (
                  <button type="button" className={button("primary", "md")} onClick={() => { sfx.tap(); dispatch({ type: "keep" }); }}>Keep going</button>
                )}
                <button type="button" className={button(won && !keepGoing ? "ghost" : "primary", "md")} onClick={() => start(true)}>
                  <RotateCcw size={18} aria-hidden="true" /> New game
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <p className="text-center text-sm text-muted">Swipe, or use the arrow keys or WASD.</p>
    </Enter>
  );
}
