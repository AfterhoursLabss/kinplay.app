"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, LayoutGrid, Lock, RotateCcw, Star, Trophy, Undo2 } from "lucide-react";
import Enter from "@/components/game/Enter";
import ProgressBar from "@/components/game/ProgressBar";
import ResultCard from "@/components/game/ResultCard";
import Stat from "@/components/game/Stat";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { useSaved } from "@/lib/saved";
import { button, panel } from "@/lib/ui";
import { LEVEL_COUNT, NEW_PROGRESS, TWO_STAR_UNDOS, ballOf, checkProgress, complete, hasStars, isStuck, mazeOf, startLevel, starsFor, step, undo, undoLimit, type Dir, type Play, type Progress } from "./engine";
import MazeView from "./MazeView";

const KEYS: Record<string, Dir> = {
  ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R", w: "U", s: "D", a: "L", d: "R", W: "U", S: "D", A: "L", D: "R",
};
/** How far the finger must be from the ball, in tiles, to paint the next one. Just past the edge of the ball's tile. */
const REACH = 0.55;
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
  // Pointer moves can come faster than React draws, so handlers read the newest state from here.
  const live = useRef(play);
  /** Where the maze's top left tile would be if the finger were holding the ball by its middle. */
  const grab = useRef<{ x: number; y: number } | null>(null);
  function show(p: Play) {
    live.current = p;
    setPlay(p);
  }
  useGamePhase(screen === "start");

  const maze = mazeOf(play.level), limit = undoLimit(play.level), stuck = isStuck(play, maze);

  function start(level: number, replay = false) {
    sfx.select();
    track("game_start", { game_id: "maze-paint", replay, level });
    grab.current = null;
    show(startLevel(level));
    setScreen("game");
  }
  function go(to: "start" | "levels") {
    sfx.tap();
    setScreen(to);
  }

  /** Shows a longer line, with its sounds and result. */
  function paint(after: Play) {
    if (after === live.current) return;
    show(after);
    if (after.phase === "done") {
      sfx.win();
      save(complete(progress, after.level, after.undos));
    } else if (after.phase === "out" || isStuck(after, maze)) sfx.wrong();
    else sfx.flip();
    if (after.phase !== "play") track("game_end", { game_id: "maze-paint", level: after.level, result: after.phase === "done" ? "won" : "lost", undos: after.undos, stars: after.phase === "done" ? starsFor(after.level, after.undos) : 0 });
  }
  function takeBack() {
    const after = undo(live.current, maze);
    if (after === live.current) return;
    sfx.tap();
    grab.current = null;
    show(after);
  }

  // A painted maze shows its result; getting stuck with no undos left starts the level again.
  useEffect(() => {
    if (screen !== "game" || play.phase === "play") return;
    const done = play.phase === "done";
    const id = window.setTimeout(() => { if (done) setScreen("done"); else { grab.current = null; show(startLevel(play.level)); } }, done ? DONE_MS : OUT_MS);
    return () => window.clearTimeout(id);
  }, [screen, play]);

  useEffect(() => {
    if (screen !== "game") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const dir = KEYS[e.key];
      if (dir) { e.preventDefault(); paint(step(live.current, maze, dir)); }
      else if ((e.key === "Backspace" || e.key === "z") && !e.repeat) { e.preventDefault(); takeBack(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /** The ball follows the finger from tile to tile, wherever on the maze the drag began. */
  function onPointerMove(e: PointerEvent) {
    const from = grab.current;
    if (!from) return;
    const n = maze.size, tile = e.currentTarget.clientWidth / n;
    const away = (p: Play) => { const ball = ballOf(p); return [(e.clientX - from.x) / tile - (ball % n), (e.clientY - from.y) / tile - Math.floor(ball / n)]; };
    let p = live.current;
    for (;;) {
      const [dx, dy] = away(p), ways: Dir[] = [];
      if (Math.abs(dx) > REACH) ways.push(dx > 0 ? "R" : "L");
      if (Math.abs(dy) > REACH) ways.push(dy > 0 ? "D" : "U");
      if (Math.abs(dy) > Math.abs(dx)) ways.reverse();
      const next = ways.map((dir) => step(p, maze, dir)).find((q) => q !== p);
      if (!next) break;
      p = next;
    }
    // Something is in the way: forget how far past it the finger went, so turning back works at once.
    const [dx, dy] = away(p), over = (d: number) => d - Math.max(-REACH, Math.min(REACH, d));
    from.x += over(dx) * tile;
    from.y += over(dy) * tile;
    paint(p);
  }

  if (screen === "start") {
    return (
      <Enter key="start" className="mx-auto grid w-full max-w-lg gap-5">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">One line. Paint it all.</p>
          <p className="mt-1 text-muted">Drag to draw, one tile at a time. You can’t cross your own line, so plan your way round.</p>
        </div>
        <div className={`${panel} grid gap-4`}>
          <div>
            <p className="mb-2 flex justify-between font-display font-bold"><span>Levels finished</span><span className="tabular-nums">{finished} of {LEVEL_COUNT}</span></p>
            <ProgressBar value={finished / LEVEL_COUNT} label="Levels finished" />
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-muted">
            <li>Levels 1 to 40: undo as often as you like.</li>
            <li>From level 41, fewer undos earn more stars.</li>
            <li>From level 61, the number of undos is limited.</li>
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
            <h2 className="mb-2 font-display font-bold">Levels {g * 20 + 1} to {g * 20 + 20} <span className="text-sm font-semibold text-muted">{6 + g * 2} by {6 + g * 2}{g > 2 ? ", limited undos" : g > 1 ? ", stars" : ""}</span></h2>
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
    const stars = starsFor(play.level, play.undos), last = play.level === LEVEL_COUNT;
    return (
      <ResultCard
        icon={hasStars(play.level) ? <Stars n={stars} size={48} /> : <Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={last ? "All 100 levels!" : `Level ${play.level} painted!`}
        subtitle={hasStars(play.level) && stars < 3 ? "No undos earns 3 stars." : undefined}
        actions={[
          ...(last ? [] : [{ label: "Next level", onClick: () => start(play.level + 1) }]),
          { label: "Replay", onClick: () => start(play.level, true), icon: <RotateCcw size={18} aria-hidden="true" /> },
          { label: "Back", onClick: () => go("start"), icon: <ChevronLeft size={18} aria-hidden="true" /> },
        ]}
      >
        <dl className="grid grid-cols-2 gap-2">
          <Stat label="Tiles painted" value={maze.open} tone="bg-lav-soft" />
          <Stat label="Undos" value={play.undos} tone="bg-sun-soft" />
        </dl>
      </ResultCard>
    );
  }

  const out = play.phase === "out";
  return (
    <Enter key={`game${play.level}`} className="mx-auto grid w-full max-w-[min(100%,40rem,max(18rem,calc(100dvh-24rem)))] gap-4 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-center lg:gap-8">
      <dl className="grid grid-cols-3 gap-2 lg:col-start-2 lg:self-end">
        <Stat label="Level" value={play.level} tone="bg-lav-soft" />
        <Stat label={limit === null ? "Undos" : "Undos left"} value={limit === null ? play.undos : limit - play.undos} tone="bg-sun-soft" />
        <Stat label="Painted" value={`${Math.floor((play.path.length * 100) / maze.open)}%`} tone="bg-mint-soft" />
      </dl>
      <div
        role="application" aria-label="Maze. Swipe or use the arrow keys to draw the line." data-sfx="off"
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const tile = e.currentTarget.clientWidth / maze.size, ball = ballOf(live.current);
          grab.current = { x: e.clientX - (ball % maze.size) * tile, y: e.clientY - Math.floor(ball / maze.size) * tile };
        }}
        onPointerMove={onPointerMove} onPointerUp={() => (grab.current = null)} onPointerCancel={() => (grab.current = null)}
        className="relative mx-auto w-full touch-none select-none lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-w-[calc(100dvh-8rem)]"
      >
        <MazeView maze={maze} play={play} />
        {out && (
          <div role="status" className="absolute inset-0 grid place-items-center rounded-3xl bg-card/80 p-4 text-center">
            <p className="font-display text-2xl font-extrabold">Stuck, no undos left<span className="mt-1 block font-sans text-base font-semibold text-muted">Starting the level again</span></p>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:col-start-2 lg:grid-cols-1 lg:self-start">
        <p aria-live="polite" className={`col-span-full text-center text-sm lg:order-last ${stuck ? "font-bold text-ink" : "text-muted"}`}>
          {stuck ? "Stuck! Undo or restart." : play.path.length < 2 ? "Drag to draw, or use the arrow keys." : hasStars(play.level) ? `No undos: 3 stars. Up to ${TWO_STAR_UNDOS}: 2 stars.` : "Paint every tile without crossing your line."}
        </p>
        <button type="button" className={button("primary", "md", "col-span-full w-full")} disabled={play.path.length < 2 || play.phase !== "play" || limit === play.undos} onClick={takeBack}><Undo2 size={18} aria-hidden="true" /> Undo</button>
        <button type="button" className={button("ghost", "md", "w-full lg:order-last")} onClick={() => go("start")}><ChevronLeft size={18} aria-hidden="true" /> Back</button>
        <button type="button" className={button("mint", "md", "w-full")} disabled={play.path.length < 2 || play.phase === "done"} onClick={() => start(play.level, true)}><RotateCcw size={18} aria-hidden="true" /> Restart</button>
      </div>
    </Enter>
  );
}
