"use client";
import { useEffect, useReducer, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Pause, Play, RotateCcw, Trophy } from "lucide-react";
import Enter from "@/components/game/Enter";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import { track } from "@/lib/analytics";
import { useBestScore } from "@/lib/bestScore";
import { sfx } from "@/lib/feedback";
import { LEVELS, type Level } from "@/lib/levels";
import { randomSeed } from "@/lib/prng";
import { button, panel } from "@/lib/ui";
import { newGame, reduce, speedMs, type Dir } from "./engine";
import { useGamePhase } from "@/lib/gamePhase";
import OnlineButton from "@/components/online/OnlineButton";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import type { RaceMode } from "@/components/online/RaceRoom";
import PlayOnline from "./PlayOnline";

const COLS = 15;
const ROWS = 15;
const BASE_MS: Record<Level, number> = { Easy: 170, Medium: 130, Hard: 95 };
const WALLS = ["Solid", "Wrap"] as const;
const SPEED_HELP: Record<Level, string> = { Easy: "A relaxed pace.", Medium: "A steady pace.", Hard: "Fast from the start." };
const KEYS: Record<string, Dir> = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right",
};
const EYES: Record<Dir, [string, string][]> = {
  right: [["62%", "22%"], ["62%", "62%"]], left: [["14%", "22%"], ["14%", "62%"]],
  up: [["22%", "14%"], ["62%", "14%"]], down: [["22%", "62%"], ["62%", "62%"]],
};
const SWIPE_PX = 22;

/** Race settings when playing online: everyone starts from the same seed with the same speed and walls. */
export interface SnakeRace extends RaceMode { level: Level; wrap: boolean }

export default function Snake({ race }: { race?: SnakeRace } = {}) {
  const [chosenDifficulty, setDifficulty] = useState<Level>("Easy");
  const [chosenWalls, setWalls] = useState<(typeof WALLS)[number]>("Solid");
  const difficulty = race?.level ?? chosenDifficulty;
  const walls = race ? (race.wrap ? "Wrap" : "Solid") : chosenWalls;
  const [screen, setScreen] = useState<"setup" | "game">(race ? "game" : "setup");
  const [game, dispatch] = useReducer(reduce, undefined, () => newGame({ cols: COLS, rows: ROWS, wrap: race?.wrap ?? false }, race?.seed ?? 1));
  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  const [best, submitBest] = useBestScore(`snake:${difficulty}:${walls}`);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const { status, ticks, score } = game;
  useGamePhase(screen === "setup" && !race && !online && !invite);

  function start(replay = false) {
    sfx.select();
    track("game_start", { game_id: "snake", replay, difficulty, walls });
    dispatch({ type: "new", opts: { cols: COLS, rows: ROWS, wrap: walls === "Wrap" }, seed: randomSeed() });
    setScreen("game");
  }

  // The game loop: each tick schedules the next one, faster as the score grows.
  useEffect(() => {
    if (screen !== "game" || status !== "playing") return;
    const id = window.setTimeout(() => dispatch({ type: "step" }), speedMs(BASE_MS[difficulty], score));
    return () => window.clearTimeout(id);
  }, [screen, status, ticks, score, difficulty]);

  // Keyboard: arrows or WASD to steer, space or P to pause.
  useEffect(() => {
    if (screen !== "game") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const dir = KEYS[e.key];
      if (dir) { e.preventDefault(); dispatch({ type: "turn", dir }); return; }
      if (e.key === " " || e.key === "p" || e.key === "P") {
        e.preventDefault();
        dispatch({ type: status === "paused" ? "resume" : "pause" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, status]);

  // Pause when the tab is hidden so the snake doesn't crash while you're away.
  useEffect(() => {
    const onHide = () => { if (document.hidden) dispatch({ type: "pause" }); };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  // Eating.
  useEffect(() => { if (score > 0) sfx.correct(); }, [score]);

  // In a race, tell the room whenever the score changes or the game ends.
  const finished = status === "over" || status === "won";
  const report = useRef(race?.onProgress);
  useEffect(() => { report.current = race?.onProgress; });
  useEffect(() => { report.current?.(score, finished); }, [score, finished]);

  // Game over.
  useEffect(() => {
    if (screen !== "game" || (status !== "over" && status !== "won")) return;
    submitBest(score);
    (status === "won" ? sfx.win : sfx.wrong)();
    if (race) return;
    track("game_end", { game_id: "snake", score, difficulty, walls, result: status, cause: game.cause, length: game.snake.length });
  }, [screen, status]); // eslint-disable-line react-hooks/exhaustive-deps -- fire once per ending, not on every score change

  function onPointerDown(e: ReactPointerEvent) {
    swipe.current = { x: e.clientX, y: e.clientY };
  }
  function onPointerMove(e: ReactPointerEvent) {
    const from = swipe.current;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    dispatch({ type: "turn", dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up" });
    swipe.current = { x: e.clientX, y: e.clientY }; // allows a chain of swipes without lifting the finger
  }

  if (!race && (online || invite)) return <PlayOnline initialCode={invite} onExit={() => { setOnline(false); clearInvite(); }} />;

  if (screen === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Eat, grow, don’t crash.</p>
          <p className="mt-1 text-muted">Guide the snake to the apples. Every apple makes it longer and faster.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <div>
            <Segmented label="Speed" options={LEVELS} value={difficulty} onChange={setDifficulty} />
            <p className="mt-2 text-sm text-muted">{SPEED_HELP[difficulty]}</p>
          </div>
          <div>
            <Segmented label="Walls" options={WALLS} value={walls} onChange={setWalls} />
            <p className="mt-2 text-sm text-muted">
              {walls === "Solid" ? "Hitting a wall ends the game." : "Go through an edge and come out the other side."}
            </p>
          </div>
          <p className="flex items-center gap-2 rounded-2xl bg-sun-soft px-4 py-3 font-semibold">
            <Trophy size={18} aria-hidden="true" /> Your best on this setting: {best}
          </p>
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Play</button>
          <OnlineButton onClick={() => setOnline(true)} />
        </div>
      </Enter>
    );
  }

  const over = status === "over" || status === "won";

  if (over && race) {
    return (
      <div className={`${panel} grid gap-2 text-center`} role="status">
        <p className="font-display text-2xl font-extrabold">{status === "won" ? "You filled the board!" : game.cause === "wall" ? "You hit the wall." : "You ran into yourself."}</p>
        <p className="text-muted">Your score: <span className="font-display text-2xl font-extrabold text-ink">{score}</span></p>
        <p className="text-sm text-muted">Waiting for the others to finish…</p>
      </div>
    );
  }

  if (over) {
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={status === "won" ? "You filled the board!" : "Game over"}
        subtitle={game.cause === "wall" ? "You hit the wall." : game.cause === "self" ? "You ran into yourself." : undefined}
        actions={[
          { label: "Play again", onClick: () => start(true), icon: <RotateCcw size={18} aria-hidden="true" /> },
          { label: "Change setup", onClick: () => { sfx.tap(); setScreen("setup"); } },
        ]}
      >
        <dl className="grid grid-cols-3 gap-2">
          {[["Score", score], ["Best", Math.max(best, score)], ["Length", game.snake.length]].map(([label, value]) => (
            <div key={label as string} className="rounded-2xl bg-lav-soft px-2 py-3">
              <dt className="text-xs font-bold text-muted">{label}</dt>
              <dd className="font-display text-2xl font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {score > 0 && score >= best && <p className="-mt-2 font-bold text-lav-text">New best!</p>}
      </ResultCard>
    );
  }

  const chevron = (dir: Dir, Icon: typeof ChevronUp, label: string, pos: string) => (
    <button
      type="button" aria-label={label} onPointerDown={(e) => { e.preventDefault(); dispatch({ type: "turn", dir }); }}
      className={`btn-3d grid size-16 touch-none place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:4px] [--edge:var(--line)] ${pos}`}
    >
      <Icon size={30} strokeWidth={2.5} aria-hidden="true" />
    </button>
  );

  return (
    <Enter key="game" className="grid gap-4">
      <div className="mx-auto flex w-full items-center justify-between gap-3" style={{ maxWidth: "min(100%, 46rem, calc(100dvh - 17rem))" }}>
        <div className="flex gap-3">
          <p className="rounded-2xl bg-lav-soft px-4 py-2 text-lg font-bold" aria-live="polite">Score <span className="tabular-nums">{score}</span></p>
          <p className="flex items-center gap-1.5 rounded-2xl bg-sun-soft px-4 py-2 text-lg font-bold">
            <Trophy size={16} aria-hidden="true" /> <span className="tabular-nums">{Math.max(best, score)}</span>
          </p>
        </div>
        <button
          type="button" aria-label={status === "paused" ? "Resume" : "Pause"} disabled={over || status === "ready"}
          onClick={() => dispatch({ type: status === "paused" ? "resume" : "pause" })}
          className="btn-3d grid size-11 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)]"
        >
          {status === "paused" ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
        </button>
      </div>

      <div
        role="application" aria-label="Snake board. Steer with the arrow keys, swipes or the on-screen arrows."
        data-sfx="off" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => (swipe.current = null)} onPointerCancel={() => (swipe.current = null)}
        className="relative mx-auto aspect-square touch-none select-none overflow-hidden rounded-3xl border-2 border-line"
        style={{
          width: "min(100%, 46rem, calc(100dvh - 17rem))", minWidth: "min(100%, 18rem)",
          backgroundImage: "repeating-conic-gradient(var(--mint-soft) 0% 25%, color-mix(in srgb, var(--mint-soft) 65%, var(--card)) 0% 50%)",
          backgroundSize: `${200 / COLS}% ${200 / ROWS}%`,
        }}
      >
        {game.food && (
          <div className="absolute" style={{ left: `${(game.food.x * 100) / COLS}%`, top: `${(game.food.y * 100) / ROWS}%`, width: `${100 / COLS}%`, height: `${100 / ROWS}%` }}>
            <div className="absolute inset-[14%] rounded-full bg-pink shadow-[inset_-2px_-2px_0_rgba(41,38,56,0.18)] motion-safe:animate-pulse" />
          </div>
        )}
        {game.snake.map((p, i) => (
          <div
            key={i} className="absolute"
            style={{ left: `${(p.x * 100) / COLS}%`, top: `${(p.y * 100) / ROWS}%`, width: `${100 / COLS}%`, height: `${100 / ROWS}%` }}
          >
            <div className={`absolute inset-[5%] ${i === 0 ? "rounded-[38%] bg-lav-strong" : "rounded-[30%] bg-lav"}`}>
              {i === 0 && EYES[game.dir].map(([left, top]) => (
                <span key={left + top} className="absolute size-[26%] rounded-full bg-white" style={{ left, top }}>
                  <span className="absolute left-[38%] top-[38%] size-[40%] rounded-full bg-night" />
                </span>
              ))}
            </div>
          </div>
        ))}

        {status === "ready" && (
          <button
            type="button" onClick={() => dispatch({ type: "turn", dir: game.dir })}
            className="absolute inset-0 grid place-items-center bg-card/70 p-6 text-center backdrop-blur-[2px]"
          >
            <span>
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-lav-strong text-white"><Play size={26} aria-hidden="true" /></span>
              <span className="mt-3 block font-display text-xl font-extrabold">Tap to start</span>
              <span className="mt-1 block text-sm text-muted">Swipe, use the arrows, or press an arrow key</span>
            </span>
          </button>
        )}
        {status === "paused" && (
          <div className="absolute inset-0 grid place-items-center bg-card/80 p-6 text-center backdrop-blur-[2px]">
            <div>
              <p className="font-display text-3xl font-extrabold">Paused</p>
              <button type="button" className={button("primary", "md", "mt-4")} onClick={() => dispatch({ type: "resume" })}>
                <Play size={18} aria-hidden="true" /> Resume
              </button>
            </div>
          </div>
        )}
      </div>

      {/* On-screen arrows for phones; hidden when a mouse or trackpad is the main input. */}
      <div data-sfx="off" className="mx-auto grid grid-cols-3 gap-2 [@media(pointer:fine)]:hidden" aria-label="Steering arrows">
        {chevron("up", ChevronUp, "Up", "col-start-2")}
        {chevron("left", ChevronLeft, "Left", "col-start-1 row-start-2")}
        {chevron("right", ChevronRight, "Right", "col-start-3 row-start-2")}
        {chevron("down", ChevronDown, "Down", "col-start-2 row-start-3")}
      </div>
      <p className="hidden text-center text-sm text-muted [@media(pointer:fine)]:block">Arrow keys or WASD to steer, space to pause.</p>
    </Enter>
  );
}
