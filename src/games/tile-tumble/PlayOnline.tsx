"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, LogOut, Trophy } from "lucide-react";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ProgressBar from "@/components/game/ProgressBar";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { BOT_NAMES, SIZES, tileOnline, type SizeName, type TileMove, type TileState, type TileView } from "./online";
import TileCard from "./TileCard";

const SIZE_NAMES = Object.keys(SIZES) as SizeName[];

/** Tile Tumble with friends, each on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={tileOnline} title="Tile Tumble online" initialCode={initialCode} onExit={onExit} botNames={BOT_NAMES}
      blurb="2 to 4 players, each on their own phone. Take turns flipping two tiles; find a pair and you go again."
      settings={(opts, set) => set
        ? <Segmented label="Board size" options={SIZE_NAMES} value={SIZE_NAMES.includes(opts.size) ? opts.size : "Medium"} onChange={(v) => set({ size: v })} />
        : <p className="font-bold">{opts.size} board ({SIZES[opts.size] ?? 8} pairs)</p>}
    >
      {(room) => <Board room={room} />}
    </OnlineRoom>
  );
}

function Board({ room }: { room: Room<TileView, unknown, TileMove, TileState> }) {
  const { view: s, seats, me } = room;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const pairs = s.faces.length / 2;
  const found = s.matched.filter(Boolean).length / 2;
  const myTurn = !room.over && s.turn === me && s.resolveAt === null && s.up.length < 2;

  // Remember faces this phone has seen, so a tile can flip back without losing its picture mid-turn.
  const [known, setKnown] = useState<(number | null)[]>([]);
  const prevFaces = useRef<(number | null)[]>([]);
  useEffect(() => {
    if (prevFaces.current === s.faces) return;
    prevFaces.current = s.faces;
    setKnown((k) => s.faces.map((f, i) => f ?? k[i] ?? null));
  }, [s.faces]);

  // Sounds.
  const lastKey = useRef(s.key);
  useEffect(() => {
    if (s.key === lastKey.current) return;
    lastKey.current = s.key;
    if (room.over) { (s.scores[me] === Math.max(...s.scores) ? sfx.win : sfx.wrong)(); return; }
    if (s.last && s.last.key === s.key) (s.last.match ? sfx.correct : sfx.wrong)();
    else sfx.flip();
    if (s.turn === me && s.up.length === 0 && s.resolveAt === null) sfx.go();
  }, [s.key, s.last, s.turn, s.up.length, s.resolveAt, s.scores, me, room.over]);

  const now = useNow(!!s.deadline);
  const secs = s.deadline ? Math.max(0, Math.ceil((room.local(s.deadline) - now) / 1000)) : null;

  if (room.over) {
    const top = Math.max(...s.scores);
    const winners = names.filter((_, i) => s.scores[i] === top);
    const order = names.map((name, i) => ({ name, i, score: s.scores[i] })).sort((a, b) => b.score - a.score);
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={winners.length > 1 ? `Tie: ${winners.join(" & ")}` : winners[0] === "You" ? "You win!" : `${winners[0]} wins!`}
        subtitle={`${s.moves} moves to find all ${pairs} pairs.`}
        actions={[
          ...(room.backToLobby ? [{ label: "Back to lobby", onClick: room.backToLobby }] : []),
          { label: "Leave room", onClick: room.leave, icon: <LogOut size={18} aria-hidden="true" /> },
        ]}
      >
        <ol className="grid gap-2 text-left">
          {order.map((p) => (
            <li key={p.i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${p.score === top ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
              <PlayerAvatar index={p.i} size={34} />
              <span className="flex-1 font-bold">{p.name}{s.bots[p.i] ? " (computer)" : ""}</span>
              <span className="font-display text-xl font-extrabold tabular-nums">{p.score} {p.score === 1 ? "pair" : "pairs"}</span>
            </li>
          ))}
        </ol>
      </ResultCard>
    );
  }

  return (
    <div className="grid gap-5">
      <ProgressBar value={found / pairs} label={`${found} of ${pairs} pairs found`} />
      <ul className="flex flex-wrap gap-2 text-sm" aria-label="Scores">
        {names.map((n, i) => (
          <li key={i} className={`flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 ${i === s.turn ? "bg-sun-soft font-bold ring-2 ring-sun" : "border border-line bg-card"}`}>
            {s.bots[i] ? <span className="grid size-6 place-items-center rounded-full bg-lav-soft text-lav-text"><Bot size={14} aria-hidden="true" /></span> : <PlayerAvatar index={i} size={24} />} {n}: {s.scores[i]}
          </li>
        ))}
      </ul>
      <p className="text-center font-semibold" aria-live="polite">
        {myTurn ? `Your turn. Flip ${s.up.length ? "another" : "two"} tile${s.up.length ? "" : "s"}.${secs !== null ? ` ${secs}s left.` : ""}` : `${names[s.turn]}${names[s.turn] === "You" ? "r" : "'s"} turn.`}
      </p>
      <div className={`mx-auto grid w-full max-w-sm gap-2.5 ${pairs <= 6 ? "grid-cols-3" : "grid-cols-4"}`}>
        {s.faces.map((f, i) => (
          <TileCard
            key={i} index={i} face={f ?? known[i] ?? null} shown={f !== null} matched={s.matched[i]} disabled={!myTurn}
            onFlip={() => { if (myTurn && f === null) { sfx.flip(); room.send({ t: "flip", i, key: s.key }); } }}
          />
        ))}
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
