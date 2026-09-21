"use client";
import { useEffect, useState } from "react";
import { Eye, Pause, Play, RotateCcw, VenetianMask } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import PlayerSetup, { cleanNames } from "@/components/game/PlayerSetup";
import ProgressBar from "@/components/game/ProgressBar";
import Segmented from "@/components/game/Segmented";
import Select from "@/components/game/Select";
import { sfx } from "@/lib/feedback";
import { pick, randInt, shuffle } from "@/lib/random";
import { button, panel } from "@/lib/ui";
import { ALL_CATEGORIES, wordCategories, type WordEntry } from "./words";

type Phase = "setup" | "pass" | "reveal" | "discuss" | "result";
interface Round { entry: WordEntry; category: string; imposters: number[]; starter: number }

const DISCUSS_SECONDS = 180;
const maxImposters = (n: number) => Math.max(1, Math.floor((n - 1) / 2));

export default function Imposter() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [names, setNames] = useState(["Player 1", "Player 2", "Player 3", "Player 4"]);
  const [impostersWanted, setImpostersWanted] = useState(1);
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [tellImposter, setTellImposter] = useState(true);
  const [round, setRound] = useState<Round | null>(null);
  const [turn, setTurn] = useState(0);
  const [flipped, setFlipped] = useState(false);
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
    sfx.select();
    const pool = wordCategories
      .filter((c) => category === ALL_CATEGORIES || c.name === category)
      .flatMap((c) => c.entries.map((entry) => ({ entry, category: c.name })));
    const fresh = pool.filter((p) => !used.includes(p.entry.word));
    const chosen = pick(fresh.length ? fresh : pool);
    setUsed(fresh.length ? [...used, chosen.entry.word] : [chosen.entry.word]);
    setRound({
      ...chosen,
      imposters: shuffle(Array.from({ length: players.length }, (_, i) => i)).slice(0, imposterCount),
      starter: randInt(players.length),
    });
    setTurn(0); setFlipped(false); setPhase("pass");
  }

  function next() {
    sfx.tap();
    setFlipped(false);
    if (turn + 1 < players.length) { setTurn(turn + 1); setPhase("pass"); }
    else { setSecs(DISCUSS_SECONDS); setRunning(false); setPhase("discuss"); }
  }

  if (phase === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <VenetianMask size={44} strokeWidth={1.75} className="mx-auto text-lav-text" aria-hidden="true" />
          <p className="mt-2 font-display text-2xl font-extrabold">Who’s the odd one out?</p>
          <p className="mt-1 text-muted">Everyone gets a word. One of you got a different one.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <PlayerSetup names={names} onChange={setNames} min={3} max={12} />
          <Select label="Category" value={category} onChange={setCategory}>
            {[ALL_CATEGORIES, ...wordCategories.map((c) => c.name)].map((c) => <option key={c}>{c}</option>)}
          </Select>
          <Segmented label="Imposters" options={Array.from({ length: maxImposters(players.length) }, (_, i) => i + 1)} value={imposterCount} onChange={setImpostersWanted} />
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold">Tell imposters their role</p>
              <p className="text-sm text-muted">Off = sneaky mode. They won’t know they’re different.</p>
            </div>
            <button
              type="button" role="switch" aria-checked={tellImposter} aria-label="Tell imposters their role" onClick={() => { sfx.tap(); setTellImposter(!tellImposter); }}
              className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${tellImposter ? "bg-lav-strong" : "bg-line"}`}
            >
              <span className={`absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform ${tellImposter ? "translate-x-6" : ""}`} />
            </button>
          </div>
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={start}>Deal the words</button>
        <Rules />
      </Enter>
    );
  }

  if (!round) return null;
  const isImposter = round.imposters.includes(turn);

  if (phase === "pass") {
    return (
      <Enter key={`pass${turn}`} className="text-center">
        <ProgressBar value={turn / players.length} label="Players who have seen their word" />
        <PlayerAvatar index={turn} size={128} className="mx-auto mt-10 ring-4 ring-card" />
        <p className="mt-6 text-muted">Pass the phone to</p>
        <p className="break-words font-display text-5xl font-extrabold">{players[turn]}</p>
        <p className="mt-2 text-muted">{turn + 1} of {players.length}. Keep the screen hidden from everyone else.</p>
        <button type="button" className={button("primary", "xl", "mt-8 w-full")} onClick={() => { sfx.tap(); setPhase("reveal"); }}>
          I’m {players[turn]}
        </button>
      </Enter>
    );
  }

  if (phase === "reveal") {
    const word = isImposter ? round.entry.related : round.entry.word;
    const hint = isImposter ? round.entry.relatedHint : round.entry.hint;
    const last = turn + 1 === players.length;
    return (
      <Enter key={`reveal${turn}`} className="text-center">
        <ProgressBar value={(turn + 0.5) / players.length} label="Players who have seen their word" />
        <p className="mt-5 font-semibold text-muted">{players[turn]}, tap the card</p>
        <button
          type="button" aria-pressed={flipped} aria-label={flipped ? "Hide my word" : "Reveal my word"}
          onClick={() => { sfx.flip(); setFlipped(!flipped); }}
          className="mt-4 block w-full [perspective:1000px]"
        >
          <span className={`relative block h-80 w-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:duration-0 ${flipped ? "[transform:rotateY(180deg)]" : ""}`}>
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[2rem] bg-lav-strong text-white shadow-[0_6px_0_0_var(--lav-edge)] [backface-visibility:hidden]">
              <Eye size={48} strokeWidth={1.75} aria-hidden="true" />
              <span className="font-display text-2xl font-extrabold">Tap to reveal</span>
            </span>
            <span
              aria-hidden={!flipped}
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[2rem] border-2 border-line bg-card p-6 shadow-[0_6px_0_0_var(--line)] [backface-visibility:hidden] [transform:rotateY(180deg)]"
            >
              {isImposter && tellImposter && (
                <span className="mb-1 rounded-full bg-pink px-4 py-1.5 text-sm font-bold text-night">You are the imposter. Blend in.</span>
              )}
              <span className="text-sm font-semibold text-muted">Your word</span>
              <span className="break-words font-display text-5xl font-extrabold text-lav-text">{word}</span>
              <span className="mt-2 text-lg">Hint: <span className="text-muted">{hint}</span></span>
              <span className="text-sm text-muted">Category: {round.category}</span>
            </span>
          </span>
        </button>
        <button type="button" disabled={!flipped} className={button("primary", "xl", "mt-6 w-full")} onClick={next}>
          {last ? "Hide and start the round" : "Hide and pass it on"}
        </button>
      </Enter>
    );
  }

  if (phase === "discuss") {
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, "0");
    const R = 84;
    const C = 2 * Math.PI * R;
    return (
      <Enter key="discuss" className="grid gap-6 text-center">
        <div className="mx-auto flex w-fit items-center gap-3 rounded-2xl bg-lav-soft py-2 pl-2 pr-5">
          <PlayerAvatar index={round.starter} size={44} />
          <p className="text-left"><span className="font-bold">{players[round.starter]}</span> goes first</p>
        </div>
        <div className="relative mx-auto size-56" role="timer" aria-label={`${mm} minutes ${ss} seconds left`}>
          <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden="true">
            <circle cx="100" cy="100" r={R} fill="none" strokeWidth="14" className="stroke-line" />
            <circle
              cx="100" cy="100" r={R} fill="none" strokeWidth="14" strokeLinecap="round"
              className="stroke-lav-strong transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
              strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(secs / DISCUSS_SECONDS, 1))}
            />
          </svg>
          <span className="absolute inset-0 grid place-items-center font-display text-5xl font-extrabold tabular-nums">{mm}:{ss}</span>
        </div>
        <p className="text-muted">One clue each about your word. Not too obvious, not too vague. Then vote out loud.</p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={button("ghost")} disabled={secs === 0} onClick={() => { sfx.tap(); setRunning(!running); }}>
            {running ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            {running ? "Pause" : "Timer"}
          </button>
          <button type="button" className={button("ghost")} onClick={() => { sfx.tap(); setSecs((s) => s + 30); }}>+30 sec</button>
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => { setRunning(false); sfx.win(); setPhase("result"); }}>
          We voted. Reveal!
        </button>
      </Enter>
    );
  }

  return (
    <Enter key="result" className="grid gap-6 text-center">
      <div>
        <p className="text-muted">{round.imposters.length > 1 ? "The imposters were" : "The imposter was"}</p>
        <div className="mt-3 flex justify-center gap-3">
          {round.imposters.map((i) => <PlayerAvatar key={i} index={i} size={88} className="ring-4 ring-pink" />)}
        </div>
        <p className="mt-3 font-display text-4xl font-extrabold">{round.imposters.map((i) => players[i]).join(" & ")}</p>
      </div>
      <dl className="grid gap-3 text-left">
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
      <div className="grid gap-3">
        <button type="button" className={button("primary", "xl", "w-full")} onClick={start}>Play again</button>
        <button type="button" className={button("ghost", "md", "w-full")} onClick={() => setPhase("setup")}>
          <RotateCcw size={18} aria-hidden="true" /> Change setup
        </button>
      </div>
    </Enter>
  );
}

function Rules() {
  return (
    <details className="rounded-2xl bg-lav-soft px-4 py-3">
      <summary className="font-bold">How to play</summary>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted">
        <li>Pass the phone around. Everyone privately sees a word and a hint.</li>
        <li>Most players share the same word. The imposter gets a look-alike word with its own hint.</li>
        <li>Take turns saying one clue about your word out loud.</li>
        <li>Discuss, then vote. Can the crew catch the imposter, or can the imposter fool everyone?</li>
      </ol>
    </details>
  );
}
