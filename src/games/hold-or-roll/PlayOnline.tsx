"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, Dices, Hand, LogOut, Trophy } from "lucide-react";
import Die from "@/components/game/Die";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ProgressBar from "@/components/game/ProgressBar";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { button, panel } from "@/lib/ui";
import { TARGETS } from "./engine";
import { BOT_NAMES, ROLL_MS, horOnline, type HorMove, type HorState } from "./online";

type View = ReturnType<typeof horOnline.view>;

/** Hold or Roll with friends, each on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={horOnline} title="Hold or Roll online" initialCode={initialCode} onExit={onExit} botNames={BOT_NAMES}
      blurb="2 to 4 players, each on their own phone. One of you makes a room, the rest join with its code. Add computer players if you're short."
      settings={(opts, set) => set
        ? <Segmented label="Race to" options={TARGETS} value={(TARGETS as readonly number[]).includes(opts.target) ? (opts.target as (typeof TARGETS)[number]) : 50} onChange={(v) => set({ target: v })} format={(n) => `${n} points`} />
        : <p className="font-bold">Race to {opts.target} points</p>}
    >
      {(room) => <Race room={room} />}
    </OnlineRoom>
  );
}

function Race({ room }: { room: Room<View, unknown, HorMove, HorState> }) {
  const { view: s, seats, me } = room;
  const g = s.game;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const myTurn = g.winner === null && g.turn === me && !s.rolling;
  const now = useNow(!!s.deadline);
  const secs = s.deadline ? Math.max(0, Math.ceil((room.local(s.deadline) - now) / 1000)) : null;

  // Sounds: a tick as the die starts, then the result when it lands.
  const lastKey = useRef(s.key);
  useEffect(() => {
    if (s.key === lastKey.current) return;
    lastKey.current = s.key;
    if (s.rolling) { sfx.flip(); return; }
    if (!s.last) return;
    if (s.last.event === "win") (s.last.seat === me ? sfx.win : sfx.wrong)();
    else if (s.last.event === "pig") sfx.wrong();
    else if (s.last.event === "hold") sfx.correct();
    else sfx.tap();
  }, [s.key, s.rolling, s.last, me]);

  if (room.over) {
    const order = names.map((name, i) => ({ name, i, score: g.scores[i] })).sort((a, b) => b.score - a.score);
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={g.winner === me ? "You win!" : `${names[g.winner!]} wins!`}
        subtitle={`Reached ${g.scores[g.winner!]} points.`}
        actions={[
          ...(room.backToLobby ? [{ label: "Back to lobby", onClick: room.backToLobby }] : []),
          { label: "Leave room", onClick: room.leave, icon: <LogOut size={18} aria-hidden="true" /> },
        ]}
      >
        <ol className="grid gap-2 text-left">
          {order.map((p) => (
            <li key={p.i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${p.i === g.winner ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
              <PlayerAvatar index={p.i} size={34} />
              <span className="flex-1 font-bold">{p.name}{s.bots[p.i] ? " (computer)" : ""}</span>
              <span className="font-display text-xl font-extrabold tabular-nums">{p.score}</span>
            </li>
          ))}
        </ol>
      </ResultCard>
    );
  }

  const who = names[g.turn];
  const l = s.last;
  const message = s.rolling ? `${who} ${who === "You" ? "roll" : "rolls"}…`
    : !l ? `${who} ${who === "You" ? "go" : "goes"} first.`
    : l.event === "pig" ? `${names[l.seat]} rolled a 1${l.amount ? ` and lost ${l.amount} points` : ""}.`
    : l.event === "hold" ? `${names[l.seat]} banked ${l.amount} points.`
    : `${names[l.seat]} rolled a ${l.face}.`;

  return (
    <div className="grid gap-4">
      <ul className="grid grid-cols-2 gap-2" aria-label="Scores">
        {names.map((name, i) => {
          const active = i === g.turn;
          return (
            <li key={i} className={`rounded-2xl border-2 p-2.5 ${active ? "border-lav-strong bg-lav-soft" : "border-line bg-card"}`}>
              <div className="flex items-center gap-2">
                {s.bots[i] ? <span className="grid size-[30px] place-items-center rounded-full bg-lav-soft text-lav-text"><Bot size={18} aria-hidden="true" /></span> : <PlayerAvatar index={i} size={30} />}
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{name}</span>
                <span className="font-display text-xl font-extrabold tabular-nums">{g.scores[i]}</span>
              </div>
              <ProgressBar value={g.scores[i] / g.target} label={`${name}: ${g.scores[i]} of ${g.target}`} className="mt-2 !h-2.5" />
              <p className="mt-1.5 h-4 text-xs font-bold text-lav-text">{active && g.turnTotal > 0 ? `+${g.turnTotal} at risk` : active && secs !== null ? `${secs}s` : ""}</p>
            </li>
          );
        })}
      </ul>
      <div className={`${panel} flex items-center justify-around gap-4 !p-4`}>
        <Die value={s.rolling?.face ?? l?.face ?? null} rollKey={s.rolling?.key ?? (l?.face ? l.key - 1 : 0)} size={104} durationMs={ROLL_MS - 100} />
        <div className="text-center">
          <p className="text-sm font-bold text-muted">Turn total</p>
          <p className="font-display text-6xl font-extrabold tabular-nums" aria-live="polite">{g.turnTotal}</p>
          <p className="text-sm text-muted">{who}</p>
        </div>
      </div>
      <p className="min-h-6 text-center font-semibold" aria-live="polite">{myTurn ? `Your turn. Roll or hold?${secs !== null ? ` ${secs}s left.` : ""}` : message}</p>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className={button("primary", "xl")} disabled={!myTurn} onClick={() => room.send({ t: "roll", key: s.key })}>
          <Dices size={22} aria-hidden="true" /> Roll
        </button>
        <button type="button" className={button("ghost", "xl")} disabled={!myTurn || g.turnTotal === 0} onClick={() => room.send({ t: "hold", key: s.key })}>
          <Hand size={22} aria-hidden="true" /> Hold
        </button>
      </div>
    </div>
  );
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [active]);
  return now;
}
