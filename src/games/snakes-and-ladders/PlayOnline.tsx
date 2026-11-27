"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, Dices, LogOut, Trophy } from "lucide-react";
import Die from "@/components/game/Die";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ResultCard from "@/components/game/ResultCard";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { button } from "@/lib/ui";
import { TOKEN_COLORS, TokenBoard } from "./Board";
import type { Move } from "./engine";
import { BOT_NAMES, JUMP_MS, REVEAL_MS, WALK_MS, moveDuration, snlOnline, type SnlMove, type SnlState } from "./online";

type View = ReturnType<typeof snlOnline.view>;

/** Snakes & Ladders with friends, each on their own phone. */
export default function PlayOnline({ initialCode, onExit, switchRow }: { initialCode: string; onExit: () => void; switchRow: (label: string, help: string, on: boolean, set: ((v: boolean) => void) | null) => React.ReactNode }) {
  return (
    <OnlineRoom
      game={snlOnline} title="Snakes & Ladders online" initialCode={initialCode} onExit={onExit} botNames={BOT_NAMES}
      blurb="2 to 4 players, each on their own phone. One of you makes a room, the rest join with its code. Add computer players if you're short."
      settings={(opts, set) => (
        <div className="grid gap-4">
          {switchRow("Exact roll to finish", "You must roll exactly what you need to land on 100.", opts.exactFinish !== false, set && ((v) => set({ exactFinish: v })))}
          {switchRow("Roll again on a 6", "A six gives another roll. Three sixes in a row lose the turn.", opts.sixAgain !== false, set && ((v) => set({ sixAgain: v })))}
        </div>
      )}
    >
      {(room) => <Race room={room} />}
    </OnlineRoom>
  );
}

/** Where the rolling token is drawn `t` ms into its move. */
function walkPosition(from: number, m: Move, t: number) {
  if (t < REVEAL_MS || m.path.length === 0) return from;
  const step = Math.floor((t - REVEAL_MS) / WALK_MS);
  if (step < m.path.length) return m.path[step];
  return t >= REVEAL_MS + m.path.length * WALK_MS + (m.final !== m.landed ? JUMP_MS / 3 : 0) ? m.final : m.landed;
}

function Race({ room }: { room: Room<View, unknown, SnlMove, SnlState> }) {
  const { view: s, seats, me } = room;
  const g = s.game;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const r = s.rolling;
  const myTurn = g.winner === null && g.turn === me && !r;

  // Animate the rolling token from the roll's server start time, so every phone moves in step.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!r && !s.deadline) return;
    const id = setInterval(() => setNow(Date.now()), r ? 60 : 500);
    return () => clearInterval(id);
  }, [r, s.deadline]);
  const rollKey = r?.key;
  useEffect(() => { if (rollKey !== undefined) sfx.flip(); }, [rollKey]);
  const t = r ? Math.max(0, now - (room.local(r.until) - moveDuration(r.move))) : 0;
  const display = g.positions.map((p, i) => (r && i === r.seat ? walkPosition(p, r.move, t) : p));

  // Sound when a move settles.
  const lastKey = useRef(s.key);
  useEffect(() => {
    if (s.key === lastKey.current || r || !s.last) { lastKey.current = s.key; return; }
    lastKey.current = s.key;
    const k = s.last.move.kind;
    if (k === "win") (s.last.seat === me ? sfx.win : sfx.wrong)();
    else if (k === "ladder") sfx.correct();
    else if (k === "snake" || k === "lost-turn") sfx.wrong();
    else sfx.tap();
  }, [s.key, r, s.last, me]);

  if (room.over) {
    const order = names.map((name, i) => ({ name, i, square: g.positions[i], rolls: g.rolls[i] })).sort((a, b) => b.square - a.square);
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={g.winner === me ? "You win!" : `${names[g.winner!]} wins!`}
        subtitle={`Reached 100 in ${g.rolls[g.winner!]} rolls.`}
        actions={[
          ...(room.backToLobby ? [{ label: "Back to lobby", onClick: room.backToLobby }] : []),
          { label: "Leave room", onClick: room.leave, icon: <LogOut size={18} aria-hidden="true" /> },
        ]}
      >
        <ol className="grid gap-2 text-left">
          {order.map((p) => (
            <li key={p.i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${p.i === g.winner ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
              <PlayerAvatar index={p.i} size={34} />
              <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
              <span className="text-sm text-muted">{p.i === g.winner ? "Finished" : `Square ${p.square}`} · {p.rolls} rolls</span>
            </li>
          ))}
        </ol>
      </ResultCard>
    );
  }

  const current = r ? r.seat : g.turn;
  const l = s.last;
  const who = l ? names[l.seat] : "";
  const message = r ? `${names[r.seat]} ${r.seat === me ? "roll" : "rolls"}…`
    : !l ? `${names[g.turn]} ${g.turn === me ? "go" : "goes"} first.`
    : l.move.kind === "win" ? `${who} reached 100!`
    : l.move.kind === "ladder" ? `Ladder! ${who} climbed from ${l.move.landed} to ${l.move.final}.`
    : l.move.kind === "snake" ? `Snake! ${who} slid from ${l.move.landed} down to ${l.move.final}.`
    : l.move.kind === "blocked" ? `${who} needed an exact roll to finish.`
    : l.move.kind === "lost-turn" ? `Three sixes in a row. ${who} lost the turn.`
    : `${who} moved to ${l.move.final}.${l.again ? " A six: roll again!" : ""}`;
  const secs = s.deadline ? Math.max(0, Math.ceil((room.local(s.deadline) - now) / 1000)) : null;
  const moveMs = r && t >= REVEAL_MS + r.move.path.length * WALK_MS ? JUMP_MS : WALK_MS;

  return (
    <div className="grid gap-4">
      <TokenBoard display={display} current={current} moveMs={moveMs} />
      <ul className="mx-auto grid w-full max-w-2xl grid-cols-2 gap-2" aria-label="Players">
        {names.map((name, i) => (
          <li key={i} className={`flex items-center gap-2 rounded-2xl border-2 px-2.5 py-2 ${i === current ? "border-lav-strong bg-lav-soft" : "border-line bg-card"}`}>
            {s.bots[i] ? <span className="grid size-[30px] place-items-center rounded-full bg-lav-soft text-lav-text"><Bot size={18} aria-hidden="true" /></span> : <PlayerAvatar index={i} size={30} />}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold leading-tight">{name}</span>
              <span className="block text-xs text-muted">{g.positions[i] === 0 ? "Start" : `Square ${g.positions[i]}`}</span>
            </span>
            <span className="size-3 shrink-0 rounded-full border border-night" style={{ background: TOKEN_COLORS[i] }} aria-hidden="true" />
          </li>
        ))}
      </ul>
      <div className="grid gap-3">
        <p className="min-h-6 text-center font-semibold" aria-live="polite">{myTurn ? `Your turn. Roll the die.${secs !== null ? ` ${secs}s left.` : ""}` : message}</p>
        <div className="flex items-center gap-4">
          <Die value={r?.face ?? l?.face ?? null} rollKey={r?.key ?? (l ? s.key - 1 : 0)} size={84} durationMs={750} />
          <button type="button" className={button("primary", "xl", "flex-1")} disabled={!myTurn} onClick={() => { sfx.tap(); room.send({ t: "roll", key: s.key }); }}>
            <Dices size={22} aria-hidden="true" /> {r ? "Rolling…" : myTurn ? "Roll" : `${names[g.turn]}'s turn`}
          </button>
        </div>
      </div>
    </div>
  );
}
