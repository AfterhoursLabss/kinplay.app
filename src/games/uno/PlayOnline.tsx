"use client";
import { ChevronLeft } from "lucide-react";
import Select from "@/components/game/Select";
import TimerBar from "@/components/game/TimerBar";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { useCountdown } from "@/lib/useCountdown";
import { decksFor } from "./cards";
import { TURN_MS, unoOnline, type UnoMove, type UnoOnline, type UnoSecret, type UnoView } from "./online";
import { Result, Table, WhoStarts, type Player } from "./parts";

type R = Room<UnoView, UnoSecret, UnoMove, UnoOnline>;
const SIZES = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const decks = (players: number) => `${decksFor(players)} deck${decksFor(players) === 1 ? "" : "s"} of cards`;

/** UNO with friends, each on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <div className="mx-auto w-full max-w-lg has-[[data-wide]]:max-w-none">
      <OnlineRoom
        game={unoOnline} title="UNO with friends" initialCode={initialCode} onExit={onExit}
        blurb="2 to 10 players, each on their own phone. One of you makes a room and picks its size, the rest join with the code."
        seatTarget={(o) => Number(o.players) || 4} readyUp
        settings={(opts, set) => {
          const players = Number(opts.players) || 4;
          return set ? (
            <Select label="Room size" value={players} onChange={(v) => set({ players: Number(v) })}>
              {SIZES.map((n) => <option key={n} value={n}>{n} players, {decks(n)}</option>)}
            </Select>
          ) : <p className="text-sm"><span className="font-semibold">Room size:</span> {players} players, {decks(players)}</p>;
        }}
      >
        {(room) => <div data-wide><Game room={room} /></div>}
      </OnlineRoom>
    </div>
  );
}

function Game({ room }: { room: R }) {
  const { view: s, seats, me } = room;
  const t = s.table;
  const left = useCountdown(s.deadline === null ? null : room.local(s.deadline));
  const players: Player[] = seats.map((x, i) => ({ name: x.name, bot: false, avatar: i, me: i === me, away: room.away.includes(i) }));

  if (s.phase === "first") return <WhoStarts player={players[t.turn]} />;

  if (s.phase === "over") {
    const chosen = players.filter((_, i) => s.again[i] && !room.away.includes(i));
    const mine = me >= 0 && s.again[me];
    const alone = players.every((p) => p.me || p.away);
    return (
      <Result
        t={t} players={players}
        actions={[
          ...(me >= 0 ? [{ label: mine ? "Waiting for the others…" : "Play again", variant: mine ? "ghost" as const : "primary" as const, onClick: () => { sfx.select(); room.send({ t: "again", on: !mine }); } }] : []),
          { label: "Back", variant: "ghost", onClick: room.leave, icon: <ChevronLeft size={18} aria-hidden="true" /> },
        ]}
      >
        <p className="text-sm text-muted" role="status">
          {alone ? "Everyone else has left this room."
            : chosen.length ? <>{chosen.map((p) => (p.me ? "You" : p.name)).join(", ")} want{chosen.length === 1 && !chosen[0].me ? "s" : ""} to play again.<Again room={room} /></>
            : "At least two players are needed to play again."}
        </p>
      </Result>
    );
  }

  // The private hand can arrive a moment before the public table of the next round.
  const mine = room.secret?.round === s.round ? room.secret : null;
  const who = players[t.turn];
  return (
    <Table
      t={t} hand={mine?.hand ?? []} drawn={mine?.drawn ?? null} me={me} players={players}
      onAction={(a) => room.send(a.t === "uno" || a.t === "catch" ? a : { ...a, turn: t.turns })}
      timer={left !== null && <TimerBar left={left} total={TURN_MS} note={who.away ? `, ${who.name} is offline: the game plays for them` : who.me ? "" : ` for ${who.name}`} />}
    />
  );
}

/** "Starting in 8s" once two people have chosen Play again. */
function Again({ room }: { room: R }) {
  const at = room.view.againAt;
  const left = useCountdown(at === null ? null : room.local(at));
  return left === null ? null : <> Starting in {Math.ceil(left / 1000)}s.</>;
}
