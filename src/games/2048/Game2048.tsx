"use client";
import { useEffect, useReducer, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { motion } from "framer-motion";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, RotateCcw, Trophy, Undo2 } from "lucide-react";
import Enter from "@/components/game/Enter";
import ResultCard from "@/components/game/ResultCard";
import { track } from "@/lib/analytics";
import { useBestScore } from "@/lib/bestScore";
import { sfx } from "@/lib/feedback";
import { randomSeed } from "@/lib/prng";
import { button, panel } from "@/lib/ui";
import { GOAL, SIZE, bestTile, clearGhosts, keepPlaying, move, newGame, undo, type Dir, type State, type Tile } from "./engine";
import { useGamePhase } from "@/lib/gamePhase";
import OnlineButton from "@/components/online/OnlineButton";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import type { RaceMode } from "@/components/online/RaceRoom";
import PlayOnline from "./PlayOnline";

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

/** A tiny example tile for the how-to-play illustration. */
function Mini({ v }: { v: number }) {
  return v ? (
    <span className={`grid size-11 place-items-center rounded-xl border-2 border-line font-display text-lg font-extrabold ${tileStyle(v)}`}>{v}</span>
  ) : (
    <span className="size-11 rounded-xl bg-card/50" />
  );
}

/** Before and after one move, so it's obvious that every tile slides together and equal tiles merge. */
function Example() {
  return (
    <figure className="grid gap-2 rounded-2xl bg-lav-soft p-4" aria-label="Example: pressing left slides every tile left and merges the two 2s into a 4">
      <div className="flex items-center justify-between gap-2">
        <span className="w-14 text-xs font-bold text-muted">Before</span>
        <div className="flex gap-1.5"><Mini v={2} /><Mini v={2} /><Mini v={4} /><Mini v={0} /></div>
      </div>
      <div className="flex items-center justify-center gap-2 text-sm font-bold text-lav-text">
        <ChevronDown size={16} aria-hidden="true" /> press left (or A): every tile slides left <ChevronDown size={16} aria-hidden="true" />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="w-14 text-xs font-bold text-muted">After</span>
        <div className="flex gap-1.5"><Mini v={4} /><Mini v={4} /><Mini v={0} /><Mini v={0} /></div>
      </div>
      <figcaption className="text-sm text-muted">The two 2s touched, so they merged into a 4. A new tile then appears somewhere on the board.</figcaption>
    </figure>
  );
}

const Key = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-grid min-w-7 place-items-center rounded-lg border-2 border-line bg-card px-1.5 py-0.5 font-sans text-xs font-bold shadow-[0_2px_0_0_var(--line)]">{children}</kbd>
);

/** In an online race, the board starts from the shared seed and undo / new game are off. */
export default function Game2048({ race }: { race?: RaceMode } = {}) {
  const [screen, setScreen] = useState<"setup" | "game">(race ? "game" : "setup");
  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  useGamePhase(screen === "setup" && !race && !online && !invite);
  const [state, dispatch] = useReducer(reduce, undefined, () => newGame(race?.seed ?? 1));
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

  useEffect(() => {
    if (screen !== "game" || !won || keepGoing) return;
    sfx.win();
    if (race) dispatch({ type: "keep" }); // a race carries on past 2048
  }, [screen, won, keepGoing, race]);

  // In a race, tell the room whenever the score changes or no moves are left.
  const report = useRef(race?.onProgress);
  useEffect(() => { report.current = race?.onProgress; });
  useEffect(() => { report.current?.(score, over); }, [score, over]);

  useEffect(() => {
    if (screen !== "game" || !over) return;
    sfx.wrong();
    if (race) return;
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

  if (!race && (online || invite)) return <PlayOnline initialCode={invite} onExit={() => { setOnline(false); clearInvite(); }} />;

  if (screen === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Join the tiles. Reach 2048.</p>
          <p className="mt-1 text-muted">Slide the board. Matching tiles merge into one that’s worth double.</p>
        </div>
        <div className={`${panel} grid gap-4`}>
          <p className="font-semibold">Every move slides <span className="text-lav-text">all the tiles at once</span>, in the direction you choose, as far as they can go. You can’t move one tile on its own. That’s the whole idea.</p>
          <Example />
          <ol className="list-decimal space-y-1.5 pl-5 text-muted">
            <li>Pick a direction with the arrow keys, <Key>W</Key> <Key>A</Key> <Key>S</Key> <Key>D</Key>, a swipe, or the on-screen arrows.</li>
            <li>Tiles with the <strong>same number</strong> that touch merge into one tile with double the value.</li>
            <li>Keep merging to make a <strong>2048</strong> tile. The game ends when the board is full and nothing can merge.</li>
          </ol>
          <p className="flex items-center gap-2 rounded-2xl bg-sun-soft px-4 py-3 font-semibold">
            <Trophy size={18} aria-hidden="true" /> Your best score: {best}
          </p>
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Play</button>
          <OnlineButton onClick={() => setOnline(true)} />
        </div>
      </Enter>
    );
  }

  if (over && race) {
    return (
      <div className={`${panel} grid gap-2 text-center`} role="status">
        <p className="font-display text-2xl font-extrabold">No moves left</p>
        <p className="text-muted">Your score: <span className="font-display text-2xl font-extrabold text-ink">{score}</span> · top tile {bestTile(state)}</p>
        <p className="text-sm text-muted">Waiting for the others to finish…</p>
      </div>
    );
  }

  if (!race && (over || (won && !keepGoing))) {
    const reached = won && !keepGoing;
    return (
      <ResultCard
        icon={reached ? <Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" /> : undefined}
        title={reached ? `You made ${GOAL}!` : "No moves left"}
        subtitle={reached ? "Keep going for a higher score, or start again." : "The board is full and nothing can merge."}
        actions={reached
          ? [
              { label: "Keep going", onClick: () => { sfx.tap(); dispatch({ type: "keep" }); } },
              { label: "New game", onClick: () => start(true), icon: <RotateCcw size={18} aria-hidden="true" /> },
            ]
          : [
              { label: "New game", onClick: () => start(true), icon: <RotateCcw size={18} aria-hidden="true" /> },
              ...(state.prev ? [{ label: "Undo last move", onClick: () => { sfx.tap(); dispatch({ type: "undo" }); }, icon: <Undo2 size={18} aria-hidden="true" /> }] : []),
            ]}
      >
        <dl className="grid grid-cols-3 gap-2">
          {[["Score", score], ["Best", Math.max(best, score)], ["Top tile", bestTile(state)]].map(([label, value]) => (
            <div key={label as string} className="rounded-2xl bg-lav-soft px-2 py-3">
              <dt className="text-xs font-bold text-muted">{label}</dt>
              <dd className="font-display text-2xl font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </ResultCard>
    );
  }

  const arrow = (dir: Dir, Icon: typeof ChevronUp, label: string, pos: string) => (
    <button
      type="button" aria-label={label} onPointerDown={(e) => { e.preventDefault(); dispatch({ type: "move", dir }); }}
      className={`btn-3d grid size-12 touch-none place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)] ${pos}`}
    >
      <Icon size={24} strokeWidth={2.5} aria-hidden="true" />
    </button>
  );

  return (
    <Enter key="game" className="grid gap-4">
      <div className="mx-auto flex w-full items-center gap-2" style={{ maxWidth: "min(100%, 38rem, calc(100dvh - 25rem))" }}>
        <p className="min-w-0 flex-1 rounded-2xl bg-lav-soft px-3 py-2 text-center" aria-live="polite">
          <span className="block text-xs font-bold text-muted">Score</span>
          <span className="block font-display text-xl font-extrabold tabular-nums">{score}</span>
        </p>
        <p className="min-w-0 flex-1 rounded-2xl bg-sun-soft px-3 py-2 text-center">
          <span className="block text-xs font-bold text-muted">Best</span>
          <span className="block font-display text-xl font-extrabold tabular-nums">{Math.max(best, score)}</span>
        </p>
        {!race && <button
          type="button" aria-label="Undo the last move" disabled={!state.prev} onClick={() => dispatch({ type: "undo" })}
          className="btn-3d grid size-12 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)]"
        >
          <Undo2 size={20} aria-hidden="true" />
        </button>}
        {!race && <button
          type="button" aria-label="New game" onClick={() => start(true)}
          className="btn-3d grid size-12 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)]"
        >
          <RotateCcw size={20} aria-hidden="true" />
        </button>}
      </div>

      <div
        role="application" aria-label="2048 board. Swipe or use the arrow keys to slide the tiles." data-sfx="off"
        onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (swipe.current = null)}
        className="relative mx-auto aspect-square touch-none select-none rounded-3xl bg-lav-soft p-2 shadow-[0_6px_0_0_var(--line)]"
        style={{ width: "min(100%, 38rem, calc(100dvh - 25rem))", minWidth: "min(100%, 18rem)" }}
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

      </div>
      <p className="text-center text-sm text-muted">
        Every move slides <strong>all</strong> the tiles the same way. Same numbers merge.
      </p>
      <div data-sfx="off" className="mx-auto grid grid-cols-3 gap-2" aria-label="Move the tiles">
        {arrow("up", ChevronUp, "Slide up", "col-start-2")}
        {arrow("left", ChevronLeft, "Slide left", "col-start-1 row-start-2")}
        {arrow("down", ChevronDown, "Slide down", "col-start-2 row-start-2")}
        {arrow("right", ChevronRight, "Slide right", "col-start-3 row-start-2")}
      </div>
      <p className="hidden text-center text-xs text-muted [@media(pointer:fine)]:block">
        Keys: <Key>W</Key> <Key>A</Key> <Key>S</Key> <Key>D</Key> or the arrow keys. Swipe on touch screens.
      </p>
    </Enter>
  );
}
