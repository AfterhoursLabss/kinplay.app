"use client";
import { Check, ChevronLeft, WifiOff } from "lucide-react";
import Enter from "@/components/game/Enter";
import Segmented from "@/components/game/Segmented";
import TimerBar from "@/components/game/TimerBar";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { panel } from "@/lib/ui";
import { useCountdown } from "@/lib/useCountdown";
import { setupFor, wordFor } from "./engine";
import { CALL_MS, STRIKE_MS, bingoOnline, type BingoMove, type BingoOnline, type BingoSecret, type BingoView } from "./online";
import { Arrange, Face, Result, Table, WhoStarts, type Player } from "./parts";

type R = Room<BingoView, BingoSecret, BingoMove, BingoOnline>;
const now = () => Date.now();

/** Bingo with friends, each on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <div className="mx-auto w-full max-w-lg has-[[data-wide]]:max-w-none">
      <OnlineRoom
        game={bingoOnline} title="Bingo with friends" initialCode={initialCode} onExit={onExit}
        blurb="2 to 5 players, each on their own phone. One of you makes a room and picks its size, the rest join with the code."
        seatTarget={(o) => Number(o.players) || 4} readyUp
        settings={(opts, set) => {
          const players = Number(opts.players) || 4;
          const { size, word } = setupFor(players);
          return (
            <div className="grid gap-2">
              {set
                ? <Segmented label="Room size" options={[2, 3, 4, 5]} value={players} onChange={(v) => set({ players: v })} />
                : <p className="text-sm"><span className="font-semibold">Room size:</span> {players} players</p>}
              <p className="text-sm text-muted">A {size} by {size} grid. The word is {word}.</p>
            </div>
          );
        }}
      >
        {(room) => <div data-wide><Game room={room} /></div>}
      </OnlineRoom>
    </div>
  );
}

function Game({ room }: { room: R }) {
  const { view: s, seats, me } = room;
  const left = useCountdown(s.deadline === null ? null : room.local(s.deadline));
  const players: Player[] = seats.map((x, i) => ({ name: x.name, bot: false, avatar: i, me: i === me, away: room.away.includes(i), out: s.out[i] }));
  // The private grid can arrive a moment before the public view of the next round.
  const grid = room.secret?.round === s.round ? room.secret.grid ?? [] : [];

  if (s.phase === "arrange") {
    const canArrange = me >= 0 && !s.out[me] && !s.ready[me];
    const total = setupFor(s.out.filter((o) => !o).length).arrangeSec * 1000;
    const list = (
      <ul className="grid gap-2" aria-label="Players">
        {players.map((p, i) => !p.out && (
          <li key={i} className="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-line bg-card px-3 py-1.5">
            <Face player={p} />
            <span className="min-w-0 flex-1 truncate font-bold">{p.name}{p.me ? " (you)" : ""}</span>
            {p.away && <WifiOff size={16} className="text-muted" aria-label="Offline" />}
            {s.ready[i]
              ? <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 text-xs font-bold"><Check size={12} aria-hidden="true" />Ready</span>
              : <span className="text-sm text-muted">Arranging…</span>}
          </li>
        ))}
      </ul>
    );
    if (canArrange) return <Arrange key={s.round} size={s.size} left={left} total={total} onReady={(g) => room.send({ t: "ready", grid: g })}>{list}</Arrange>;
    return (
      <Enter key="waiting" className={`${panel} mx-auto grid w-full max-w-lg gap-4`}>
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">{me >= 0 && !s.out[me] ? "Your grid is ready." : "Players are arranging."}</p>
          <p className="mt-1 text-muted">The game starts when everyone is ready.</p>
        </div>
        {left !== null && <TimerBar left={left} total={total} />}
        {list}
      </Enter>
    );
  }

  const g = s.game!;
  if (s.phase === "first") return <WhoStarts player={players[g.turn]} />;

  if (s.phase === "over") {
    const w = g.winner!;
    const word = wordFor(s.size);
    const chosen = players.filter((_, i) => s.again[i] && !room.away.includes(i));
    const mine = me >= 0 && s.again[me];
    const alone = players.every((p) => p.me || p.away);
    return (
      <Result
        word={word} players={players} winner={w} cut={s.cut ?? []}
        subtitle={s.cut && s.cut[w] >= word.length ? `BINGO after ${g.called.length} numbers.` : "Everyone else left the game."}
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

  const strike = g.phase === "strike";
  const away = !strike && room.away.includes(g.turn);
  return (
    <Table
      game={{ ...g, size: s.size }} grid={grid} me={me} players={players}
      onCall={(n) => room.send({ t: "call", n })} onStrike={(n) => room.send({ t: "strike", n })}
      // The press carries its time in server time, so nobody wins by having the faster connection.
      onBingo={() => { const t = now(); room.send({ t: "bingo", at: 2 * t - room.local(t) }); }}
      timer={left !== null && <TimerBar left={left} total={strike ? STRIKE_MS : CALL_MS} note={away ? `, ${players[g.turn].name} is offline: the game plays for them` : strike ? " to strike it" : ` for ${g.turn === me ? "you" : players[g.turn].name} to call`} />}
    />
  );
}

/** "Starting in 8s" once two people have chosen Play again. */
function Again({ room }: { room: R }) {
  const at = room.view.againAt;
  const left = useCountdown(at === null ? null : room.local(at));
  return left === null ? null : <> Starting in {Math.ceil(left / 1000)}s.</>;
}
