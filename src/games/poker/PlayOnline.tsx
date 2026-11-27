"use client";
import { useEffect, useRef } from "react";
import { LogOut, Trophy } from "lucide-react";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import type { Table } from "./engine";
import { BOT_NAMES, nextHand, pokerOnline, type PokerMove, type PokerSecret, type PokerState, type PokerView } from "./online";
import Standings from "./Standings";
import TableView from "./TableView";
import { STACKS, fmt } from "./text";

/** Poker with friends, each on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={pokerOnline} title="Poker with friends" initialCode={initialCode} onExit={onExit} botNames={BOT_NAMES}
      blurb="Up to 8 players, each on their own phone. One of you makes a room, the rest join with its code. Fill empty seats with computer players if you like."
      settings={(opts, set) => set
        ? <Segmented label="Starting chips" options={STACKS} value={(STACKS as readonly number[]).includes(opts.stack) ? (opts.stack as (typeof STACKS)[number]) : 1000} onChange={(v) => set({ stack: v })} format={fmt} />
        : <p className="font-bold">{fmt(opts.stack)} chips each</p>}
    >
      {(room) => <OnlineTable room={room} />}
    </OnlineRoom>
  );
}

function OnlineTable({ room }: { room: Room<PokerView, PokerSecret, PokerMove, PokerState> }) {
  const { view, secret, seats, me, away, over, version } = room;
  const t: Table = view.table;
  const names = t.seats.map((s, i) => (i === me ? "You" : s.name));

  // Sounds for what just happened at the table.
  const last = useRef(0);
  useEffect(() => {
    if (version === last.current) return;
    last.current = version;
    const r = t.result;
    if (view.sound === "end" && r) {
      if (me >= 0 && r.won[me] > 0) sfx.win();
      else if (me >= 0 && r.showdown && r.shown.includes(me)) sfx.wrong();
      else sfx.tap();
    } else if (view.sound === "deal" || view.sound === "flip") sfx.flip();
    else if (view.sound === "select") sfx.select();
    else if (view.sound === "tap") sfx.tap();
    if (t.phase === "betting" && me >= 0 && t.toAct === me) sfx.go();
  }, [version, view.sound, t, me]);

  if (over) {
    const winner = t.seats.findIndex((s) => !s.out);
    const order = t.seats.map((s, i) => ({ s, i })).sort((a, b) => b.s.stack - a.s.stack);
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={winner === me ? "You took every chip!" : `${names[winner]} wins!`}
        subtitle={`${t.handNo} hands played.`}
        actions={[
          ...(room.backToLobby ? [{ label: "Back to lobby", onClick: room.backToLobby }] : []),
          { label: "Leave room", onClick: room.leave, icon: <LogOut size={18} aria-hidden="true" /> },
        ]}
      >
        <Standings rows={order.map(({ s, i }) => ({ seat: i, name: names[i], stack: s.stack, note: view.styles?.[i] ? `Computer. ${view.styles[i]}` : seats[i].uid ? undefined : "Computer" }))} />
        {!room.isHost && <p className="text-sm text-muted">The host can take everyone back to the lobby for another game.</p>}
      </ResultCard>
    );
  }

  if (me < 0) return null;
  // Our own two cards arrive separately; only we can read them.
  const withMine: Table = secret?.handNo === t.handNo ? { ...t, seats: t.seats.map((s, i) => (i === me ? { ...s, hole: secret.hole } : s)) } : t;
  return (
    <TableView
      table={withMine} me={me} names={names} message={view.message} offline={away}
      deadline={view.deadline ? room.local(view.deadline) : null}
      onAction={(a) => { room.send({ turn: view.turn, action: a }); sfx.tap(); }}
      next={room.hostRun
        ? { label: "Deal now", onClick: () => room.hostRun!(nextHand), at: view.nextAt ? room.local(view.nextAt) : null }
        : { at: view.nextAt ? room.local(view.nextAt) : null }}
    />
  );
}
