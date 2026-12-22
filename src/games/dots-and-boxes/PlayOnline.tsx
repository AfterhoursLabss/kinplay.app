"use client";
import { Check, ChevronLeft, WifiOff } from "lucide-react";
import { Chip, ColourPicker } from "@/components/game/ColourPicker";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import Segmented from "@/components/game/Segmented";
import TimerBar from "@/components/game/TimerBar";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { COLOURS, COLOUR_NAMES } from "@/lib/colours";
import { sfx } from "@/lib/feedback";
import { button, panel } from "@/lib/ui";
import { useCountdown } from "@/lib/useCountdown";
import { boxCount, defaultSize, initials, sizeFor } from "./engine";
import { TURN_MS, dotsOnline, type DotsMove, type DotsOnline } from "./online";
import { Result, SizeSelect, Table, WhoStarts, type Player } from "./parts";

type R = Room<DotsOnline, unknown, DotsMove, DotsOnline>;

/** Dots and Boxes with friends, each on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <div className="mx-auto w-full max-w-lg has-[[data-wide]]:max-w-none">
      <OnlineRoom
        game={dotsOnline} title="Dots and Boxes with friends" initialCode={initialCode} onExit={onExit}
        blurb="2 to 6 players, each on their own phone. One of you makes a room and picks its size, the rest join with the code."
        seatTarget={(o) => Number(o.players) || 2}
        settings={(opts, set) => {
          const players = Number(opts.players) || 2, dots = sizeFor(Number(opts.dots), players);
          return set ? (
            <div className="grid gap-4">
              <Segmented label="Room size" options={[2, 3, 4, 5, 6]} value={players} onChange={(v) => set({ players: v, dots: defaultSize(v) })} />
              <SizeSelect value={dots} onChange={(v) => set({ dots: v })} />
            </div>
          ) : (
            <div className="grid gap-1 text-sm">
              <p><span className="font-semibold">Room size:</span> {players} players</p>
              <p><span className="font-semibold">Board:</span> {dots} by {dots} dots, {boxCount(dots)} squares</p>
            </div>
          );
        }}
      >
        {(room) => (room.view.phase === "pick" ? <Pick room={room} /> : <div data-wide><Game room={room} /></div>)}
      </OnlineRoom>
    </div>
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
  const left = useCountdown(s.deadline === null ? null : room.local(s.deadline));
  const players: Player[] = seats.map((x, i) => ({ name: x.name, colour: s.picks[i] ?? COLOURS[i], me: i === me, away: room.away.includes(i), sat: s.sat[i] }));

  if (s.phase === "first") return <WhoStarts player={players[g.turn]} label={initials(players.map((p) => p.name))[g.turn]} />;

  if (s.phase === "over") {
    const chosen = players.filter((_, i) => s.again[i] && !room.away.includes(i));
    const mine = me >= 0 && s.again[me];
    const alone = players.every((p) => p.me || p.away);
    return (
      <Result
        game={g} players={players}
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

  const who = players[g.turn];
  return (
    <div className="grid gap-3">
      {(me < 0 || g.out[me]) && (
        <p role="status" className="rounded-2xl bg-sun-soft px-4 py-3 text-center text-sm font-semibold">
          {me >= 0 && !s.sat[me] ? "You were away for 5 turns, so you're out of this game." : "You're watching this game."} You can join in when it ends.
        </p>
      )}
      <Table
        game={g} players={players} canDraw={g.turn === me} onDraw={(line) => room.send({ t: "line", line })}
        timer={left !== null && <TimerBar left={left} total={TURN_MS} note={who.away ? `, ${who.name} is offline: the game plays for them` : who.me ? "" : ` for ${who.name}`} />}
      />
    </div>
  );
}

/** "Starting in 8s" once two people have chosen Play again. */
function Again({ room }: { room: R }) {
  const at = room.view.againAt;
  const left = useCountdown(at === null ? null : room.local(at));
  return left === null ? null : <> Starting in {Math.ceil(left / 1000)}s.</>;
}
