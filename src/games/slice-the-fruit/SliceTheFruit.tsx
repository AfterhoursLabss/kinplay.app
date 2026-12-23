"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Bomb, ChevronLeft, Pause, Play, RotateCcw, Trophy, X } from "lucide-react";
import Enter from "@/components/game/Enter";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import Stat from "@/components/game/Stat";
import { track } from "@/lib/analytics";
import { useBestScore } from "@/lib/bestScore";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { randomSeed } from "@/lib/prng";
import { button, panel } from "@/lib/ui";
import { EffectArt, ItemArt } from "./art";
import { BOMB_PENALTY, HEIGHT, MAX_MISSES, MODES, endSwipe, newGame, resize, slice, step, type Game, type Mode } from "./engine";

const MODE_HELP: Record<Mode, string> = {
  Classic: "No time limit. Three missed fruits or one bomb ends the game.",
  Timed: `60 seconds. Missed fruit is fine, but a bomb costs ${BOMB_PENALTY} points.`,
  Relaxed: "90 seconds of fruit. No bombs, nothing to lose.",
};
const WHY = { misses: "Three fruits got away.", bomb: "You sliced a bomb.", time: "Time is up." };
/** How long a point stays in the swipe trail. */
const TRAIL_MS = 130;
const RESULT_MS = 1000;

interface Point { x: number; y: number; t: number }

export default function SliceTheFruit() {
  const [mode, setMode] = useState<Mode>("Classic");
  const [game, setGame] = useState<Game | null>(null);
  const [paused, setPaused] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [trail, setTrail] = useState<Point[]>([]);
  const [record, setRecord] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [classic, submitClassic] = useBestScore("slice-the-fruit:Classic");
  const [timed, submitTimed] = useBestScore("slice-the-fruit:Timed");
  const [relaxed, submitRelaxed] = useBestScore("slice-the-fruit:Relaxed");
  const best: Record<Mode, number> = { Classic: classic, Timed: timed, Relaxed: relaxed };
  const submit = { Classic: submitClassic, Timed: submitTimed, Relaxed: submitRelaxed };
  useGamePhase(!game);

  function start(replay = false) {
    sfx.go();
    track("game_start", { game_id: "slice-the-fruit", replay, mode });
    last.current = null;
    setGame(newGame(mode, 60, randomSeed())); // the real width comes from the screen as soon as it is drawn
    setPaused(false);
    setShowResult(false);
    setTrail([]);
    setRecord(false);
  }
  function back() {
    sfx.tap();
    setGame(null);
  }

  const on = !!game && !showResult, running = on && !paused, over = !!game?.over;

  // The play area is 100 units high and as wide as its shape on screen makes it.
  useEffect(() => {
    const el = area.current;
    if (!on || !el) return;
    const watch = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width && height) setGame((g) => g && resize(g, (width / height) * HEIGHT));
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [on]);

  useEffect(() => {
    if (!running) return;
    let id = 0, before = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - before) / 1000)); // a slow frame never makes fruit jump
      before = now;
      setGame((g) => g && step(g, dt));
      setTrail((t) => (t.length ? t.filter((p) => now - p.t < TRAIL_MS) : t));
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [running]);

  useEffect(() => {
    if (!on || over) return;
    const onHide = () => { if (document.hidden) setPaused(true); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "p" || e.key === "P" || e.key === "Escape") setPaused((p) => !p); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("keydown", onKey); };
  }, [on, over]);

  const sliced = game?.sliced ?? 0, bombs = game?.bombs ?? 0, misses = game?.misses ?? 0, streak = game?.swipe?.count ?? 0;
  useEffect(() => { if (sliced) sfx.pop(streak * 2); }, [sliced]); // eslint-disable-line react-hooks/exhaustive-deps -- once per fruit, higher through a swipe
  useEffect(() => { if (bombs) sfx.boom(); }, [bombs]);
  useEffect(() => { if (misses) sfx.wrong(); }, [misses]);

  useEffect(() => {
    if (!over || !game) return;
    submit[game.mode](game.score);
    if (game.why === "time") sfx.win();
    track("game_end", { game_id: "slice-the-fruit", mode: game.mode, score: game.score, reason: game.why, fruits: game.sliced, best_combo: game.bestCombo });
    const beat = game.score > best[game.mode] && best[game.mode] > 0;
    const id = window.setTimeout(() => { setRecord(beat); setShowResult(true); }, RESULT_MS);
    return () => window.clearTimeout(id);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps -- once per ending, with the best score from before it

  /** A pointer position in play-area units. */
  function at(e: PointerEvent) {
    const box = area.current!.getBoundingClientRect(), k = HEIGHT / box.height;
    return { x: (e.clientX - box.left) * k, y: (e.clientY - box.top) * k };
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || paused) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = at(e);
    setTrail([{ ...last.current, t: performance.now() }]);
  }
  function drag(e: PointerEvent) {
    const from = last.current;
    if (!from || !e.isPrimary || paused) return;
    const to = at(e);
    last.current = to;
    setTrail((t) => [...t, { ...to, t: performance.now() }]);
    setGame((g) => g && slice(g, from.x, from.y, to.x, to.y));
  }
  function up(e: PointerEvent) {
    if (!e.isPrimary || !last.current) return;
    last.current = null;
    setGame((g) => g && endSwipe(g));
  }

  if (!game) {
    return (
      <Enter key="start" className="mx-auto my-auto grid w-full max-w-lg gap-5">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Swipe. Slice. Splash.</p>
          <p className="mt-1 text-muted">Slice the fruit before it falls. Three or more in one swipe is a combo.</p>
        </div>
        <div className={`${panel} grid gap-3`}>
          <Segmented label="Mode" options={MODES} value={mode} onChange={setMode} />
          <p className="min-h-10 text-sm text-muted">{MODE_HELP[mode]}</p>
          {mode !== "Relaxed" && <p className="flex items-center gap-2 rounded-2xl bg-pink-soft px-4 py-3 text-sm font-semibold"><Bomb size={18} className="shrink-0" aria-hidden="true" /> Keep away from the dark bombs with a cross.</p>}
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Play</button>
        <div>
          <p className="mb-2 text-center font-display font-bold">Best scores</p>
          <dl className="grid grid-cols-3 gap-2">
            <Stat label="Classic" value={classic} tone="bg-pink-soft" />
            <Stat label="Timed" value={timed} tone="bg-sun-soft" />
            <Stat label="Relaxed" value={relaxed} tone="bg-mint-soft" />
          </dl>
        </div>
      </Enter>
    );
  }

  if (showResult) {
    return (
      <div className="my-auto">
        <ResultCard
          icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
          title={record ? "New best!" : game.why === "time" ? "Time’s up!" : "Game over"} subtitle={`${WHY[game.why ?? "time"]} You sliced ${game.sliced} ${game.sliced === 1 ? "fruit" : "fruits"}.`}
          actions={[
            { label: "Play again", onClick: () => start(true), icon: <RotateCcw size={20} aria-hidden="true" /> },
            { label: "Back", onClick: back, icon: <ChevronLeft size={18} aria-hidden="true" /> },
          ]}
        >
          <dl className="grid grid-cols-3 gap-2">
            <Stat label="Score" value={game.score} tone="bg-lav-soft" />
            <Stat label="Best score" value={Math.max(best[game.mode], game.score)} tone="bg-sun-soft" />
            <Stat label="Best combo" value={game.bestCombo} tone="bg-mint-soft" />
          </dl>
        </ResultCard>
      </div>
    );
  }

  const trailD = trail.length > 1 ? `M${trail.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}` : "";
  return (
    <Enter key="game" className="flex flex-1 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="rounded-2xl bg-lav-soft px-4 py-2 text-lg font-bold">Score <span className="tabular-nums" data-score>{game.score}</span></p>
        {game.left === null ? (
          <p className="flex items-center gap-1 rounded-2xl bg-pink-soft px-3 py-2.5" role="img" aria-label={`${MAX_MISSES - game.misses} misses left`}>
            {Array.from({ length: MAX_MISSES }, (_, i) => <X key={i} size={22} strokeWidth={4} aria-hidden="true" className={i < game.misses ? "text-suit-red" : "text-muted opacity-40"} />)}
          </p>
        ) : (
          <p className={`rounded-2xl px-4 py-2 text-lg font-bold ${game.left <= 10 ? "bg-pink-soft" : "bg-sun-soft"}`}>Time <span className="tabular-nums" data-time>{Math.ceil(game.left)}</span></p>
        )}
        <button
          type="button" aria-label={paused ? "Resume" : "Pause"} disabled={over} onClick={() => setPaused(!paused)}
          className="btn-3d grid size-11 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)]"
        >
          {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
        </button>
      </div>
      <div
        ref={area} role="application" aria-label="Play area. Swipe across the fruit, or hold the mouse button and drag." data-sfx="off"
        onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}
        className="relative min-h-80 flex-1 cursor-crosshair touch-none select-none overflow-hidden rounded-3xl border-2 border-line bg-lav-soft"
      >
        <svg viewBox={`0 0 ${game.width} ${HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
          {game.items.map((i) => <ItemArt key={i.id} item={i} />)}
          {game.effects.map((e) => <EffectArt key={e.id} effect={e} />)}
          {trailD && <><path d={trailD} fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="stroke-lav-strong" opacity=".45" /><path d={trailD} fill="none" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" className="stroke-white" /></>}
        </svg>
        {paused && (
          <div className="absolute inset-0 grid place-items-center bg-card/85 p-6 text-center">
            <div className="grid gap-3">
              <p className="font-display text-3xl font-extrabold">Paused</p>
              <button type="button" className={button("primary", "lg")} onClick={() => setPaused(false)}><Play size={18} aria-hidden="true" /> Resume</button>
              <button type="button" className={button("ghost", "md")} onClick={back}><ChevronLeft size={18} aria-hidden="true" /> Back</button>
            </div>
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">{game.misses ? `${MAX_MISSES - game.misses} misses left` : ""}</p>
    </Enter>
  );
}
