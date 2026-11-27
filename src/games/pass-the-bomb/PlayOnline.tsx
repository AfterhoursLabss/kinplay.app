"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Bomb, Flame, Heart, HeartCrack, LogOut, Send, Trophy } from "lucide-react";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import TimerRing from "@/components/game/TimerRing";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { button, input, panel } from "@/lib/ui";
import { TURN_CHOICES, bombOnline, type BombMove, type BombState, type BombView } from "./online";

/** Pass the Bomb with friends, each on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={bombOnline} title="Pass the Bomb online" initialCode={initialCode} onExit={onExit}
      blurb="2 to 12 players, each on their own phone. When the bomb is yours, type an answer to the prompt to pass it on. Don't be holding it when it goes off."
      settings={(opts, set) => set ? (
        <>
          <Segmented label="Lives each" options={[1, 2, 3, 5] as const} value={([1, 2, 3, 5] as number[]).includes(opts.lives) ? (opts.lives as 3) : 3} onChange={(v) => set({ lives: v })} />
          <Segmented label="Time to answer" options={TURN_CHOICES} value={(TURN_CHOICES as readonly number[]).includes(opts.seconds) ? (opts.seconds as 15) : 15} onChange={(v) => set({ seconds: v })} format={(n) => `${n} sec`} />
        </>
      ) : <p className="font-bold">{opts.lives} lives · {opts.seconds} seconds to answer</p>}
    >
      {(room) => <Game room={room} />}
    </OnlineRoom>
  );
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function Hearts({ n, total }: { n: number; total: number }) {
  return (
    <span role="img" aria-label={`${n} of ${total} lives left`} className="inline-flex gap-0.5">
      {Array.from({ length: total }, (_, i) => <Heart key={i} size={13} className={i < n ? "text-pink" : "text-muted"} fill={i < n ? "currentColor" : "none"} aria-hidden="true" />)}
    </span>
  );
}

function Game({ room }: { room: Room<BombView, unknown, BombMove, BombState> }) {
  const { view: s, seats, me } = room;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const mine = s.phase === "live" && s.holder === me;
  const now = useNow(s.phase === "live");
  const left = s.phase === "live" ? Math.max(0, Math.min(1, (room.local(s.until) - now) / s.turnMs)) : 0;

  // Sounds: a tick on each pass, a boom, a go when the bomb lands on you.
  const lastKey = useRef(s.key);
  useEffect(() => {
    if (s.key === lastKey.current) return;
    lastKey.current = s.key;
    if (s.phase === "boom") sfx.boom();
    else if (s.phase === "over") (s.lives[me] > 0 ? sfx.win : sfx.tap)();
    else if (s.holder === me) sfx.go();
    else sfx.tap();
  }, [s.key, s.phase, s.holder, s.lives, me]);

  const roster = (
    <ul className="flex flex-wrap justify-center gap-2" aria-label="Players and lives">
      {names.map((n, i) => (
        <li key={i} className={`flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-sm ${i === s.holder && s.phase === "live" ? "bg-lav-soft font-bold ring-2 ring-lav-strong" : "border border-line bg-card"} ${s.lives[i] <= 0 ? "line-through opacity-40" : ""}`}>
          <PlayerAvatar index={i} size={26} /> {n} <Hearts n={Math.max(s.lives[i], 0)} total={s.startLives} />
        </li>
      ))}
    </ul>
  );

  if (room.over) {
    const winner = s.lives.findIndex((v) => v > 0);
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={winner === me ? "You survived!" : `${names[winner] ?? "Nobody"} wins!`}
        subtitle="Last one standing."
        actions={[
          ...(room.backToLobby ? [{ label: "Back to lobby", onClick: room.backToLobby }] : []),
          { label: "Leave room", onClick: room.leave, icon: <LogOut size={18} aria-hidden="true" /> },
        ]}
      >
        {roster}
      </ResultCard>
    );
  }

  if (s.phase === "boom") {
    const out = s.lives[s.holder] <= 0;
    return (
      <>
        <motion.div className="pointer-events-none fixed inset-0 z-50 bg-pink" aria-hidden="true" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />
        <motion.div className="grid gap-6 text-center" initial={{ x: 0 }} animate={{ x: [0, -14, 14, -10, 10, -4, 4, 0] }} transition={{ duration: 0.5 }}>
          <span className="mx-auto grid size-28 place-items-center rounded-full bg-pink text-night" aria-hidden="true"><Flame size={60} strokeWidth={1.75} fill="currentColor" fillOpacity={0.25} /></span>
          <div>
            <p className="font-display text-5xl font-extrabold">Boom!</p>
            <p className="mt-3 text-lg"><span className="font-bold">{names[s.holder]}</span> {s.holder === me ? "were" : "was"} holding it</p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-pink-soft px-4 py-1.5 font-bold"><HeartCrack size={18} aria-hidden="true" /> {out ? "Out of lives" : "Lost a life"}</p>
          </div>
          {roster}
        </motion.div>
      </>
    );
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (norm(t).replace(/ /g, "").length < 2) { setError("Type a real answer."); return; }
    if (s.answers.some((a) => norm(a.text) === norm(t))) { setError("Someone already said that. Try another."); return; }
    setError(""); setText("");
    room.send({ t: "answer", key: s.key, text: t });
  }

  return (
    <div className="grid gap-5 text-center">
      <TimerRing progress={left} size={176} stroke={11} tickMs={100} label={`${Math.ceil((left * s.turnMs) / 1000)} seconds left`}>
        <motion.div className="grid size-32 place-items-center rounded-full bg-night text-white" animate={{ rotate: [-4, 4, -4], scale: [1, 1.05, 1] }} transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }} aria-hidden="true">
          <Bomb size={60} strokeWidth={1.5} />
        </motion.div>
      </TimerRing>
      <div className={`${panel} !p-5`}>
        <p className="text-sm font-semibold text-muted">Name…</p>
        <p className="mt-1 font-display text-3xl font-extrabold leading-tight" aria-live="polite">{s.prompt}</p>
      </div>
      {mine ? (
        <form onSubmit={send} className="grid gap-2">
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <input className={input} value={text} autoFocus maxLength={40} placeholder="Your answer" aria-label="Your answer" onChange={(e) => { setText(e.target.value); setError(""); }} />
            <button type="submit" className={button("primary", "md")}><Send size={18} aria-hidden="true" /> Pass</button>
          </div>
          {error && <p role="alert" className="text-sm font-semibold">{error}</p>}
        </form>
      ) : (
        <p className="flex items-center justify-center gap-3 text-lg"><PlayerAvatar index={s.holder} size={40} /><span><span className="font-bold">{names[s.holder]}</span> has the bomb</span></p>
      )}
      {s.answers.length > 0 && (
        <ol className="grid gap-1.5 text-left text-sm" aria-label="Recent answers">
          {s.answers.slice(-3).reverse().map((a, k) => (
            <li key={k} className="flex items-center gap-2 rounded-2xl border border-line bg-card px-3 py-1.5">
              <PlayerAvatar index={a.seat} size={22} /><span className="font-bold">{names[a.seat]}</span><span className="text-muted">{a.prompt}:</span><span className="min-w-0 flex-1 truncate font-semibold">{a.text}</span>
            </li>
          ))}
        </ol>
      )}
      {roster}
    </div>
  );
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [active]);
  return now;
}
