"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Flame, RotateCcw, Trophy } from "lucide-react";
import Enter from "@/components/game/Enter";
import FeedbackSheet from "@/components/game/FeedbackSheet";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import PlayerSetup, { cleanNames } from "@/components/game/PlayerSetup";
import ProgressBar from "@/components/game/ProgressBar";
import Segmented from "@/components/game/Segmented";
import { sfx } from "@/lib/feedback";
import { track } from "@/lib/analytics";
import { shuffle } from "@/lib/random";
import { button, panel } from "@/lib/ui";
import { questionsFor } from "./questions";
import { LEVELS, type Level } from "@/lib/levels";
import { loadKeys, saveKeys, takeFresh } from "@/lib/sessionHistory";
import { useGamePhase } from "@/lib/gamePhase";
import OnlineButton from "@/components/online/OnlineButton";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import PlayOnline from "./PlayOnline";

interface Card { topic: string; q: string; options: string[]; answer: string }

const pts = (n: number) => `${n} ${n === 1 ? "pt" : "pts"}`;
const cheers = ["Correct!", "Nice one!", "You got it!", "Big brain!", "Nailed it!"];
const LETTERS = ["A", "B", "C", "D"];
const USED_KEY = "trivia-used-questions";
const LEVEL_HELP: Record<Level, string> = {
  Easy: "Common knowledge that anyone can answer.",
  Medium: "General knowledge with tempting wrong answers.",
  Hard: "Tough questions where every option looks right.",
};

export default function TriviaTrail() {
  const [names, setNames] = useState(["Player 1", "Player 2"]);
  const [perPlayer, setPerPlayer] = useState(3);
  const [level, setLevel] = useState<Level>("Easy");
  const [used, setUsed] = useState<string[]>(() => loadKeys(USED_KEY));
  const [notice, setNotice] = useState<string | null>(null);
  const [deck, setDeck] = useState<Card[] | null>(null);
  const [players, setPlayers] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [streaks, setStreaks] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const pool = questionsFor(level);
  const maxPerPlayer = Math.floor(pool.length / Math.max(names.length, 1));
  const choices = [3, 5, 8].filter((n) => n <= maxPerPlayer);
  const perPlayerShown = Math.min(perPlayer, choices[choices.length - 1] ?? 3);

  function start(replay = false) {
    sfx.select();
    const list = cleanNames(names);
    const rounds = Math.min(perPlayerShown, Math.floor(pool.length / list.length));
    track("game_start", { game_id: "trivia-trail", replay, players: list.length, questions_each: rounds, difficulty: level });
    // Questions already played this session are skipped until the whole set has been used.
    const draw = takeFresh(pool, used, rounds * list.length);
    setUsed(draw.used);
    saveKeys(USED_KEY, draw.used);
    setNotice(draw.reshuffled ? "You’ve played most questions at this level, so the oldest ones are coming back." : null);
    const cards = shuffle(draw.picked).map((x) => ({
      topic: x.topic, q: x.q, options: shuffle(x.a), answer: x.a[0],
    }));
    setPlayers(list); setScores(list.map(() => 0)); setStreaks(list.map(() => 0));
    setDeck(cards); setStep(0); setPicked(null);
  }

  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  useGamePhase(!deck && !online && !invite);

  if (online || invite) return <PlayOnline initialCode={invite} onExit={() => { setOnline(false); clearInvite(); }} />;

  if (!deck) {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Who knows the most?</p>
          <p className="mt-1 text-muted">Pass the phone. Answer in turn. Keep your streak alive.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <PlayerSetup names={names} onChange={setNames} min={1} max={8} />
          <div>
            <Segmented label="Difficulty" options={LEVELS} value={level} onChange={setLevel} />
            <p className="mt-2 text-sm text-muted">{LEVEL_HELP[level]} {pool.length} questions in this set.</p>
          </div>
          <Segmented label="Questions each" options={choices} value={perPlayerShown} onChange={setPerPlayer} />
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Start the trail</button>
          <OnlineButton onClick={() => setOnline(true)} />
        </div>
      </Enter>
    );
  }

  if (step >= deck.length) {
    const ranked = players.map((name, i) => ({ name, i, score: scores[i] })).sort((a, b) => b.score - a.score);
    const top = ranked[0].score;
    const winners = ranked.filter((r) => r.score === top);
    const solo = players.length === 1;
    return (
      <Enter key="results" className="grid gap-6 text-center">
        <div>
          <motion.div initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
            <Trophy size={72} strokeWidth={1.5} className="mx-auto text-sun" fill="currentColor" aria-hidden="true" />
          </motion.div>
          <p className="mt-3 text-muted">{solo ? "You scored" : winners.length > 1 ? "It’s a tie" : "Winner"}</p>
          <p className="font-display text-4xl font-extrabold">
            {solo ? `${top} / ${deck.length}` : winners.map((w) => w.name).join(" & ")}
          </p>
        </div>
        {!solo && (
          <ol className="grid gap-2 text-left">
            {ranked.map((r, rank) => (
              <li key={r.i} className={`relative overflow-hidden rounded-2xl border-2 bg-card ${r.score === top ? "border-sun" : "border-line"}`}>
                <motion.div
                  className={`absolute inset-y-0 left-0 ${r.score === top ? "bg-sun-soft" : "bg-lav-soft"}`} initial={{ width: 0 }}
                  animate={{ width: `${(r.score / Math.max(deck.length / players.length, 1)) * 100}%` }}
                  transition={{ delay: 0.15 + rank * 0.08, duration: 0.6, ease: "easeOut" }}
                />
                <div className="relative flex items-center gap-3 px-3 py-2.5">
                  <PlayerAvatar index={r.i} size={40} />
                  <span className="flex-1 font-bold">{r.name}</span>
                  <span className="font-display text-lg font-extrabold">{pts(r.score)}</span>
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start(true)}>Play again</button>
          <button type="button" className={button("ghost", "md", "w-full")} onClick={() => { sfx.tap(); setDeck(null); }}>
            <RotateCcw size={18} aria-hidden="true" /> Change setup
          </button>
        </div>
      </Enter>
    );
  }

  const card = deck[step];
  const who = step % players.length;
  const answered = picked !== null;
  const correct = picked === card.answer;
  const last = step + 1 === deck.length;

  function choose(option: string) {
    if (answered) return;
    setPicked(option);
    const ok = option === card.answer;
    (ok ? sfx.correct : sfx.wrong)();
    setScores((s) => s.map((v, i) => (i === who && ok ? v + 1 : v)));
    setStreaks((s) => s.map((v, i) => (i === who ? (ok ? v + 1 : 0) : v)));
  }

  function advance() {
    if (last) {
      sfx.win();
      track("game_end", { game_id: "trivia-trail", players: players.length, questions: deck!.length, top_score: Math.max(...scores), difficulty: level });
    } else sfx.tap();
    setStep(step + 1); setPicked(null);
  }

  return (
    <Enter key={`q${step}`} className={`grid gap-5 ${answered ? "pb-44" : ""}`}>
      <ProgressBar value={(step + (answered ? 1 : 0)) / deck.length} label={`Question ${step + 1} of ${deck.length}`} />
      {notice && step === 0 && <p role="status" className="mx-auto w-fit rounded-2xl bg-sun-soft px-4 py-2 text-center text-sm font-semibold">{notice}</p>}
      <div className="flex items-center gap-3">
        <PlayerAvatar index={who} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold leading-tight">{players[who]}</p>
          <p className="text-sm text-muted">{pts(scores[who])} · Question {step + 1} of {deck.length}</p>
        </div>
        {streaks[who] > 1 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-peach-soft px-3 py-1.5 font-bold text-ink" aria-label={`${streaks[who]} in a row`}>
            <Flame size={18} className="text-peach" fill="currentColor" aria-hidden="true" /> {streaks[who]}
          </span>
        )}
      </div>
      <div className={`${panel} !p-5`}>
        <span className="rounded-full bg-lav-soft px-3 py-1 text-sm font-bold">{card.topic}</span>
        <h2 className="mt-3 font-display text-2xl font-extrabold leading-snug sm:text-3xl">{card.q}</h2>
      </div>
      <ul className="grid gap-3">
        {card.options.map((o, i) => {
          const right = answered && o === card.answer;
          const wrong = answered && o === picked && !right;
          const tone = right
            ? "border-mint bg-mint-soft [--edge:var(--mint-edge)]"
            : wrong ? "border-pink bg-pink-soft [--edge:var(--pink-edge)]" : "border-line bg-card [--edge:var(--line)]";
          return (
            <li key={o}>
              <motion.button
                type="button" onClick={() => choose(o)} aria-disabled={answered}
                animate={wrong ? { x: [0, -9, 9, -6, 6, 0] } : right ? { scale: [1, 1.04, 1] } : {}}
                transition={{ duration: 0.35 }}
                className={`btn-3d flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-3 text-left text-lg font-bold ${tone} ${answered && !right && !wrong ? "opacity-60" : ""}`}
              >
                <span className={`grid size-9 shrink-0 place-items-center rounded-xl border-2 text-sm font-extrabold ${right ? "border-mint bg-mint text-night" : wrong ? "border-pink bg-pink text-night" : "border-line text-muted"}`}>
                  {LETTERS[i]}
                </span>
                {o}
              </motion.button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <FeedbackSheet
          tone={correct ? "correct" : "wrong"}
          title={correct ? cheers[step % cheers.length] : "Not quite"}
          detail={correct ? (streaks[who] > 1 ? `${streaks[who]} in a row!` : "+1 point") : `Answer: ${card.answer}`}
          actionLabel={last ? "See results" : `Pass to ${players[(step + 1) % players.length]}`}
          onAction={advance}
        />
      )}
    </Enter>
  );
}
