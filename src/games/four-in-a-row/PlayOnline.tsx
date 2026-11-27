"use client";
import { useEffect, useRef } from "react";
import { Handshake } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { button } from "@/lib/ui";
import DiscBoard, { DISC } from "./DiscBoard";
import { fourOnline, type FourMove, type FourState } from "./online";

/** Four in a Row with a friend on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom game={fourOnline} title="Four in a Row online" initialCode={initialCode} onExit={onExit}
      blurb="Play a friend on their own phone. One of you makes a room, the other joins with its code.">
      {(room) => <Match room={room} />}
    </OnlineRoom>
  );
}

function Match({ room }: { room: Room<FourState, unknown, FourMove, FourState> }) {
  const { view: s, seats, me, version } = room;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const over = s.status !== "playing";
  const myTurn = !over && me >= 0 && s.turn === me + 1;
  const winnerSeat = s.winner ? s.winner - 1 : -1;

  const last = useRef(version);
  useEffect(() => {
    if (version === last.current) return;
    last.current = version;
    if (s.status === "won") (winnerSeat === me ? sfx.win : sfx.wrong)();
    else if (s.status === "draw") sfx.flip();
    else sfx.tap();
  }, [version, s.status, winnerSeat, me]);

  const chip = (i: number) => {
    const active = !over && s.turn === i + 1;
    return (
      <div key={i} className={`flex min-w-0 flex-1 items-center gap-2 rounded-2xl border-2 px-2.5 py-2 ${active ? "border-lav-strong bg-lav-soft" : "border-line bg-card"}`}>
        <PlayerAvatar index={i} size={30} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold leading-tight">{names[i]}</span>
          <span className="block text-xs text-muted">{active ? (i === me ? "Your move" : "Thinking…") : `${s.tally[i]} won`}</span>
        </span>
        <span className="size-4 shrink-0 rounded-full border-2 border-night" style={{ background: DISC[i + 1] }} aria-hidden="true" />
      </div>
    );
  };

  return (
    <div className="grid gap-4">
      <div className="flex gap-2">{chip(0)}{chip(1)}</div>
      <DiscBoard board={s.board} line={s.line} last={s.last} canPlay={myTurn} onDrop={(col) => { sfx.tap(); room.send({ t: "drop", col, round: s.round }); }} />
      {over ? (
        <Enter key={`r${s.round}`} className={`grid gap-3 rounded-[2rem] border-2 p-4 text-center ${winnerSeat === me ? "border-mint bg-mint-soft" : s.status === "draw" ? "border-line bg-card" : "border-pink bg-pink-soft"}`}>
          <p role="status" className="flex items-center justify-center gap-2 font-display text-xl font-extrabold">
            {s.status === "draw" ? <><Handshake size={22} aria-hidden="true" /> It’s a draw</> : winnerSeat === me ? "Four in a row. You win!" : `${names[winnerSeat]} wins this round`}
          </p>
          <p className="text-sm text-muted">Score: {names[0]} {s.tally[0]}, {names[1]} {s.tally[1]}, draws {s.tally[2]}</p>
          {me >= 0 && <button type="button" className={button("primary", "lg", "w-full")} onClick={() => { sfx.select(); room.send({ t: "again", round: s.round }); }}>Play again</button>}
        </Enter>
      ) : (
        <p className="text-center font-semibold text-muted" aria-live="polite">
          {myTurn ? "Your move. Pick a column." : `Waiting for ${names[s.turn - 1]}…`}
        </p>
      )}
    </div>
  );
}
