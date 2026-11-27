"use client";
import { useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy, Zap } from "lucide-react";
import ResultCard from "@/components/game/ResultCard";
import { sfx } from "@/lib/feedback";
import { track } from "@/lib/analytics";
import { randInt } from "@/lib/random";
import { button } from "@/lib/ui";
import { useGamePhase } from "@/lib/gamePhase";
import OnlineButton from "@/components/online/OnlineButton";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import PlayOnline from "./PlayOnline";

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
  const matches = useRef(0); // matches finished so far, to flag replays
  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  useGamePhase(phase === "ready" && !online && !invite);

  useEffect(() => () => clearTimeout(timer.current), []);

  function begin() {
    sfx.select();
    if (phase === "ready") track("game_start", { game_id: "fast-fingers", replay: matches.current > 0, players: 2 });
    setResult(null); setPhase("wait");
    timer.current = setTimeout(() => { goAt.current = now(); sfx.go(); setPhase("go"); }, delay());
  }

  function finish(r: Result) {
    const next: [number, number] = [scores[0] + (r.winner === 0 ? 1 : 0), scores[1] + (r.winner === 1 ? 1 : 0)];
    setScores(next); setResult(r);
    const over = next[r.winner] >= TARGET;
    (r.falseStart ? sfx.wrong : over ? sfx.win : sfx.correct)();
    if (over) {
      matches.current += 1;
      track("game_end", { game_id: "fast-fingers", players: 2, winner: r.winner + 1, rounds: next[0] + next[1] });
    }
    setPhase(over ? "over" : "round");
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
    if (result.winner === player) return result.falseStart ? "They jumped early. Yours!" : `${result.ms} ms`;
    return result.falseStart ? "Too early!" : "Too slow!";
  }

  function zone(player: 0 | 1) {
    const ended = phase === "round" || phase === "over";
    const won = ended && result?.winner === player;
    const lost = ended && result && result.winner !== player;
    const tone =
      phase === "go" ? "bg-mint text-night [--edge:var(--mint-edge)]"
      : won ? "bg-mint text-night [--edge:var(--mint-edge)]"
      : lost ? "bg-pink text-night [--edge:var(--pink-edge)]"
      : "bg-lav-strong text-white [--edge:var(--lav-edge)]";
    return (
      <button
        type="button"
        onPointerDown={() => tap(player)}
        onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); tap(player); } }}
        aria-label={`Player ${player + 1} tap pad`}
        data-sfx="off"
        className={`btn-3d flex min-h-40 flex-1 touch-none select-none flex-col items-center justify-center gap-3 rounded-[2rem] p-4 [--depth:8px] ${tone} ${player === 1 ? "rotate-180" : ""}`}
      >
        <span className="text-sm font-bold opacity-80">Player {player + 1}</span>
        <span className="text-center font-display text-4xl font-extrabold leading-tight sm:text-5xl">{label(player)}</span>
        <span className="flex gap-2" role="img" aria-label={`${scores[player]} of ${TARGET} rounds won`}>
          {Array.from({ length: TARGET }, (_, i) => (
            <span key={i} className={`size-4 rounded-full border-2 border-current ${i < scores[player] ? "bg-current" : ""}`} />
          ))}
        </span>
      </button>
    );
  }

  if (online || invite) return <PlayOnline initialCode={invite} onExit={() => { setOnline(false); clearInvite(); }} />;

  // When the match is over, the result card takes the place of the tap pads.
  if (phase === "over") {
    const w = result?.winner ?? 0;
    return (
      <div className="flex flex-1 items-center">
        <ResultCard
          icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
          title={`Player ${w + 1} wins the match!`}
          subtitle={`${scores[w]} rounds to ${scores[1 - w]}.`}
          actions={[{ label: "Play again", onClick: () => { sfx.select(); setScores([0, 0]); setResult(null); setPhase("ready"); }, icon: <RotateCcw size={18} aria-hidden="true" /> }]}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-4 pb-2">
      {zone(1)}
      <div className="flex min-h-16 flex-col items-center justify-center gap-2 text-center" aria-live="polite">
        {phase === "ready" && (
          <>
            <p className="text-muted">Phone flat between you. First to {TARGET} wins. Tap early and you lose the round.</p>
            <button type="button" className={button("primary", "lg", "w-full")} onClick={begin}>Start</button>
            <OnlineButton onClick={() => setOnline(true)} />
          </>
        )}
        {phase === "wait" && <p className="font-semibold text-muted">Wait for it…</p>}
        {phase === "go" && (
          <p className="inline-flex items-center gap-2 font-display text-2xl font-extrabold"><Zap size={22} className="text-sun" fill="currentColor" aria-hidden="true" /> Now!</p>
        )}
        {phase === "round" && <button type="button" className={button("primary", "lg", "w-full")} onClick={begin}>Next round</button>}
      </div>
      {zone(0)}
    </div>
  );
}
