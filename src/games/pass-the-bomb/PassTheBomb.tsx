"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bomb, Flame, Heart, HeartCrack, RotateCcw, Trophy } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import PlayerSetup, { cleanNames } from "@/components/game/PlayerSetup";
import Segmented from "@/components/game/Segmented";
import TimerRing from "@/components/game/TimerRing";
import { sfx } from "@/lib/feedback";
import { track } from "@/lib/analytics";
import { randInt, shuffle } from "@/lib/random";
import { button, panel } from "@/lib/ui";
import { useGamePhase } from "@/lib/gamePhase";

type Phase = "setup" | "ready" | "live" | "boom" | "over";

const prompts = [
  "A fruit", "A country in Asia", "A Bollywood movie", "A type of pasta", "Something you find in a kitchen",
  "A cartoon character", "A board game", "An animal that lives in water", "A famous city", "Something that’s round",
  "A school subject", "A sport", "A street food", "A musical instrument", "Something you wear on your feet",
  "A superhero", "A vegetable", "A colour of the rainbow", "A mode of transport", "A festival",
  "A word that starts with S", "Something cold", "A job", "A song title", "Something in a bathroom",
  "A famous cricketer", "A dessert", "A thing you can plug in", "A bird", "Something with wheels",
  "A month of the year", "A drink", "A movie snack", "Something you’d take camping", "A Disney movie",
];

const now = () => Date.now();
const TURN_CHOICES = [5, 8, 12] as const;

function Hearts({ n, total }: { n: number; total: number }) {
  return (
    <span role="img" aria-label={`${n} of ${total} lives left`} className="inline-flex gap-0.5">
      {Array.from({ length: total }, (_, i) => (
        <Heart key={i} size={13} className={i < n ? "text-pink" : "text-muted"} fill={i < n ? "currentColor" : "none"} aria-hidden="true" />
      ))}
    </span>
  );
}

export default function PassTheBomb() {
  const [names, setNames] = useState(["Player 1", "Player 2", "Player 3"]);
  const [startLives, setStartLives] = useState(3);
  const [turnSeconds, setTurnSeconds] = useState<number>(8);
  const [phase, setPhase] = useState<Phase>("setup");
  const [players, setPlayers] = useState<string[]>([]);
  const [lives, setLives] = useState<number[]>([]);
  const [holder, setHolder] = useState(0);
  const [deck, setDeck] = useState<string[]>([]);
  const [cardIdx, setCardIdx] = useState(0);
  /** When the current turn runs out. Every pass moves it forward again, so each answer gets the full time. */
  const [deadline, setDeadline] = useState(0);
  const [left, setLeft] = useState(1); // fraction of the turn remaining (1 = full, 0 = boom)
  useGamePhase(phase === "setup");

  useEffect(() => {
    if (phase !== "live") return;
    const id = setInterval(() => {
      const remaining = deadline - now();
      if (remaining <= 0) {
        clearInterval(id);
        setLeft(0);
        sfx.boom();
        setLives((l) => l.map((v, i) => (i === holder ? v - 1 : v)));
        setPhase("boom");
      } else {
        setLeft(remaining / (turnSeconds * 1000));
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase, deadline, holder, turnSeconds]);

  const nextAlive = (from: number, l: number[]) => {
    for (let step = 1; step <= l.length; step++) {
      const i = (from + step) % l.length;
      if (l[i] > 0) return i;
    }
    return from;
  };

  function newGame(replay = false) {
    sfx.select();
    const list = cleanNames(names);
    track("game_start", { game_id: "pass-the-bomb", replay, players: list.length, lives: startLives, turn_seconds: turnSeconds });
    setPlayers(list); setLives(list.map(() => startLives)); setHolder(randInt(list.length));
    setDeck(shuffle(prompts)); setCardIdx(0); setPhase("ready");
  }
  /** Give the holder a full turn: the timer restarts and the ring refills. */
  const startTurn = () => { setDeadline(now() + turnSeconds * 1000); setLeft(1); };
  const light = () => { sfx.go(); startTurn(); setPhase("live"); };
  const pass = () => { sfx.tap(); startTurn(); setHolder(nextAlive(holder, lives)); setCardIdx((c) => (c + 1) % deck.length); };
  function afterBoom() {
    sfx.tap();
    if (lives.filter((v) => v > 0).length <= 1) {
      sfx.win();
      track("game_end", { game_id: "pass-the-bomb", players: players.length, lives: startLives });
      setPhase("over");
      return;
    }
    if (lives[holder] <= 0) setHolder(nextAlive(holder, lives));
    setCardIdx((c) => (c + 1) % deck.length);
    setPhase("ready");
  }

  const roster = (
    <ul className="flex flex-wrap justify-center gap-2" aria-label="Players and lives">
      {players.map((n, i) => (
        <li
          key={i}
          className={`flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-sm ${
            i === holder && (phase === "live" || phase === "ready") ? "bg-lav-soft font-bold ring-2 ring-lav-strong" : "border border-line bg-card"
          } ${lives[i] <= 0 ? "line-through opacity-40" : ""}`}
        >
          <PlayerAvatar index={i} size={26} /> {n} <Hearts n={Math.max(lives[i], 0)} total={startLives} />
        </li>
      ))}
    </ul>
  );

  if (phase === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Don’t be holding it!</p>
          <p className="mt-1 text-muted">Answer before the ring runs out, then pass it on.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <PlayerSetup names={names} onChange={setNames} min={2} max={12} />
          <Segmented label="Lives each" options={[1, 2, 3, 5]} value={startLives} onChange={setStartLives} />
          <Segmented label="Time to answer" options={TURN_CHOICES} value={turnSeconds as (typeof TURN_CHOICES)[number]} onChange={setTurnSeconds} format={(n) => `${n} sec`} />
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => newGame()}>Start</button>
      </Enter>
    );
  }

  if (phase === "ready") {
    return (
      <Enter key={`ready${holder}${cardIdx}`} className="grid gap-8 text-center">
        <div>
          <p className="text-muted">Bomb goes to</p>
          <PlayerAvatar index={holder} size={112} className="mx-auto mt-4 ring-4 ring-card" />
          <p className="mt-4 break-words font-display text-5xl font-extrabold">{players[holder]}</p>
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={light}>Light the fuse</button>
        {roster}
      </Enter>
    );
  }

  if (phase === "live") {
    return (
      <div className="grid gap-6 text-center">
        <TimerRing progress={left} size={208} stroke={12} tickMs={100} label={`${Math.ceil(left * turnSeconds)} seconds left to answer`}>
          <motion.div
            className="grid size-40 place-items-center rounded-full bg-night text-white"
            animate={{ rotate: [-4, 4, -4], scale: [1, 1.05, 1] }} transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
            aria-hidden="true"
          >
            <Bomb size={72} strokeWidth={1.5} />
          </motion.div>
        </TimerRing>
        <div className={`${panel} !p-5`}>
          <p className="text-sm font-semibold text-muted">Name…</p>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={cardIdx} initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.18 }} className="mt-1 font-display text-3xl font-extrabold leading-tight" aria-live="polite"
            >
              {deck[cardIdx]}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="flex items-center justify-center gap-3">
          <PlayerAvatar index={holder} size={44} />
          <p className="text-lg"><span className="font-bold">{players[holder]}</span> has the bomb</p>
        </div>
        <button type="button" className={button("primary", "xl", "min-h-20! w-full text-2xl")} onClick={pass}>Answered. Pass it!</button>
        {roster}
      </div>
    );
  }

  if (phase === "boom") {
    const out = lives[holder] <= 0;
    return (
      <>
        <motion.div
          className="pointer-events-none fixed inset-0 z-50 bg-pink" aria-hidden="true"
          initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }}
        />
        <motion.div
          className="grid gap-6 text-center" initial={{ x: 0 }} animate={{ x: [0, -14, 14, -10, 10, -4, 4, 0] }} transition={{ duration: 0.5 }}
        >
          <motion.div initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 12 }}>
            <span className="mx-auto grid size-28 place-items-center rounded-full bg-pink text-night" aria-hidden="true"><Flame size={60} strokeWidth={1.75} fill="currentColor" fillOpacity={0.25} /></span>
          </motion.div>
          <div>
            <p className="font-display text-5xl font-extrabold">Boom!</p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <PlayerAvatar index={holder} size={44} />
              <p className="text-lg"><span className="font-bold">{players[holder]}</span> was holding it</p>
            </div>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-pink-soft px-4 py-1.5 font-bold">
              <HeartCrack size={18} aria-hidden="true" /> {out ? "Out of lives" : "Lost a life"}
            </p>
          </div>
          <button type="button" className={button("primary", "xl", "w-full")} onClick={afterBoom}>Continue</button>
          {roster}
        </motion.div>
      </>
    );
  }

  const winner = lives.findIndex((v) => v > 0);
  return (
    <Enter key="over" className="grid gap-6 text-center">
      <div>
        <motion.div initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
          <Trophy size={72} strokeWidth={1.5} className="mx-auto text-sun" fill="currentColor" aria-hidden="true" />
        </motion.div>
        <p className="mt-3 text-muted">Last one standing</p>
        {winner >= 0 && <PlayerAvatar index={winner} size={96} className="mx-auto mt-3 ring-4 ring-sun" />}
        <p className="mt-3 font-display text-5xl font-extrabold">{players[winner] ?? "Nobody"}</p>
      </div>
      <div className="grid gap-3">
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => newGame(true)}>Play again</button>
        <button type="button" className={button("ghost", "md", "w-full")} onClick={() => { sfx.tap(); setPhase("setup"); }}>
          <RotateCcw size={18} aria-hidden="true" /> Change setup
        </button>
      </div>
      {roster}
    </Enter>
  );
}
