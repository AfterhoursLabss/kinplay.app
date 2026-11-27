"use client";
import { useEffect, useRef } from "react";
import { Handshake } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { button } from "@/lib/ui";
import BoardGrid from "./BoardGrid";
import MarkIcon from "./MarkIcon";
import { tttOnline, type TttMove, type TttState } from "./online";

/** Tic-Tac-Toe with a friend on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom game={tttOnline} title="Tic-Tac-Toe online" initialCode={initialCode} onExit={onExit}
      blurb="Play a friend on their own phone. One of you makes a room, the other joins with its code.">
      {(room) => <Match room={room} />}
    </OnlineRoom>
  );
}

function Match({ room }: { room: Room<TttState, unknown, TttMove, TttState> }) {
  const { view: s, seats, me, version } = room;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const myMark = me >= 0 ? s.marks[me] : null;
  const myTurn = s.status === "playing" && s.turn === myMark;
  const over = s.status !== "playing";
  const winnerSeat = s.status === "won" ? s.marks.indexOf(s.board[s.line[0]] as "X" | "O") : -1;

  // Sounds for each new move and result.
  const last = useRef(version);
  useEffect(() => {
    if (version === last.current) return;
    last.current = version;
    if (s.status === "won") (winnerSeat === me ? sfx.win : sfx.wrong)();
    else if (s.status === "draw") sfx.flip();
    else sfx.tap();
  }, [version, s.status, winnerSeat, me]);

  const chip = (i: number) => {
    const active = !over && s.turn === s.marks[i];
    return (
      <div key={i} className={`flex min-w-0 flex-1 items-center gap-2 rounded-2xl border-2 px-2.5 py-2 ${active ? "border-lav-strong bg-lav-soft" : "border-line bg-card"}`}>
        <PlayerAvatar index={i} size={30} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold leading-tight">{names[i]}</span>
          <span className="block text-xs text-muted">{active ? (i === me ? "Your move" : "Thinking…") : `${s.tally[i]} won`}</span>
        </span>
        <MarkIcon kind={s.marks[i]} className="size-7 shrink-0" />
      </div>
    );
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="flex gap-2">{chip(0)}{chip(1)}</div>
      <BoardGrid board={s.board} line={s.line} turn={s.turn} canPlay={myTurn} onPlay={(cell) => { sfx.tap(); room.send({ t: "play", cell, round: s.round }); }} />
      {over ? (
        <Enter key={`r${s.round}`} className={`grid gap-3 rounded-[2rem] border-2 p-4 text-center ${winnerSeat === me ? "border-mint bg-mint-soft" : s.status === "draw" ? "border-line bg-card" : "border-pink bg-pink-soft"}`}>
          <p role="status" className="flex items-center justify-center gap-2 font-display text-xl font-extrabold">
            {s.status === "draw" ? <><Handshake size={22} aria-hidden="true" /> It’s a draw</> : winnerSeat === me ? "You win this round!" : `${names[winnerSeat]} wins this round`}
          </p>
          <p className="text-sm text-muted">Score: {names[0]} {s.tally[0]}, {names[1]} {s.tally[1]}, draws {s.tally[2]}</p>
          {me >= 0 && <button type="button" className={button("primary", "lg", "w-full")} onClick={() => { sfx.select(); room.send({ t: "again", round: s.round }); }}>Play again</button>}
        </Enter>
      ) : (
        <p className="text-center font-semibold text-muted" aria-live="polite">
          {myTurn ? "Your move. Pick a square." : me >= 0 ? `Waiting for ${names[s.marks.indexOf(s.turn)]}…` : `${names[s.marks.indexOf(s.turn)]} to move.`}
        </p>
      )}
    </div>
  );
}
