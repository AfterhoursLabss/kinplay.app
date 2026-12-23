"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, LayoutGrid, Lock, RotateCcw, Star, Trophy } from "lucide-react";
import Enter from "@/components/game/Enter";
import ProgressBar from "@/components/game/ProgressBar";
import ResultCard from "@/components/game/ResultCard";
import Stat from "@/components/game/Stat";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { useSaved } from "@/lib/saved";
import { button, panel } from "@/lib/ui";
import { LEVEL_COUNT, NEW_PROGRESS, bestMoves, checkProgress, complete, hasStars, mazeOf, move, moveLimit, startLevel, starsFor, type Dir, type Play, type Progress } from "./engine";
import MazeView, { ROLL_MS } from "./MazeView";

const KEYS: Record<string, Dir> = {
  ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R", w: "U", s: "D", a: "L", d: "R", W: "U", S: "D", A: "L", D: "R",
};
const SWIPE_PX = 24;
const DONE_MS = 650, OUT_MS = 1500;

function Stars({ n, size }: { n: number; size: number }) {
  return (
    <span className="flex justify-center gap-0.5" role="img" aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((k) => <Star key={k} size={size} strokeWidth={2} aria-hidden="true" className={k <= n ? "text-sun" : "text-line"} fill={k <= n ? "currentColor" : "none"} />)}
    </span>
  );
}

export default function MazePaint() {
  const [stored, save] = useSaved<Progress>("maze-paint", checkProgress);
  const progress = stored ?? NEW_PROGRESS;
  const next = Math.min(progress.unlocked, LEVEL_COUNT), finished = progress.unlocked - 1;
  const [screen, setScreen] = useState<"start" | "levels" | "game" | "done">("start");
  const [play, setPlay] = useState<Play>(() => startLevel(1));
  const [rolling, setRolling] = useState(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const queued = useRef<Dir | null>(null);
  useGamePhase(screen === "start");

  const maze = mazeOf(play.level), limit = moveLimit(play.level);

  function start(level: number, replay = false) {
    sfx.select();
    track("game_start", { game_id: "maze-paint", replay, level });
    queued.current = null;
    setRolling(false);
    setPlay(startLevel(level));
    setScreen("game");
  }
  function go(to: "start" | "levels") {
    sfx.tap();
    setScreen(to);
  }

  /** Rolls the ball. A swipe made while it is still rolling waits its turn. */
  function roll(dir: Dir) {
    if (rolling) { queued.current = dir; return; }
    act(dir);
  }
  function act(dir: Dir) {
    const after = move(play, maze, dir);
    if (after === play) { setRolling(false); return; }
    setPlay(after);
    setRolling(true);
    if (after.phase === "play") sfx.flip();
    if (after.phase === "done") {
      sfx.win();
      save(complete(progress, after.level, after.moves));
    } else if (after.phase === "out") sfx.wrong();
    if (after.phase !== "play") track("game_end", { game_id: "maze-paint", level: after.level, result: after.phase === "done" ? "won" : "lost", moves: after.moves, best_moves: bestMoves(after.level), stars: after.phase === "done" ? starsFor(after.level, after.moves) : 0 });
  }

  // When a roll ends, play the swipe that was waiting, if any.
  const settle = useRef(() => {});
  useEffect(() => {
    settle.current = () => {
      const dir = queued.current;
      queued.current = null;
      if (dir) act(dir); else setRolling(false);
    };
  });
  useEffect(() => {
    if (!rolling) return;
    const id = window.setTimeout(() => settle.current(), (play.roll.length - 1) * ROLL_MS);
    return () => window.clearTimeout(id);
  }, [rolling, play]);

  // A painted maze shows its result; running out of moves starts the level again.
  useEffect(() => {
    if (screen !== "game" || play.phase === "play") return;
    const wait = (play.roll.length - 1) * ROLL_MS, done = play.phase === "done";
    const id = window.setTimeout(() => { if (done) setScreen("done"); else setPlay(startLevel(play.level)); }, wait + (done ? DONE_MS : OUT_MS));
    return () => window.clearTimeout(id);
  }, [screen, play]);

  useEffect(() => {
    if (screen !== "game") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const dir = KEYS[e.key];
      if (!dir) return;
      e.preventDefault();
      if (!e.repeat) roll(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function onPointerMove(e: PointerEvent) {
    const from = swipe.current;
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    swipe.current = null; // one roll per swipe
    roll(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : dy > 0 ? "D" : "U");
  }

  if (screen === "start") {
    return (
      <Enter key="start" className="mx-auto grid w-full max-w-lg gap-5">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Roll the ball. Paint it all.</p>
          <p className="mt-1 text-muted">Swipe to roll. The ball only stops at a wall, so plan your way round.</p>
        </div>
        <div className={`${panel} grid gap-4`}>
          <div>
            <p className="mb-2 flex justify-between font-display font-bold"><span>Levels finished</span><span className="tabular-nums">{finished} of {LEVEL_COUNT}</span></p>
            <ProgressBar value={finished / LEVEL_COUNT} label="Levels finished" />
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-muted">
            <li>Levels 1 to 40: take as many moves as you like.</li>
            <li>From level 41, fewer moves earn more stars.</li>
            <li>From level 61, the number of moves is limited.</li>
          </ul>
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start(next)}>Play <span className="text-base font-semibold opacity-90">level {next}</span></button>
          <button type="button" className={button("ghost", "lg", "w-full")} onClick={() => go("levels")}><LayoutGrid size={20} aria-hidden="true" /> Levels</button>
        </div>
      </Enter>
    );
  }

  if (screen === "levels") {
    return (
      <Enter key="levels" className="mx-auto grid w-full max-w-3xl gap-4">
        <div className="flex items-center justify-between gap-3">
          <button type="button" className={button("ghost", "sm", "min-h-11")} onClick={() => go("start")}><ChevronLeft size={18} aria-hidden="true" /> Back</button>
          <p className="font-display text-lg font-bold">{finished} of {LEVEL_COUNT} finished</p>
        </div>
        {[0, 1, 2, 3, 4].map((g) => (
          <section key={g} aria-label={`Levels ${g * 20 + 1} to ${g * 20 + 20}`}>
            <h2 className="mb-2 font-display font-bold">Levels {g * 20 + 1} to {g * 20 + 20} <span className="text-sm font-semibold text-muted">{6 + g * 2} by {6 + g * 2}{g > 2 ? ", limited moves" : g > 1 ? ", stars" : ""}</span></h2>
            <ol className="grid grid-cols-5 gap-2 sm:grid-cols-10">
              {Array.from({ length: 20 }, (_, i) => g * 20 + i + 1).map((l) => {
                const locked = l > progress.unlocked, done = l < progress.unlocked;
                return (
                  <li key={l}>
                    <button
                      type="button" disabled={locked} onClick={() => start(l, done)} aria-label={`Level ${l}, ${locked ? "locked" : done ? `finished${hasStars(l) ? `, ${progress.stars[l] ?? 0} of 3 stars` : ""}` : "next"}`}
                      className={`btn-3d grid h-14 w-full place-content-center justify-items-center gap-0.5 rounded-2xl border-2 font-display font-extrabold [--depth:3px] ${
                        locked ? "border-line bg-card text-muted opacity-60 [--edge:var(--line)]" : done ? "border-(--mint-edge) bg-mint text-night [--edge:var(--mint-edge)]" : "border-lav-strong bg-lav-strong text-white [--edge:var(--lav-edge)]"}`}
                    >
                      {locked ? <Lock size={14} aria-hidden="true" /> : null}
                      <span className={locked ? "text-xs" : "text-lg leading-none"}>{l}</span>
                      {done && hasStars(l) && (
                        <span className="flex" aria-hidden="true">{[1, 2, 3].map((k) => <Star key={k} size={11} fill={k <= (progress.stars[l] ?? 0) ? "currentColor" : "none"} />)}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </Enter>
    );
  }

  if (screen === "done") {
    const stars = starsFor(play.level, play.moves), last = play.level === LEVEL_COUNT;
    return (
      <ResultCard
        icon={hasStars(play.level) ? <Stars n={stars} size={48} /> : <Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={last ? "All 100 levels!" : `Level ${play.level} painted!`}
        subtitle={hasStars(play.level) && stars < 3 ? `${bestMoves(play.level)} moves or fewer earns 3 stars.` : undefined}
        actions={[
          ...(last ? [] : [{ label: "Next level", onClick: () => start(play.level + 1) }]),
          { label: "Replay", onClick: () => start(play.level, true), icon: <RotateCcw size={18} aria-hidden="true" /> },
          { label: "Back", onClick: () => go("start"), icon: <ChevronLeft size={18} aria-hidden="true" /> },
        ]}
      >
        <dl className="grid grid-cols-2 gap-2">
          <Stat label="Your moves" value={play.moves} tone="bg-lav-soft" />
          <Stat label="Best moves" value={bestMoves(play.level)} tone="bg-sun-soft" />
        </dl>
      </ResultCard>
    );
  }

  const out = play.phase === "out";
  return (
    <Enter key={`game${play.level}`} className="mx-auto grid w-full max-w-[min(100%,40rem,max(18rem,calc(100dvh-20rem)))] gap-4 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-center lg:gap-8">
      <dl className="grid grid-cols-3 gap-2 lg:col-start-2 lg:self-end">
        <Stat label="Level" value={play.level} tone="bg-lav-soft" />
        <Stat label={limit === null ? "Moves" : "Moves left"} value={limit === null ? play.moves : limit - play.moves} tone="bg-sun-soft" />
        <Stat label="Painted" value={`${Math.floor((play.painted.filter(Boolean).length * 100) / maze.open)}%`} tone="bg-mint-soft" />
      </dl>
      <div
        role="application" aria-label="Maze. Swipe or use the arrow keys to roll the ball." data-sfx="off"
        onPointerDown={(e) => { if (e.isPrimary) { e.currentTarget.setPointerCapture(e.pointerId); swipe.current = { x: e.clientX, y: e.clientY }; } }}
        onPointerMove={onPointerMove} onPointerUp={() => (swipe.current = null)} onPointerCancel={() => (swipe.current = null)}
        className="relative mx-auto w-full touch-none select-none lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-w-[calc(100dvh-8rem)]"
      >
        <MazeView maze={maze} play={play} />
        {out && (
          <div role="status" className="absolute inset-0 grid place-items-center rounded-3xl bg-card/80 p-4 text-center">
            <p className="font-display text-2xl font-extrabold">Out of moves<span className="mt-1 block font-sans text-base font-semibold text-muted">Starting the level again</span></p>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:col-start-2 lg:grid-cols-1 lg:self-start">
        <p className="col-span-full text-center text-sm text-muted lg:order-last">
          {hasStars(play.level) ? `${bestMoves(play.level)} moves or fewer earns 3 stars.` : play.moves ? "Paint every square." : "Swipe, or use the arrow keys."}
        </p>
        <button type="button" className={button("ghost", "md", "w-full lg:order-last")} onClick={() => go("start")}><ChevronLeft size={18} aria-hidden="true" /> Back</button>
        <button type="button" className={button("mint", "md", "w-full")} disabled={!play.moves || play.phase === "done"} onClick={() => start(play.level, true)}><RotateCcw size={18} aria-hidden="true" /> Restart</button>
      </div>
    </Enter>
  );
}
