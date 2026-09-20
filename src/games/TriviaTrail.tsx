"use client";
import { useState } from "react";
import PlayerSetup, { cleanNames } from "@/components/PlayerSetup";
import { btnGhost, btnPrimary, panel } from "@/components/ui";
import { questions } from "./triviaQuestions";

interface Card { topic: string; q: string; options: string[]; answer: string }

const pts = (n: number) => `${n} ${n === 1 ? "pt" : "pts"}`;
const randInt = (n: number) => Math.floor(Math.random() * n);
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function TriviaTrail() {
  const [names, setNames] = useState(["Player 1", "Player 2"]);
  const [perPlayer, setPerPlayer] = useState(3);
  const [deck, setDeck] = useState<Card[] | null>(null);
  const [players, setPlayers] = useState<string[]>([]);
  const [scores, setScores] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const maxPerPlayer = Math.floor(questions.length / Math.max(names.length, 1));

  function start() {
    const list = cleanNames(names);
    const rounds = Math.min(perPlayer, Math.floor(questions.length / list.length));
    const cards = shuffle(questions).slice(0, rounds * list.length).map((x) => ({
      topic: x.topic, q: x.q, options: shuffle([...x.a]), answer: x.a[0],
    }));
    setPlayers(list); setScores(list.map(() => 0)); setDeck(cards); setStep(0); setPicked(null);
  }

  if (!deck) {
    return (
      <div className={`${panel} grid gap-7`}>
        <PlayerSetup names={names} onChange={setNames} min={1} max={8} />
        <label className="grid gap-2 font-display text-lg font-bold">
          Questions each
          <select
            value={Math.min(perPlayer, maxPerPlayer)} onChange={(e) => setPerPlayer(+e.target.value)}
            className="min-h-11 rounded-2xl border-2 border-line bg-cream px-3 font-sans text-base font-normal"
          >
            {[3, 5, 8].filter((n) => n <= maxPerPlayer).map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <button type="button" className={btnPrimary} onClick={start}>Start the trail</button>
        <p className="text-muted">Pass the phone around. Each player answers their own question, then hands it on.</p>
      </div>
    );
  }

  if (step >= deck.length) {
    const ranked = players.map((name, i) => ({ name, score: scores[i] })).sort((a, b) => b.score - a.score);
    const top = ranked[0].score;
    const winners = ranked.filter((r) => r.score === top).map((r) => r.name);
    return (
      <div className={`${panel} text-center`}>
        <p className="text-muted">{players.length === 1 ? "You scored" : winners.length > 1 ? "It’s a tie between" : "Winner"}</p>
        <p className="mt-2 font-display text-4xl font-extrabold sm:text-5xl">
          {players.length === 1 ? `${top} / ${deck.length}` : winners.join(" & ")}
        </p>
        {players.length > 1 && (
          <ol className="mx-auto mt-6 grid max-w-sm gap-2 text-left">
            {ranked.map((r, i) => (
              <li key={r.name + i} className={`flex justify-between rounded-2xl px-4 py-3 ${r.score === top ? "bg-sun-soft font-bold" : "bg-lav-soft"}`}>
                <span>{r.name}</span><span>{pts(r.score)}</span>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" className={btnPrimary} onClick={start}>Play again</button>
          <button type="button" className={btnGhost} onClick={() => setDeck(null)}>Change setup</button>
        </div>
      </div>
    );
  }

  const card = deck[step];
  const who = step % players.length;
  const answered = picked !== null;

  function choose(option: string) {
    if (answered) return;
    setPicked(option);
    if (option === card.answer) setScores((s) => s.map((v, i) => (i === who ? v + 1 : v)));
  }

  return (
    <div className={panel}>
      <div className="flex items-center justify-between text-sm font-semibold text-muted">
        <span>Question {step + 1} of {deck.length}</span>
        <span className="rounded-full bg-lav-soft px-3 py-1 text-ink">{card.topic}</span>
      </div>
      <p className="mt-5 text-muted">{players[who]}’s turn · {pts(scores[who])}</p>
      <h2 className="mt-1 font-display text-2xl font-bold leading-snug sm:text-3xl">{card.q}</h2>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {card.options.map((o) => {
          const right = answered && o === card.answer;
          const wrong = answered && o === picked && o !== card.answer;
          return (
            <li key={o}>
              <button
                type="button" onClick={() => choose(o)} aria-disabled={answered}
                className={`flex min-h-14 w-full items-center justify-between gap-2 rounded-2xl border-2 px-4 text-left text-base font-semibold transition ${
                  right ? "border-mint bg-mint-soft" : wrong ? "border-pink bg-pink-soft" : "border-line bg-cream hover:border-lav"
                }`}
              >
                {o}
                {right && <span aria-label="Correct">✓</span>}
                {wrong && <span aria-label="Wrong">✗</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 min-h-6 font-semibold" aria-live="polite">
        {answered && (picked === card.answer ? "Correct! +1 point" : `Not quite. It’s ${card.answer}.`)}
      </p>
      {answered && (
        <button type="button" className={`${btnPrimary} mt-4`} onClick={() => { setStep(step + 1); setPicked(null); }}>
          {step + 1 === deck.length ? "See results" : `Pass to ${players[(step + 1) % players.length]}`}
        </button>
      )}
    </div>
  );
}
