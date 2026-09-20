"use client";
import { useEffect, useRef, useState } from "react";
import { randInt } from "@/lib/random";
import { btnPrimary } from "@/lib/ui";

type Phase = "ready" | "wait" | "go" | "round" | "over";
interface Result { winner: 0 | 1; ms?: number; falseStart?: boolean }

const TARGET = 3;
const now = () => Date.now();
const delay = () => 1500 + randInt(3500);

export default function FastFingers() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [result, setResult] = useState<Result | null>(null);
  const goAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function begin() {
    setResult(null); setPhase("wait");
    timer.current = setTimeout(() => { goAt.current = now(); setPhase("go"); }, delay());
  }

  function finish(r: Result) {
    const next: [number, number] = [scores[0] + (r.winner === 0 ? 1 : 0), scores[1] + (r.winner === 1 ? 1 : 0)];
    setScores(next); setResult(r);
    setPhase(next[r.winner] >= TARGET ? "over" : "round");
  }

  function tap(player: 0 | 1) {
    if (phase === "wait") {
      clearTimeout(timer.current);
      finish({ winner: player === 0 ? 1 : 0, falseStart: true });
    } else if (phase === "go") {
      finish({ winner: player, ms: now() - goAt.current });
    }
  }

  function label(player: 0 | 1) {
    if (phase === "ready") return "Ready?";
    if (phase === "wait") return "Wait…";
    if (phase === "go") return "TAP!";
    if (!result) return "";
    if (result.winner === player) return result.falseStart ? "They jumped the gun. You win it!" : `You win! ${result.ms} ms`;
    return result.falseStart ? "Too early!" : "Too slow!";
  }

  function zone(player: 0 | 1) {
    const won = result?.winner === player && (phase === "round" || phase === "over");
    const lost = result && result.winner !== player && (phase === "round" || phase === "over");
    const tone = phase === "go" ? "bg-mint text-night" : won ? "bg-mint-soft" : lost ? "bg-pink-soft" : "bg-lav-soft";
    return (
      <button
        type="button"
        onPointerDown={(e) => { e.preventDefault(); tap(player); }}
        onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); tap(player); } }}
        aria-label={`Player ${player + 1} tap zone`}
        className={`flex h-full min-h-48 w-full touch-none select-none flex-col items-center justify-center gap-2 rounded-[2rem] p-4 transition-colors duration-100 ${tone} ${player === 1 ? "rotate-180" : ""}`}
      >
        <span className="text-sm font-semibold text-muted [.bg-mint_&]:text-night">Player {player + 1}</span>
        <span className="text-center font-display text-3xl font-extrabold sm:text-4xl">{label(player)}</span>
        <span className="font-display text-xl font-bold tabular-nums" aria-label={`${scores[player]} points`}>{scores[player]} / {TARGET}</span>
      </button>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="grid h-[min(70vh,34rem)] grid-rows-[1fr_auto_1fr] gap-3">
        {zone(1)}
        <div className="flex flex-col items-center gap-2 px-2 py-1 text-center" aria-live="polite">
          {phase === "ready" && (
            <>
              <p className="text-muted">Two players, one phone. First to {TARGET} wins. Tap your side when it says TAP! Tap early and you lose the round.</p>
              <button type="button" className={btnPrimary} onClick={begin}>Start</button>
            </>
          )}
          {phase === "wait" && <p className="font-semibold text-muted">Wait for TAP! …</p>}
          {phase === "go" && <p className="font-display text-xl font-extrabold">Now!</p>}
          {phase === "round" && <button type="button" className={btnPrimary} onClick={begin}>Next round</button>}
          {phase === "over" && (
            <>
              <p className="font-display text-2xl font-extrabold">Player {(result?.winner ?? 0) + 1} wins the match!</p>
              <button type="button" className={btnPrimary} onClick={() => { setScores([0, 0]); setResult(null); setPhase("ready"); }}>Play again</button>
            </>
          )}
        </div>
        {zone(0)}
      </div>
    </div>
  );
}
