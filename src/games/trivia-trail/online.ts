/** Trivia Trail online: everyone answers the same question at once on their own phone. */
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";
import type { Level } from "../../lib/levels";
import { questionsFor } from "./questions";

export const ANSWER_MS = 20_000;
export const REVEAL_MS = 5_000;
export const COUNTS = [5, 10, 15] as const;
export const BOT_NAMES = ["Quizzy", "Brainy", "Sage", "Owl", "Atlas", "Nerd"];
/** How often a computer player gets a question right, by difficulty. */
const BOT_ACCURACY: Record<Level, [number, number]> = { Easy: [0.7, 0.92], Medium: [0.5, 0.75], Hard: [0.3, 0.55] };

interface Q { topic: string; q: string; options: string[]; answer: string }
interface Answer { choice: string; at: number }

export interface TriviaState {
  questions: Q[];
  index: number;
  phase: "ask" | "reveal";
  /** When answering closes, or when the reveal ends. Server time. */
  until: number;
  startedAt: number;
  answers: (Answer | null)[];
  scores: number[];
  streaks: number[];
  /** Points each seat got on the last revealed question. */
  gained: number[];
  bots: (number | null)[];
  level: Level;
  done: boolean;
}
export interface TriviaView {
  index: number;
  total: number;
  phase: "ask" | "reveal";
  until: number;
  topic: string;
  q: string;
  options: string[];
  /** Only during the reveal. */
  answer: string | null;
  /** During the question: who has answered. During the reveal: what everyone picked. */
  answered: boolean[];
  picks: (string | null)[] | null;
  scores: number[];
  streaks: number[];
  gained: number[];
  bots: boolean[];
  done: boolean;
}
export type TriviaMove = { t: "answer"; index: number; choice: string };
export interface TriviaOpts { level: Level; count: number }

function shuffled<T>(arr: readonly T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function reveal(s: TriviaState, ctx: Ctx): TriviaState | null {
  if (s.phase !== "ask") return null;
  const q = s.questions[s.index];
  const right = s.answers.map((a) => a?.choice === q.answer);
  const times = s.answers.map((a, i) => (right[i] ? a!.at : Infinity));
  const fastest = Math.min(...times);
  const gained = right.map((ok, i) => (ok ? 1 + (times[i] === fastest ? 1 : 0) : 0));
  return {
    ...s, phase: "reveal", until: ctx.now + REVEAL_MS, gained,
    scores: s.scores.map((v, i) => v + gained[i]),
    streaks: s.streaks.map((v, i) => (right[i] ? v + 1 : 0)),
  };
}

function next(s: TriviaState, ctx: Ctx): TriviaState | null {
  if (s.phase !== "reveal") return null;
  if (s.index + 1 >= s.questions.length) return { ...s, done: true };
  return { ...s, index: s.index + 1, phase: "ask", until: ctx.now + ANSWER_MS, startedAt: ctx.now, answers: s.answers.map(() => null) };
}

export const triviaOnline: OnlineGame<TriviaState, TriviaMove, TriviaOpts, TriviaView> = {
  id: "trivia-trail",
  minSeats: 2,
  maxSeats: 8,
  maxBots: 4,
  defaults: { level: "Easy", count: 10 },
  shuffleSeats: false,

  start(seats, opts, ctx) {
    const level: Level = (["Easy", "Medium", "Hard"] as const).includes(opts.level) ? opts.level : "Easy";
    const count = (COUNTS as readonly number[]).includes(opts.count) ? opts.count : 10;
    const pool = shuffled(questionsFor(level), ctx.rng).slice(0, count);
    const questions = pool.map((x) => ({ topic: x.topic, q: x.q, options: shuffled(x.a, ctx.rng), answer: x.a[0] }));
    const [lo, hi] = BOT_ACCURACY[level];
    return {
      questions, index: 0, phase: "ask", until: ctx.now + ANSWER_MS, startedAt: ctx.now,
      answers: seats.map(() => null), scores: seats.map(() => 0), streaks: seats.map(() => 0), gained: seats.map(() => 0),
      bots: seats.map((x) => (x.uid ? null : lo + ctx.rng() * (hi - lo))), level, done: false,
    };
  },

  move(s, seat, m, ctx) {
    if (s.done || s.phase !== "ask" || m.index !== s.index || s.answers[seat] || !s.questions[s.index].options.includes(m.choice)) return null;
    const answers = s.answers.map((a, i) => (i === seat ? { choice: m.choice, at: ctx.now } : a));
    const st = { ...s, answers };
    // Everyone still here has answered: reveal straight away.
    const waiting = answers.some((a, i) => !a && !ctx.away.has(i));
    return waiting ? st : reveal(st, ctx);
  },

  view(s) {
    const q = s.questions[s.index];
    const rev = s.phase === "reveal";
    return {
      index: s.index, total: s.questions.length, phase: s.phase, until: s.until, topic: q.topic, q: q.q, options: q.options,
      answer: rev ? q.answer : null, answered: s.answers.map((a) => !!a), picks: rev ? s.answers.map((a) => a?.choice ?? null) : null,
      scores: s.scores, streaks: s.streaks, gained: s.gained, bots: s.bots.map((b) => b !== null), done: s.done,
    };
  },

  timers(s, ctx) {
    if (s.done) return [];
    if (s.phase === "reveal") return [{ at: s.until, fire: next }];
    const t: Timer<TriviaState>[] = [{ at: s.until, fire: reveal }];
    // Computer players read the question, think, then answer: usually right, sometimes not.
    s.bots.forEach((acc, i) => {
      if (acc === null || s.answers[i]) return;
      const q = s.questions[s.index];
      const right = ctx.rng() < acc;
      const wrong = q.options.filter((o) => o !== q.answer);
      const choice = right ? q.answer : wrong[Math.floor(ctx.rng() * wrong.length)];
      const at = s.startedAt + 3000 + ctx.rng() * 9000;
      t.push({ at: Math.max(at, ctx.now + 300), fire: (st, c) => triviaOnline.move(st, i, { t: "answer", index: s.index, choice }, c) });
    });
    return t;
  },

  over: (s) => s.done,
};
