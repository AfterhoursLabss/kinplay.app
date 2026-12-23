"use client";
import { useEffect, useState } from "react";
import { ChevronLeft, Lightbulb, RotateCcw, Trophy } from "lucide-react";
import Enter from "@/components/game/Enter";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import Stat from "@/components/game/Stat";
import { track } from "@/lib/analytics";
import { useBestScore } from "@/lib/bestScore";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { LEVELS, type Level } from "@/lib/levels";
import { button, panel } from "@/lib/ui";
import { RANDOM, drawWord, guess, hint, lettersOf, newRound, scoreOf, winPoints, wrongLeft, wrongLetters, type Choice, type Round, type UsedWords } from "./engine";
import Figure from "./Figure";
import { Keyboard, WordTiles } from "./parts";
import { CATEGORIES } from "./words";

const LEVEL_HELP: Record<Level, string> = {
  Easy: "3 to 5 letters. 5 wrong letters end the game.",
  Medium: "6 to 8 letters. 10 wrong letters end the game.",
  Hard: "9 letters or more. 10 wrong letters end the game.",
};
/** How long the finished drawing or word stays up before the result. */
const RESULT_MS = 1400;

const USED_KEY = "kinplay-hangman-used";
const loadUsed = (): UsedWords => {
  try { return JSON.parse(localStorage.getItem(USED_KEY) ?? "null") ?? {}; } catch { return {}; }
};
const saveUsed = (used: UsedWords) => {
  try { localStorage.setItem(USED_KEY, JSON.stringify(used)); } catch {}
};

/** What the last letter did, for the line under the word. */
function message(r: Round) {
  const last = r.used.at(-1);
  if (r.phase === "won") return "You got it!";
  if (r.phase === "lost") return "No wrong letters left.";
  if (!last) return "Tap a letter to guess.";
  const n = lettersOf(r.word).filter((c) => c === last).length;
  if (n) return n === 1 ? `Yes, there is one ${last}.` : `Yes, ${last} is there ${n} times.`;
  return `No ${last}. Try another letter.`;
}

export default function Hangman() {
  const [round, setRound] = useState<Round | null>(null);
  const [showResult, setShowResult] = useState(false);
  useGamePhase(!round);

  const [level, setLevel] = useState<Level>("Easy");
  const [choice, setChoice] = useState<Choice>(RANDOM);
  const [streak, setStreak] = useState(0);
  const [best, submitBest] = useBestScore("hangman");
  const [total, submitTotal] = useBestScore("hangman-total");
  const [bestStreak, submitStreak] = useBestScore("hangman-streak");

  function start(replay = false) {
    sfx.select();
    const drawn = drawWord(choice, level, loadUsed(), Math.random);
    saveUsed(drawn.usedWords);
    track("game_start", { game_id: "hangman", replay, difficulty: level, category: choice });
    setShowResult(false);
    setRound(newRound(drawn.word, drawn.category));
  }

  /** Back to the start screen. Leaving an unfinished word ends the streak. */
  function back() {
    sfx.tap();
    if (round?.phase === "play") setStreak(0);
    setRound(null);
  }

  /** Shows a move, and saves the score when it ends the word. */
  function apply(next: Round) {
    if (!round || next === round) return;
    setRound(next);
    if (next.phase === "play") {
      if (wrongLeft(next) < wrongLeft(round)) sfx.wrong(); else sfx.correct();
      return;
    }
    const won = next.phase === "won", score = scoreOf(next);
    if (won) sfx.win(); else sfx.wrong();
    const run = won ? streak + 1 : 0;
    setStreak(run);
    if (won) { submitBest(score); submitTotal(total + score); submitStreak(run); }
    track("game_end", { game_id: "hangman", difficulty: next.level, category: next.category, result: next.phase, score, wrong: wrongLetters(next).length, hint: next.hinted, streak: run });
  }

  useEffect(() => {
    if (round?.phase !== "play") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !/^[a-z]$/i.test(e.key)) return;
      apply(guess(round, e.key.toUpperCase()));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const over = !!round && round.phase !== "play";
  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => setShowResult(true), RESULT_MS);
    return () => window.clearTimeout(id);
  }, [over]);

  if (!round) {
    return (
      <Enter key="start" className="mx-auto grid w-full max-w-lg gap-5">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Guess the hidden word.</p>
          <p className="mt-1 text-muted">One letter at a time. Every wrong letter draws a bit more of our friend.</p>
        </div>
        <div className={`${panel} grid gap-5`}>
          <div className="grid gap-2">
            <Segmented label="Level" options={LEVELS} value={level} onChange={setLevel} />
            <p className="text-sm text-muted">{LEVEL_HELP[level]}</p>
          </div>
          <fieldset>
            <legend className="font-display text-lg font-bold">Category</legend>
            <div className="mt-2 flex flex-wrap gap-2 pb-1">
              {([RANDOM, ...CATEGORIES] as Choice[]).map((c) => (
                <button
                  key={c} type="button" aria-pressed={c === choice} onClick={() => setChoice(c)}
                  className={`btn-3d min-h-11 flex-auto rounded-2xl border-2 px-3 text-sm font-bold [--depth:3px] ${
                    c === choice ? "border-lav-strong bg-lav-strong text-white [--edge:var(--lav-edge)]" : "border-line bg-card text-ink [--edge:var(--line)]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Start</button>
        <dl className="grid grid-cols-3 gap-2">
          <Stat label="Total score" value={total} tone="bg-lav-soft" />
          <Stat label="Best streak" value={bestStreak} tone="bg-sun-soft" />
          <Stat label="Best word" value={best} tone="bg-mint-soft" />
        </dl>
      </Enter>
    );
  }

  const parts = wrongLetters(round).length;

  if (showResult && over) {
    const won = round.phase === "won";
    return (
      <ResultCard
        icon={won
          ? <Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />
          : undefined}
        title={won ? "You got it!" : "Game over"}
        subtitle={won ? (parts ? `With ${parts} wrong ${parts === 1 ? "letter" : "letters"}${round.hinted ? " and a hint" : ""}.` : round.hinted ? "With a hint." : "Not one wrong letter!") : "Our friend is all drawn. The word was:"}
        actions={[
          { label: "Play again", onClick: () => start(true), icon: <RotateCcw size={20} aria-hidden="true" /> },
          { label: "Back", onClick: back, icon: <ChevronLeft size={18} aria-hidden="true" /> },
        ]}
      >
        {!won && <Figure level={round.level} parts={parts} className="mx-auto h-36" />}
        <WordTiles round={round} reveal />
        <dl className="grid grid-cols-3 gap-2">
          <Stat label="Score" value={scoreOf(round)} tone="bg-lav-soft" />
          <Stat label="Streak" value={streak} tone="bg-sun-soft" />
          <Stat label="Total score" value={total} tone="bg-mint-soft" />
        </dl>
      </ResultCard>
    );
  }

  return (
    <Enter key="game" className="grid gap-3 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center lg:gap-8">
      <div className="grid gap-3 sm:gap-4">
        <dl className="grid grid-cols-3 gap-2">
          <Stat label="Score" value={round.phase === "lost" ? 0 : winPoints(round)} tone="bg-lav-soft" />
          <Stat label="Streak" value={streak} tone="bg-sun-soft" />
          <Stat label="Wrong left" value={wrongLeft(round)} tone="bg-pink-soft" />
        </dl>
        <div className="grid justify-items-center gap-1 rounded-3xl border-2 border-line bg-card px-3 pb-3 pt-2">
          <p className="text-center font-display font-bold">{round.category} <span className="text-sm font-semibold text-muted">· {round.level}</span></p>
          <Figure level={round.level} parts={parts} className="h-[clamp(7.5rem,calc(100dvh-40rem),24rem)] max-w-full lg:h-[clamp(12rem,calc(100dvh-20rem),24rem)]" />
        </div>
      </div>
      <div className="grid gap-3 sm:gap-5">
        <WordTiles round={round} />
        <p aria-live="polite" className="min-h-6 text-center font-semibold text-muted">{message(round)}</p>
        <Keyboard round={round} onLetter={(l) => apply(guess(round, l))} />
        <div className="mt-1 grid grid-cols-2 gap-3">
          <button type="button" className={button("ghost", "md", "w-full")} onClick={back}>
            <ChevronLeft size={18} aria-hidden="true" /> Back
          </button>
          <button type="button" className={button("mint", "md", "w-full")} disabled={round.hinted || over} onClick={() => apply(hint(round, Math.random))}>
            <Lightbulb size={18} aria-hidden="true" /> {round.hinted ? "Hint used" : "Hint"}
          </button>
        </div>
      </div>
    </Enter>
  );
}
