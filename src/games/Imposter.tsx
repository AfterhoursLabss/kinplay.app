"use client";
import { useEffect, useState } from "react";
import PlayerSetup, { cleanNames } from "@/components/PlayerSetup";
import { btnGhost, btnPrimary, panel } from "@/components/ui";
import { ALL_CATEGORIES, wordCategories, type WordEntry } from "./imposterWords";

type Phase = "setup" | "pass" | "reveal" | "discuss" | "result";
interface Round { entry: WordEntry; category: string; imposters: number[]; starter: number }

const DISCUSS_SECONDS = 180;
const maxImposters = (n: number) => Math.max(1, Math.floor((n - 1) / 2));
const randInt = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(arr: T[]) => arr[randInt(arr.length)];

function shuffledIndexes(n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function Imposter() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [names, setNames] = useState(["Player 1", "Player 2", "Player 3", "Player 4"]);
  const [impostersWanted, setImpostersWanted] = useState(1);
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [tellImposter, setTellImposter] = useState(true);
  const [round, setRound] = useState<Round | null>(null);
  const [turn, setTurn] = useState(0);
  const [used, setUsed] = useState<string[]>([]);
  const [secs, setSecs] = useState(DISCUSS_SECONDS);
  const [running, setRunning] = useState(false);

  const players = cleanNames(names);
  const imposterCount = Math.min(impostersWanted, maxImposters(players.length));

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSecs((s) => (s <= 1 ? (setRunning(false), 0) : s - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  function start() {
    const pool = wordCategories
      .filter((c) => category === ALL_CATEGORIES || c.name === category)
      .flatMap((c) => c.entries.map((entry) => ({ entry, category: c.name })));
    const fresh = pool.filter((p) => !used.includes(p.entry.word));
    const chosen = pick(fresh.length ? fresh : pool);
    setUsed(fresh.length ? [...used, chosen.entry.word] : [chosen.entry.word]);
    setRound({
      ...chosen,
      imposters: shuffledIndexes(players.length).slice(0, imposterCount),
      starter: randInt(players.length),
    });
    setTurn(0);
    setPhase("pass");
  }

  function next() {
    if (turn + 1 < players.length) { setTurn(turn + 1); setPhase("pass"); }
    else { setSecs(DISCUSS_SECONDS); setRunning(false); setPhase("discuss"); }
  }

  if (phase === "setup") {
    const count = players.length;
    return (
      <div className={`${panel} grid gap-7`}>
        <PlayerSetup names={names} onChange={setNames} min={3} max={12} />
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="grid gap-2 font-display text-lg font-bold">
            Category
            <select
              value={category} onChange={(e) => setCategory(e.target.value)}
              className="min-h-11 rounded-2xl border-2 border-line bg-cream px-3 font-sans text-base font-normal"
            >
              {[ALL_CATEGORIES, ...wordCategories.map((c) => c.name)].map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="grid gap-2 font-display text-lg font-bold">
            Imposters
            <select
              value={imposterCount} onChange={(e) => setImpostersWanted(+e.target.value)}
              className="min-h-11 rounded-2xl border-2 border-line bg-cream px-3 font-sans text-base font-normal"
            >
              {Array.from({ length: maxImposters(count) }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={tellImposter} onChange={(e) => setTellImposter(e.target.checked)} className="mt-1 size-5 accent-[#6d5de8]" />
          <span>
            <span className="font-semibold">Tell imposters their role</span>
            <span className="block text-muted">Off = sneaky mode. Imposters get a look-alike word and don’t know they’re different.</span>
          </span>
        </label>
        <button type="button" className={btnPrimary} onClick={start}>Deal the words</button>
        <Rules />
      </div>
    );
  }

  if (!round) return null;
  const isImposter = round.imposters.includes(turn);

  if (phase === "pass") {
    return (
      <div className={`${panel} text-center`}>
        <p className="text-muted">Pass the phone to</p>
        <p className="mt-2 font-display text-5xl font-extrabold">{players[turn]}</p>
        <p className="mt-2 text-muted">{turn + 1} of {players.length}. Make sure nobody else is looking.</p>
        <button type="button" className={`${btnPrimary} mt-8`} onClick={() => setPhase("reveal")}>Show my word</button>
      </div>
    );
  }

  if (phase === "reveal") {
    const word = isImposter ? round.entry.related : round.entry.word;
    const hint = isImposter ? round.entry.relatedHint : round.entry.hint;
    const last = turn + 1 === players.length;
    return (
      <div className={`${panel} text-center`}>
        <p className="text-sm font-semibold text-muted">{players[turn]}, your secret word</p>
        {isImposter && tellImposter && (
          <p className="mx-auto mt-3 w-fit rounded-full bg-pink-soft px-4 py-1.5 text-sm font-bold">You are the imposter. Blend in.</p>
        )}
        <p className="mt-4 font-display text-5xl font-extrabold text-lav-text sm:text-6xl">{word}</p>
        <p className="mt-4 text-lg">Hint: <span className="text-muted">{hint}</span></p>
        <p className="mt-1 text-sm text-muted">Category: {round.category}</p>
        <button type="button" className={`${btnPrimary} mt-8`} onClick={next}>
          {last ? "Hide & start the round" : "Hide & pass it on"}
        </button>
      </div>
    );
  }

  if (phase === "discuss") {
    const mm = String(Math.floor(secs / 60)).padStart(1, "0");
    const ss = String(secs % 60).padStart(2, "0");
    return (
      <div className={`${panel} text-center`}>
        <p className="text-muted">{players[round.starter]} goes first</p>
        <p className="mt-3 text-lg">Take turns giving one clue about your word. Not too obvious, not too vague. Then vote on who’s the odd one out.</p>
        <p className="mt-6 font-display text-6xl font-extrabold tabular-nums" role="timer" aria-label={`${mm} minutes ${ss} seconds left`}>{mm}:{ss}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" className={btnGhost} onClick={() => setRunning((r) => !r)} disabled={secs === 0}>{running ? "Pause" : "Start timer"}</button>
          <button type="button" className={btnGhost} onClick={() => setSecs((s) => s + 30)}>+30s</button>
        </div>
        <button type="button" className={`${btnPrimary} mt-8`} onClick={() => { setRunning(false); setPhase("result"); }}>We’ve voted. Reveal!</button>
      </div>
    );
  }

  return (
    <div className={`${panel} text-center`}>
      <p className="text-muted">{round.imposters.length > 1 ? "The imposters were" : "The imposter was"}</p>
      <p className="mt-2 font-display text-4xl font-extrabold sm:text-5xl">{round.imposters.map((i) => players[i]).join(" & ")}</p>
      <dl className="mt-6 grid gap-3 text-left sm:grid-cols-2">
        <div className="rounded-3xl bg-mint-soft p-5">
          <dt className="text-sm font-semibold text-muted">Crew word</dt>
          <dd className="mt-1 font-display text-2xl font-bold">{round.entry.word}</dd>
          <dd className="text-muted">{round.entry.hint}</dd>
        </div>
        <div className="rounded-3xl bg-pink-soft p-5">
          <dt className="text-sm font-semibold text-muted">Imposter word</dt>
          <dd className="mt-1 font-display text-2xl font-bold">{round.entry.related}</dd>
          <dd className="text-muted">{round.entry.relatedHint}</dd>
        </div>
      </dl>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <button type="button" className={btnPrimary} onClick={start}>Play again</button>
        <button type="button" className={btnGhost} onClick={() => setPhase("setup")}>Change setup</button>
      </div>
    </div>
  );
}

function Rules() {
  return (
    <details className="rounded-2xl bg-lav-soft px-4 py-3">
      <summary className="cursor-pointer font-semibold">How to play</summary>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted">
        <li>Pass the phone around. Everyone privately sees a word and a hint.</li>
        <li>Most players share the same word. The imposter gets a look-alike word with its own hint.</li>
        <li>Take turns saying one clue about your word out loud.</li>
        <li>Discuss, then vote. Can the crew catch the imposter, or can the imposter fool everyone?</li>
      </ol>
    </details>
  );
}
