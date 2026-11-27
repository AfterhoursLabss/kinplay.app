"use client";
import { useEffect, useRef } from "react";
import { Bot, LogOut, Trophy, Zap } from "lucide-react";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ResultCard from "@/components/game/ResultCard";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { BOT_NAMES, TARGET, fastOnline, type FastMove, type FastState, type FastView } from "./online";

/** Fast Fingers online: a reflex race, each on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={fastOnline} title="Fast Fingers online" initialCode={initialCode} onExit={onExit} botNames={BOT_NAMES}
      blurb="A reflex race for 2 to 8 players, each on their own phone. Tap the moment it says TAP. Your phone times your own reaction, so a slow connection never costs you."
    >
      {(room) => <Race room={room} />}
    </OnlineRoom>
  );
}

function Race({ room }: { room: Room<FastView, unknown, FastMove, FastState> }) {
  const { view: s, seats, me } = room;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const mine = me >= 0 ? s.taps[me] : null;

  // When "TAP!" appears on this phone, start this phone's own stopwatch.
  const shownAt = useRef<{ round: number; at: number } | null>(null);
  useEffect(() => {
    if (s.phase === "go") {
      shownAt.current = { round: s.round, at: performance.now() };
      sfx.go();
    }
  }, [s.phase, s.round]);

  const lastPhase = useRef("");
  useEffect(() => {
    const k = `${s.round}-${s.phase}`;
    if (k === lastPhase.current) return;
    lastPhase.current = k;
    if (s.phase === "result" || s.phase === "over") (s.winner === me ? (s.phase === "over" ? sfx.win : sfx.correct) : sfx.wrong)();
  }, [s.round, s.phase, s.winner, me]);

  function tap() {
    if (me < 0 || mine) return;
    if (s.phase === "wait") { sfx.wrong(); room.send({ t: "early", round: s.round }); return; }
    if (s.phase === "go" && shownAt.current?.round === s.round) {
      room.send({ t: "tap", round: s.round, ms: performance.now() - shownAt.current.at });
    }
  }

  if (room.over) {
    const order = names.map((n, i) => ({ n, i, w: s.wins[i] })).sort((a, b) => b.w - a.w);
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={s.winner === me ? "Fastest fingers: you!" : `${names[s.winner!]} wins the race!`}
        subtitle={`First to ${TARGET} rounds.`}
        actions={[
          ...(room.backToLobby ? [{ label: "Back to lobby", onClick: room.backToLobby }] : []),
          { label: "Leave room", onClick: room.leave, icon: <LogOut size={18} aria-hidden="true" /> },
        ]}
      >
        <ol className="grid gap-2 text-left">
          {order.map((p) => (
            <li key={p.i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${p.i === s.winner ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
              <Face bot={s.bots[p.i]} index={p.i} size={34} />
              <span className="flex-1 font-bold">{p.n}</span>
              <span className="font-display text-xl font-extrabold tabular-nums">{p.w}</span>
            </li>
          ))}
        </ol>
      </ResultCard>
    );
  }

  const go = s.phase === "go";
  const result = s.phase === "result";
  const tone = mine && "early" in mine ? "bg-pink text-night [--edge:var(--pink-edge)]"
    : go || (result && s.winner === me) ? "bg-mint text-night [--edge:var(--mint-edge)]"
    : result ? "bg-pink text-night [--edge:var(--pink-edge)]"
    : "bg-lav-strong text-white [--edge:var(--lav-edge)]";
  const big = mine && "early" in mine ? "Too early!"
    : mine && "ms" in mine ? `${mine.ms} ms`
    : go ? "TAP!"
    : result ? (s.winner === null ? "Nobody tapped" : `${names[s.winner]} ${s.winner === me ? "win" : "wins"}!`)
    : "Wait…";

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-wrap justify-center gap-2 text-sm" aria-label="Rounds won">
        {names.map((n, i) => {
          const t = s.taps[i];
          return (
            <li key={i} className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 ${result && s.winner === i ? "border-mint bg-mint-soft font-bold" : "border-line bg-card"}`}>
              <Face bot={s.bots[i]} index={i} size={24} /> {n}
              <span className="inline-flex gap-0.5" role="img" aria-label={`${s.wins[i]} of ${TARGET} rounds`}>
                {Array.from({ length: TARGET }, (_, k) => <span key={k} className={`size-2.5 rounded-full border border-current ${k < s.wins[i] ? "bg-current" : ""}`} />)}
              </span>
              {result && <span className="text-xs text-muted">{t && "ms" in t ? `${t.ms} ms` : t ? "early" : "-"}</span>}
            </li>
          );
        })}
      </ul>
      <button
        type="button" onPointerDown={tap}
        onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); tap(); } }}
        aria-label="Tap pad" data-sfx="off" disabled={me < 0}
        className={`btn-3d flex min-h-[55dvh] touch-none select-none flex-col items-center justify-center gap-3 rounded-[2rem] p-4 [--depth:8px] ${tone}`}
      >
        <span className="text-sm font-bold opacity-80">Round {s.round}</span>
        <span className="inline-flex items-center gap-2 text-center font-display text-5xl font-extrabold leading-tight">{go && !mine && <Zap size={40} fill="currentColor" aria-hidden="true" />}{big}</span>
        {s.phase === "wait" && !mine && <span className="text-sm font-semibold opacity-80">Don&apos;t tap until it says TAP</span>}
      </button>
    </div>
  );
}

function Face({ bot, index, size }: { bot: boolean; index: number; size: number }) {
  return bot
    ? <span className="grid shrink-0 place-items-center rounded-full bg-lav-soft text-lav-text" style={{ width: size, height: size }}><Bot size={size * 0.6} aria-hidden="true" /></span>
    : <PlayerAvatar index={index} size={size} />;
}
