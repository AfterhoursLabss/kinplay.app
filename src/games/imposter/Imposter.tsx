"use client";
import { useEffect, useState } from "react";
import { Eye, Pause, Play, RotateCcw } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import PlayerSetup, { cleanNames } from "@/components/game/PlayerSetup";
import ProgressBar from "@/components/game/ProgressBar";
import Segmented from "@/components/game/Segmented";
import TimerRing from "@/components/game/TimerRing";
import Select from "@/components/game/Select";
import { sfx } from "@/lib/feedback";
import { track } from "@/lib/analytics";
import { pick, randInt, shuffle } from "@/lib/random";
import { button, panel } from "@/lib/ui";
import CustomPairs, { customEntries, emptyPair, type CustomPair } from "./CustomPairs";
import { ALL_CATEGORIES, CUSTOM_CATEGORY, LEVELS, builtInPool, wordCategories, type Level, type WordEntry } from "./words";
import { useGamePhase } from "@/lib/gamePhase";
import OnlineButton from "@/components/online/OnlineButton";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import PlayOnline from "./PlayOnline";

type Phase = "setup" | "pass" | "reveal" | "discuss" | "result";
interface Round { entry: WordEntry; category: string; level: Level | null; imposters: number[]; starter: number }

/** Pairs already played this browser session, so a pair never repeats until its set is used up. */
const USED_KEY = "imposter-used-pairs";
const loadUsed = (): string[] => {
  try { return JSON.parse(sessionStorage.getItem(USED_KEY) ?? "[]"); } catch { return []; }
};
const saveUsed = (keys: string[]) => {
  try { sessionStorage.setItem(USED_KEY, JSON.stringify(keys)); } catch {}
};

const DISCUSS_SECONDS = 180;
const LEVEL_HELP: Record<Level, string> = {
  Easy: "Everyday words that are easy to tell apart.",
  Medium: "Familiar words from the same family.",
  Hard: "Near-identical pairs with vague hints.",
};
const maxImposters = (n: number) => Math.max(1, Math.floor((n - 1) / 2));

export default function Imposter() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [names, setNames] = useState(["Player 1", "Player 2", "Player 3", "Player 4"]);
  const [impostersWanted, setImpostersWanted] = useState(1);
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [level, setLevel] = useState<Level>("Easy");
  const [customPairs, setCustomPairs] = useState<CustomPair[]>([emptyPair()]);
  const [notice, setNotice] = useState<string | null>(null);
  const [tellImposter, setTellImposter] = useState(true);
  const [round, setRound] = useState<Round | null>(null);
  const [turn, setTurn] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [used, setUsed] = useState<string[]>(loadUsed);
  const [secs, setSecs] = useState(DISCUSS_SECONDS);
  const [total, setTotal] = useState(DISCUSS_SECONDS); // what the ring is measured against (grows with +30 sec)
  const [running, setRunning] = useState(false);
  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  useGamePhase(phase === "setup" && !online && !invite);

  const players = cleanNames(names);
  const imposterCount = Math.min(impostersWanted, maxImposters(players.length));
  const isCustom = category === CUSTOM_CATEGORY;
  const customReady = customEntries(customPairs);
  const pool = isCustom ? customReady : builtInPool(category, level);

  // The clock only ticks while it is running and time is left; hitting 0 stops it by itself.
  const ticking = running && secs > 0;
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setSecs((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [ticking]);

  // Beep once when the discussion time runs out.
  useEffect(() => {
    if (phase === "discuss" && secs === 0) sfx.go();
  }, [phase, secs]);

  function start(replay = false) {
    if (!pool.length) return;
    sfx.select();
    track("game_start", {
      game_id: "imposter", replay, players: players.length, imposters: imposterCount,
      category: isCustom ? "custom" : category, difficulty: isCustom ? "custom" : level, tell_role: tellImposter,
    });
    let fresh = pool.filter((p) => !used.includes(p.key));
    let base = used;
    let message: string | null = null;
    if (!fresh.length) {
      // Every pair in this set has been played: shuffle them back in.
      base = used.filter((k) => !pool.some((p) => p.key === k));
      // Don't immediately replay the pair that was just used.
      const last = used[used.length - 1];
      fresh = pool.length > 1 ? pool.filter((p) => p.key !== last) : pool;
      message = "You’ve played every pair in this set, so they’re shuffled back in.";
    }
    const chosen = pick(fresh);
    const nextUsed = [...base, chosen.key];
    setUsed(nextUsed);
    saveUsed(nextUsed);
    setNotice(message);
    setRound({
      entry: chosen,
      category: chosen.key.split("|")[0],
      level: isCustom ? null : level,
      imposters: shuffle(Array.from({ length: players.length }, (_, i) => i)).slice(0, imposterCount),
      starter: randInt(players.length),
    });
    setTurn(0); setFlipped(false); setPhase("pass");
  }

  function next() {
    sfx.tap();
    setFlipped(false);
    if (turn + 1 < players.length) { setTurn(turn + 1); setPhase("pass"); }
    else {
      // The discussion clock starts straight away; it can be paused.
      setSecs(DISCUSS_SECONDS); setTotal(DISCUSS_SECONDS); setRunning(true); setPhase("discuss");
    }
  }

  if (online || invite) return <PlayOnline initialCode={invite} onExit={() => { setOnline(false); clearInvite(); }} />;

  if (phase === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Who’s the odd one out?</p>
          <p className="mt-1 text-muted">Everyone gets a word. One of you got a different one.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <PlayerSetup names={names} onChange={setNames} min={3} max={12} />
          <Select label="Category" value={category} onChange={setCategory}>
            {[ALL_CATEGORIES, ...wordCategories.map((c) => c.name), CUSTOM_CATEGORY].map((c) => <option key={c}>{c}</option>)}
          </Select>
          {isCustom ? (
            <CustomPairs pairs={customPairs} onChange={setCustomPairs} />
          ) : (
            <div>
              <Segmented label="Difficulty" options={LEVELS} value={level} onChange={setLevel} />
              <p className="mt-2 text-sm text-muted">{LEVEL_HELP[level]} {pool.length} pairs in this set.</p>
            </div>
          )}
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
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} disabled={!pool.length} onClick={() => start()}>Deal the words</button>
          {isCustom && !pool.length && <p className="text-center text-sm text-muted">Fill in both words of at least one pair to start.</p>}
          <OnlineButton onClick={() => setOnline(true)} />
        </div>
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
        {notice && turn === 0 && <p role="status" className="mx-auto mt-4 w-fit rounded-2xl bg-sun-soft px-4 py-2 text-sm font-semibold">{notice}</p>}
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
              {hint && <span className="mt-2 text-lg">Hint: <span className="text-muted">{hint}</span></span>}
              <span className="text-sm text-muted">{round.level ? `${round.category} · ${round.level}` : round.category}</span>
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
    return (
      <Enter key="discuss" className="grid gap-6 text-center">
        <div className="mx-auto flex w-fit items-center gap-3 rounded-2xl bg-lav-soft py-2 pl-2 pr-5">
          <PlayerAvatar index={round.starter} size={44} />
          <p className="text-left"><span className="font-bold">{players[round.starter]}</span> goes first</p>
        </div>
        <TimerRing progress={secs / total} size={224} stroke={14} tickMs={1000} label={secs === 0 ? "Time is up" : `${mm} minutes ${ss} seconds left`}>
          <div>
            <span className="block font-display text-5xl font-extrabold tabular-nums">{mm}:{ss}</span>
            <span className="block text-sm font-semibold text-muted">{secs === 0 ? "Time’s up" : ticking ? "Discussing" : "Paused"}</span>
          </div>
        </TimerRing>
        <p className="text-muted">One clue each about your word. Not too obvious, not too vague. Then vote out loud.</p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={button("ghost")} disabled={secs === 0} onClick={() => { sfx.tap(); setRunning(!running); }}>
            {ticking ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            {ticking ? "Pause" : "Resume"}
          </button>
          <button
            type="button" className={button("ghost")}
            onClick={() => { sfx.tap(); setSecs((s) => s + 30); setTotal((t) => t + 30); }}
          >
            +30 sec
          </button>
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => {
          setRunning(false); sfx.win(); setPhase("result");
          track("game_end", {
            game_id: "imposter", players: players.length, imposters: imposterCount,
            category: isCustom ? "custom" : category, difficulty: isCustom ? "custom" : level,
          });
        }}>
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
          {round.entry.hint && <dd className="text-muted">{round.entry.hint}</dd>}
        </div>
        <div className="rounded-3xl bg-pink-soft p-5">
          <dt className="text-sm font-semibold text-muted">Imposter word</dt>
          <dd className="mt-1 font-display text-2xl font-bold">{round.entry.related}</dd>
          {round.entry.relatedHint && <dd className="text-muted">{round.entry.relatedHint}</dd>}
        </div>
      </dl>
      <div className="grid gap-3">
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start(true)}>Play again</button>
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
