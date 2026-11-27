"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { LogOut, Timer, Trophy } from "lucide-react";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ResultCard from "@/components/game/ResultCard";
import { sfx } from "@/lib/feedback";
import type { RaceMove, RaceState } from "@/lib/online/race";
import type { Room } from "./OnlineRoom";

/**
 * What a race game screen needs: the shared seed and a way to report its score. When time is up
 * the race screen replaces the board with the results, which stops the game.
 */
export interface RaceMode { seed: number; onProgress: (score: number, done: boolean) => void }

/**
 * The shared race screen: a 3-2-1 countdown, the time left, a live leaderboard and the final
 * standings. `children` draws the player's own board from the race mode.
 */
export default function RaceRoom<O>({ room, unit = "points", children }: {
  room: Room<RaceState<O>, unknown, RaceMove, RaceState<O>>; unit?: string; children: (race: RaceMode, opts: O) => ReactNode;
}) {
  const { view: s, seats, me } = room;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (room.over) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [room.over]);
  const startIn = room.local(s.startAt) - now;
  const left = Math.max(0, Math.ceil((room.local(s.endAt) - now) / 1000));

  // Game screens report from an effect whenever their score or game-over changes.
  const { send } = room;
  const onProgress = useCallback((score: number, done: boolean) => send({ score, done }), [send]);

  const counted = useRef(-1);
  const sec = Math.ceil(startIn / 1000);
  useEffect(() => {
    if (sec > 0 && sec <= 3 && counted.current !== sec) { counted.current = sec; sfx.tap(); }
    if (sec <= 0 && counted.current > 0) { counted.current = 0; sfx.go(); }
  }, [sec]);

  const order = names.map((n, i) => ({ n, i, score: s.scores[i], done: s.done[i] })).sort((a, b) => b.score - a.score);

  if (room.over) {
    const top = order[0].score;
    const winners = order.filter((o) => o.score === top);
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={winners.length > 1 ? `Tie: ${winners.map((w) => w.n).join(" & ")}` : winners[0].i === me ? "You win the race!" : `${winners[0].n} wins!`}
        subtitle={`Top score: ${top} ${unit}.`}
        actions={[
          ...(room.backToLobby ? [{ label: "Back to lobby", onClick: room.backToLobby }] : []),
          { label: "Leave room", onClick: room.leave, icon: <LogOut size={18} aria-hidden="true" /> },
        ]}
      >
        <ol className="grid gap-2 text-left">
          {order.map((o) => (
            <li key={o.i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${o.score === top ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
              <PlayerAvatar index={o.i} size={34} />
              <span className="flex-1 font-bold">{o.n}</span>
              <span className="font-display text-xl font-extrabold tabular-nums">{o.score}</span>
            </li>
          ))}
        </ol>
      </ResultCard>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <ol className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]" aria-label="Live scores">
          {order.map((o, rank) => (
            <li key={o.i} className={`flex shrink-0 items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-sm ${o.i === me ? "border-lav-strong bg-lav-soft font-bold" : "border-line bg-card"} ${o.done ? "opacity-60" : ""}`}>
              <span className="w-4 text-center text-xs font-bold text-muted">{rank + 1}</span>
              <PlayerAvatar index={o.i} size={22} /> {o.n} <span className="tabular-nums">{o.score}</span>
            </li>
          ))}
        </ol>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-3 py-1 text-sm font-bold tabular-nums text-cream" aria-label={`${left} seconds left`}>
          <Timer size={14} aria-hidden="true" />{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </span>
      </div>
      {startIn > 0 ? (
        <div className="grid min-h-[50dvh] place-items-center text-center" aria-live="assertive">
          <div>
            <p className="font-semibold text-muted">Everyone starts on the same board. Get ready…</p>
            <p className="mt-4 font-display text-8xl font-extrabold tabular-nums">{Math.max(1, sec)}</p>
          </div>
        </div>
      ) : me >= 0 ? (
        children({ seed: s.seed, onProgress }, s.opts)
      ) : (
        <p className="text-center text-muted">You&apos;re watching this race.</p>
      )}
    </div>
  );
}
