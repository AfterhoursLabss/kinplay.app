"use client";
import { useEffect, useState } from "react";
import { Check, Dices, LogOut, Timer, Trophy, WifiOff } from "lucide-react";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { button, panel } from "@/lib/ui";
import type { Anim } from "./anim";
import { COLOUR_NAMES, movable, onlyChoice } from "./engine";
import { Chip, ColourPicker, Table, type SeatInfo } from "./parts";
import { TURN_MS, ludoOnline, type LudoMove, type LudoOnline } from "./online";
import { logText, ordinal } from "./text";
import { useTable } from "./useTable";

type R = Room<LudoOnline, unknown, LudoMove, LudoOnline>;

/** Ludo with friends, each on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={ludoOnline} title="Ludo online" initialCode={initialCode} onExit={onExit}
      blurb="2 to 6 players, each on their own phone. One of you makes a room and picks its size, the rest join with the code."
      seatTarget={(o) => Number(o.players) || 4}
      settings={(opts, set) => set
        ? <Segmented label="Room size" options={[2, 3, 4, 5, 6]} value={Number(opts.players) || 4} onChange={(v) => set({ players: v })} format={(v) => `${v}`} />
        : <p className="text-sm"><span className="font-semibold">Room size:</span> {opts.players} players</p>}
    >
      {(room) => (room.view.phase === "pick" ? <Pick room={room} /> : <Game room={room} />)}
    </OnlineRoom>
  );
}

/** Everyone picks a colour and taps Ready; the game starts when all are ready. */
function Pick({ room }: { room: R }) {
  const { view: s, seats, me } = room;
  const mine = me >= 0 ? s.picks[me] : null;
  const ready = me >= 0 && s.ready[me];
  return (
    <div className="grid gap-4">
      <div className="text-center">
        <p className="font-display text-2xl font-extrabold">Pick your colour.</p>
        <p className="mt-1 text-muted">Tap Ready when you&apos;re set. The game starts when everyone is.</p>
      </div>
      {me >= 0 && (
        <div className={`${panel} grid gap-4`}>
          <p className="font-display text-lg font-bold">Your colour {mine && <span className="font-sans text-base font-semibold text-muted">· {COLOUR_NAMES[mine]}</span>}</p>
          <ColourPicker
            label="Your colour" value={mine} taken={s.picks.filter((_, i) => i !== me)}
            onChange={(c) => { if (ready) return; sfx.tap(); room.send({ t: "colour", c }); }}
          />
          <button
            type="button" className={button(ready ? "ghost" : "primary", "xl", "w-full")} disabled={!mine}
            onClick={() => { sfx.select(); room.send({ t: "ready", on: !ready }); }}
          >
            {ready ? "Not ready" : mine ? "Ready" : "Pick a colour first"}
          </button>
        </div>
      )}
      <ul className="grid gap-2" aria-label="Players">
        {seats.map((x, i) => (
          <li key={i} className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-line bg-card px-3 py-1.5">
            <PlayerAvatar index={i} size={32} />
            <span className="min-w-0 flex-1 truncate font-bold">{x.name}{i === me ? " (you)" : ""}</span>
            {room.away.includes(i) && <WifiOff size={16} className="text-muted" aria-label="Offline" />}
            {s.picks[i] ? <><Chip colour={s.picks[i]!} size={18} /><span className="text-sm text-muted">{COLOUR_NAMES[s.picks[i]!]}</span></> : <span className="text-sm text-muted">Choosing…</span>}
            {s.ready[i] && <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 text-xs font-bold"><Check size={12} aria-hidden="true" />Ready</span>}
          </li>
        ))}
      </ul>
      {room.away.length > 0 && (
        <p role="status" className="rounded-2xl bg-sun-soft px-4 py-3 text-center text-sm font-semibold">
          Someone dropped off. Their colour is free again; the game starts when they&apos;re back and ready.
          {room.backToLobby && " Or go back to the lobby to change the room."}
        </p>
      )}
      {room.backToLobby && room.away.length > 0 && (
        <button type="button" className={button("ghost", "md", "w-full")} onClick={room.backToLobby}>Back to lobby</button>
      )}
    </div>
  );
}

function Game({ room }: { room: R }) {
  const { view: s, seats, me } = room;
  const g = s.game!;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const info: SeatInfo[] = seats.map((x, i) => ({ name: x.name, bot: false, avatar: i }));

  // The view's times are the server's; convert them to this phone's clock.
  const anim: Anim | null = s.anim ? { ...s.anim, at: room.local(s.anim.at), until: room.local(s.anim.until) } : null;
  const { display, hop, stepMs, busy, rolling } = useTable(g, anim);

  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!s.deadline || room.over) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 250);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [s.deadline, room.over]);

  if (room.over) {
    const order = [...g.finished, ...g.players.map((_, i) => i).filter((i) => !g.finished.includes(i))];
    const w = g.finished[0];
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={w === me ? "You win!" : `${names[w]} wins!`}
        subtitle={me >= 0 && w !== me && g.finished.includes(me) ? `You finished ${ordinal(g.finished.indexOf(me) + 1)}.` : `${g.turns} turns played.`}
        actions={[
          ...(room.backToLobby ? [{ label: "Play again", onClick: room.backToLobby }] : []),
          { label: "Leave room", onClick: room.leave, icon: <LogOut size={18} aria-hidden="true" /> },
        ]}
      >
        <ol className="grid gap-2 text-left">
          {order.map((i, k) => (
            <li key={i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${k === 0 ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
              <span className="w-9 font-display font-extrabold">{g.players[i].out ? "-" : ordinal(k + 1)}</span>
              <PlayerAvatar index={i} size={34} />
              <span className="min-w-0 flex-1 truncate font-bold">{names[i]}</span>
              <Chip colour={g.players[i].colour} />
              <span className="text-sm text-muted">{g.players[i].out ? "Left" : COLOUR_NAMES[g.players[i].colour]}</span>
            </li>
          ))}
        </ol>
        {!room.backToLobby && <p className="text-sm text-muted">The host can start another game.</p>}
      </ResultCard>
    );
  }

  const turn = g.turn;
  const myTurn = turn === me && !busy && g.phase !== "over";
  const canTap = myTurn && g.phase === "move" && onlyChoice(g) === null;
  const last = s.log.at(-1);
  const lastText = last ? logText(last, names) : "";
  const who = names[turn];
  const prompt = turn === me
    ? (g.phase === "roll" ? "Your turn. Roll the die." : canTap ? `Tap a ${COLOUR_NAMES[g.players[me].colour].toLowerCase()} token to move ${g.dice}.` : "Moving…")
    : `${who} ${g.phase === "roll" ? "rolls next" : "is choosing a token"}…`;
  const status = rolling ? `${turn === me ? "You roll" : `${who} rolls`}…` : busy ? lastText : (
    <>{last && last.kind !== "roll" && <span className="block text-sm text-muted">{lastText}</span>}{prompt}</>
  );
  const left = s.deadline ? Math.max(0, room.local(s.deadline) - now) : null;
  const secs = left !== null ? Math.ceil(left / 1000) : null;

  return (
    <Table
      game={g} seats={info} display={display} hop={hop} stepMs={stepMs} me={me} away={room.away}
      movable={canTap ? movable(g, turn, g.dice!) : []} onPick={(t) => { sfx.tap(); room.send({ t: "move", token: t, key: s.key }); }}
      current={turn} die={s.die} status={status} history={s.log.map((e) => logText(e, names))}
      timer={secs !== null && !busy && (
        <div className="grid gap-1" role="timer" aria-label={`${secs} seconds left`}>
          <div className="h-2.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className={`h-full rounded-full transition-[width] duration-300 ease-linear ${secs <= 5 ? "bg-pink" : "bg-mint"}`} style={{ width: `${Math.min(100, ((left ?? 0) / TURN_MS) * 100)}%` }} />
          </div>
          <p className="flex items-center justify-center gap-1 text-xs font-bold text-muted"><Timer size={12} aria-hidden="true" /> {secs}s{turn === me ? "" : ` for ${who}`}{room.away.includes(turn) ? ", away: the bot plays for them" : ""}</p>
        </div>
      )}
      action={
        <button
          type="button" className={button("primary", "xl", "w-full whitespace-nowrap !px-4")} disabled={!myTurn || g.phase !== "roll"}
          onClick={() => { sfx.tap(); room.send({ t: "roll", key: s.key }); }}
        >
          <Dices size={22} aria-hidden="true" /> {turn !== me ? "Wait" : g.phase === "move" && !busy ? "Pick a token" : "Roll"}
        </button>
      }
    />
  );
}
