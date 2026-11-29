"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { LogOut, Star } from "lucide-react";
import ResultCard from "@/components/game/ResultCard";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { button } from "@/lib/ui";
import Book from "./Book";
import type { GameState, Side } from "./engine";
import { pageWarsOnline, sideOfSeat, type PwMove, type PwState, type PwView } from "./online";
import { Desk, Switch, describe, hand } from "./parts";
import Sheet from "./Sheet";

/** Page Wars with a friend on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={pageWarsOnline} title="Page Wars online" initialCode={initialCode} onExit={onExit}
      blurb="Play the last-bench notebook game with a friend on their own phone. One of you makes a room, the other joins with its code. Seats are shuffled, so a coin toss decides who is Odd."
      settings={(opts, set) => (
        <div className="grid gap-4">
          {set ? (
            <>
              <Switch label="Quick game" help="3 characters each. The unused digits waste the turn." on={!!opts.quick} onChange={(v) => set({ quick: v })} />
              <Switch label="Bonus turn" help="Take down one of their characters and flip again." on={!!opts.bonusTurn} onChange={(v) => set({ bonusTurn: v })} />
            </>
          ) : <p className="font-bold">{opts.quick ? "Quick game" : "Full game"}{opts.bonusTurn ? " · bonus turns" : ""}</p>}
        </div>
      )}
    >
      {(room) => <Match room={room} />}
    </OnlineRoom>
  );
}

function Match({ room }: { room: Room<PwView, unknown, PwMove, PwState> }) {
  const live = room.view.game;
  const me = room.me >= 0 ? sideOfSeat(room.me) : null;
  const seatNames = room.seats.map((x) => x.name).join("|");
  const names = useMemo<Record<Side, string>>(() => {
    const [odd = "Odd", even = "Even"] = seatNames.split("|");
    return { odd: me === "odd" ? "You" : odd, even: me === "even" ? "You" : even };
  }, [seatNames, me]);

  // Show the sheets as they were until this phone's book has finished riffling to the new page.
  const [shown, setShown] = useState<GameState>(live);
  const [message, setMessage] = useState(`${names.odd} ${names.odd === "You" ? "are" : "is"} Odd and flip${names.odd === "You" ? "" : "s"} first.`);
  const [shot, setShot] = useState<number | null>(null);
  const flipping = live.flips !== shown.flips && live.page !== shown.page;
  const lastFlips = useRef(live.flips);
  useEffect(() => {
    // A target choice (no new page) is shown straight away.
    if (live.flips === lastFlips.current && live !== shown && live.log.length === shown.log.length && live.phase !== shown.phase) {
      const r = live.log[live.log.length - 1];
      const t = setTimeout(() => {
        setShown(live);
        if (r?.kind === "shoot" && r.target !== undefined) { setShot(r.target); setMessage(describe(r, names)); sfx.pew(); setTimeout(() => sfx.scribble(), 250); }
        if (live.phase === "game-over") setTimeout(() => sfx.bell(), 900);
      }, 0);
      return () => clearTimeout(t);
    }
    if (live.flips !== lastFlips.current) { lastFlips.current = live.flips; sfx.riffle(1.2); }
  }, [live, shown, names]);

  function settled() {
    const r = live.log[live.log.length - 1];
    setShown(live);
    setShot(null);
    if (r) setMessage(describe(r, names));
    if (r?.kind === "build" || r?.kind === "armed" || r?.kind === "load") sfx.pencil(); else if (r?.kind === "shoot") sfx.go(); else sfx.tap();
  }

  const now = useNow(!!room.view.deadline);
  const secs = room.view.deadline ? Math.max(0, Math.ceil((room.local(room.view.deadline) - now) / 1000)) : null;
  const g = shown;
  const myTurn = !!me && g.turn === me && !flipping;
  const targeting = myTurn && g.phase === "choosing-target";

  const sheet = (side: Side) => (
    <Sheet
      side={side} name={names[side]} characters={g.characters.filter((c) => c.owner === side)} active={g.phase !== "game-over" && g.turn === side}
      targeting={targeting && side !== me} onTarget={(digit) => room.send({ t: "target", flips: live.flips, digit })}
      shot={shot !== null && g.characters.some((c) => c.owner === side && c.digit === shot) ? shot : null}
      winner={g.phase === "game-over" && g.winner === side}
    />
  );

  if (room.over && g.phase === "game-over") {
    const w = g.winner!;
    return (
      <Desk>
        <ResultCard
          icon={<Star size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
          title={w === me ? "You win!" : `${names[w]} wins!`}
          subtitle={`Every one of the other side's characters is down after ${g.flips} flips.`}
          actions={[
            ...(room.backToLobby ? [{ label: "Back to lobby", onClick: room.backToLobby }] : []),
            { label: "Leave room", onClick: room.leave, icon: <LogOut size={18} aria-hidden="true" /> },
          ]}
        >
          {sheet(w)}
        </ResultCard>
      </Desk>
    );
  }

  return (
    <Desk>
      <div className="grid gap-4">
        <p className={`text-center text-xl font-bold ${hand}`}>
          {flipping ? "Flipping…" : targeting ? "Pick a target!" : myTurn ? "Your turn" : `${names[g.turn]}'s turn`}{secs !== null && !flipping ? ` · ${secs}s` : ""}
        </p>
        <Book page={live.page} flipKey={live.flips} onSettled={settled} onFlipRequest={() => room.send({ t: "flip", flips: live.flips })} disabled={!myTurn || g.phase !== "idle"} />
        <div className={`mx-auto mt-6 w-full max-w-xl rounded-sm bg-sun-soft px-4 py-2 text-center text-lg leading-snug ${hand}`} aria-live="polite">{flipping ? "…" : message}</div>
        <button type="button" className={button(g.turn === "odd" ? "primary" : "pink", "xl", "mx-auto w-full max-w-xs transition-colors")} disabled={!myTurn || g.phase !== "idle"} onClick={() => { sfx.tap(); room.send({ t: "flip", flips: live.flips }); }}>Flip!</button>
        <div className="grid gap-4 lg:grid-cols-2">{sheet(me === "even" ? "even" : "odd")}{sheet(me === "even" ? "odd" : "even")}</div>
      </div>
    </Desk>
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
