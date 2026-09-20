"use client";
import { Bomb, Flame, Heart, PartyPopper } from "lucide-react";
import { useEffect, useState } from "react";
import PlayerSetup, { cleanNames } from "@/components/game/PlayerSetup";
import { randInt, shuffle } from "@/lib/random";
import { btnGhost, btnPrimary, panel } from "@/lib/ui";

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
const fuseMs = () => (10 + randInt(26)) * 1000;

const Hearts = ({ n, total }: { n: number; total: number }) => (
  <span role="img" aria-label={`${n} of ${total} lives left`} className="inline-flex gap-0.5 align-middle">
    {Array.from({ length: total }, (_, i) => (
      <Heart key={i} size={13} fill={i < n ? "currentColor" : "none"} aria-hidden="true" />
    ))}
  </span>
);

export default function PassTheBomb() {
  const [names, setNames] = useState(["Player 1", "Player 2", "Player 3"]);
  const [startLives, setStartLives] = useState(3);
  const [phase, setPhase] = useState<Phase>("setup");
  const [players, setPlayers] = useState<string[]>([]);
  const [lives, setLives] = useState<number[]>([]);
  const [holder, setHolder] = useState(0);
  const [deck, setDeck] = useState<string[]>([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [explodeAt, setExplodeAt] = useState(0);

  useEffect(() => {
    if (phase !== "live") return;
    const id = setInterval(() => {
      if (now() >= explodeAt) {
        clearInterval(id);
        setLives((l) => l.map((v, i) => (i === holder ? v - 1 : v)));
        setPhase("boom");
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase, explodeAt, holder]);

  const nextAlive = (from: number, l: number[]) => {
    for (let step = 1; step <= l.length; step++) {
      const i = (from + step) % l.length;
      if (l[i] > 0) return i;
    }
    return from;
  };

  function newGame() {
    const list = cleanNames(names);
    setPlayers(list); setLives(list.map(() => startLives)); setHolder(randInt(list.length));
    setDeck(shuffle(prompts)); setCardIdx(0); setPhase("ready");
  }
  const light = () => { setExplodeAt(now() + fuseMs()); setPhase("live"); };
  const pass = () => { setHolder(nextAlive(holder, lives)); setCardIdx((c) => (c + 1) % deck.length); };
  function afterBoom() {
    if (lives.filter((v) => v > 0).length <= 1) { setPhase("over"); return; }
    if (lives[holder] <= 0) setHolder(nextAlive(holder, lives));
    setCardIdx((c) => (c + 1) % deck.length);
    setPhase("ready");
  }

  if (phase === "setup") {
    return (
      <div className={`${panel} grid gap-7`}>
        <PlayerSetup names={names} onChange={setNames} min={2} max={12} />
        <label className="grid gap-2 font-display text-lg font-bold">
          Lives each
          <select
            value={startLives} onChange={(e) => setStartLives(+e.target.value)}
            className="min-h-11 rounded-2xl border-2 border-line bg-cream px-3 font-sans text-base font-normal"
          >
            {[1, 2, 3, 5].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <button type="button" className={btnPrimary} onClick={newGame}>Start</button>
        <p className="text-muted">A hidden fuse is ticking. Say something that fits the prompt, then pass the phone. Don’t be holding it when it goes off.</p>
      </div>
    );
  }

  const roster = (
    <ul className="mt-8 flex flex-wrap justify-center gap-2 text-sm">
      {players.map((n, i) => (
        <li key={i} className={`rounded-full px-3 py-1.5 ${i === holder && phase !== "over" ? "bg-lav-soft font-bold" : "bg-cream"} ${lives[i] <= 0 ? "line-through opacity-50" : ""}`}>
          {n} <span className="text-pink"><Hearts n={Math.max(lives[i], 0)} total={startLives} /></span>
        </li>
      ))}
    </ul>
  );

  if (phase === "ready") {
    return (
      <div className={`${panel} text-center`}>
        <p className="text-muted">Bomb goes to</p>
        <p className="mt-2 font-display text-5xl font-extrabold">{players[holder]}</p>
        <button type="button" className={`${btnPrimary} mt-8`} onClick={light}>Light the fuse</button>
        {roster}
      </div>
    );
  }

  if (phase === "live") {
    return (
      <div className={`${panel} text-center`}>
        <div className="mx-auto grid size-28 place-items-center rounded-full bg-night motion-safe:animate-pulse" aria-hidden="true"><Bomb size={56} strokeWidth={1.5} className="text-white" /></div>
        <p className="mt-5 text-muted">Name…</p>
        <p className="font-display text-3xl font-extrabold sm:text-4xl" aria-live="polite">{deck[cardIdx]}</p>
        <p className="mt-4 text-lg"><span className="font-bold">{players[holder]}</span>, you’re holding it!</p>
        <button type="button" className={`${btnPrimary} mt-6 min-h-16 w-full text-xl sm:w-72`} onClick={pass}>Answered. Pass it!</button>
        {roster}
      </div>
    );
  }

  if (phase === "boom") {
    const out = lives[holder] <= 0;
    return (
      <div className={`${panel} text-center`}>
        <Flame size={64} strokeWidth={1.5} className="mx-auto text-pink" aria-hidden="true" />
        <p className="mt-3 font-display text-4xl font-extrabold">Boom!</p>
        <p className="mt-2 text-lg"><span className="font-bold">{players[holder]}</span> was holding it. {out ? "They’re out." : "They lose a life."}</p>
        <button type="button" className={`${btnPrimary} mt-8`} onClick={afterBoom}>Continue</button>
        {roster}
      </div>
    );
  }

  const winner = lives.findIndex((v) => v > 0);
  return (
    <div className={`${panel} text-center`}>
      <p className="text-muted">Last one standing</p>
      <p className="mt-2 font-display text-5xl font-extrabold">{players[winner] ?? "Nobody"}</p>
      <PartyPopper size={40} strokeWidth={1.5} className="mx-auto mt-3 text-lav-text" aria-hidden="true" />
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <button type="button" className={btnPrimary} onClick={newGame}>Play again</button>
        <button type="button" className={btnGhost} onClick={() => setPhase("setup")}>Change setup</button>
      </div>
      {roster}
    </div>
  );
}
