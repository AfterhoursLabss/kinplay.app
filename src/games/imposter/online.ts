/** Imposter online: secret words on each phone, typed clues in turn, a secret vote, then the reveal. */
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";
import { ALL_CATEGORIES, builtInPool, type Level, type WordEntry } from "./words";

export const WORD_MS = 60_000;
export const CLUE_MS = 40_000;
export const VOTE_MS = 60_000;
const AWAY_MS = 5_000;
export const CLUE_MAX = 40;
export const maxImposters = (n: number) => Math.max(1, Math.floor((n - 1) / 2));

export type Phase = "words" | "clues" | "vote" | "reveal";
export interface ImpState {
  round: number;
  entry: WordEntry;
  category: string;
  level: Level;
  imposters: number[];
  tell: boolean;
  phase: Phase;
  until: number;
  ready: boolean[];
  /** Clue order for this round (starts from a random player). */
  order: number[];
  clueTurn: number;
  clues: { seat: number; text: string }[];
  votes: (number | null)[];
  /** Points: crew members score when an imposter is caught, imposters score when they get away. */
  scores: number[];
  /** Result of the last reveal. */
  caught: boolean | null;
  used: string[];
  opts: ImpOpts;
}
export interface ImpView extends Omit<ImpState, "entry" | "imposters" | "votes" | "used" | "opts"> {
  voted: boolean[];
  /** Only at the reveal. */
  votes: (number | null)[] | null;
  imposters: number[] | null;
  words: { crew: string; crewHint?: string; imposter: string; imposterHint?: string } | null;
}
export interface ImpSecret { round: number; word: string; hint?: string; imposter: boolean | null; category: string; level: Level }
export type ImpMove =
  | { t: "ready"; round: number }
  | { t: "clue"; round: number; turn: number; text: string }
  | { t: "vote"; round: number; target: number };
export interface ImpOpts { category: string; level: Level; imposters: number; tell: boolean }

function deal(seats: number, opts: ImpOpts, used: string[], scores: number[], round: number, ctx: Ctx): ImpState {
  let pool = builtInPool(opts.category || ALL_CATEGORIES, opts.level);
  if (!pool.length) pool = builtInPool(ALL_CATEGORIES, "Easy");
  let fresh = pool.filter((p) => !used.includes(p.key));
  if (!fresh.length) { used = []; fresh = pool; }
  const entry = fresh[Math.floor(ctx.rng() * fresh.length)];
  const all = Array.from({ length: seats }, (_, i) => i);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(ctx.rng() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const count = Math.min(Math.max(1, opts.imposters || 1), maxImposters(seats));
  const start = Math.floor(ctx.rng() * seats);
  return {
    round, entry, category: entry.key.split("|")[0], level: opts.level, imposters: all.slice(0, count), tell: opts.tell !== false,
    phase: "words", until: ctx.now + WORD_MS, ready: Array(seats).fill(false),
    order: Array.from({ length: seats }, (_, k) => (start + k) % seats), clueTurn: 0, clues: [],
    votes: Array(seats).fill(null), scores, caught: null, used: [...used, entry.key], opts,
  };
}

const toClues = (s: ImpState, ctx: Ctx): ImpState => ({ ...s, phase: "clues", clueTurn: 0, until: ctx.now + clueTime(s, 0, ctx) });
const clueTime = (s: ImpState, turn: number, ctx: Ctx) => (ctx.away.has(s.order[turn]) ? AWAY_MS : CLUE_MS);

function nextClue(s: ImpState, text: string, ctx: Ctx): ImpState {
  const clues = [...s.clues, { seat: s.order[s.clueTurn], text }];
  const turn = s.clueTurn + 1;
  if (turn >= s.order.length) return { ...s, clues, phase: "vote", until: ctx.now + VOTE_MS };
  return { ...s, clues, clueTurn: turn, until: ctx.now + clueTime(s, turn, ctx) };
}

function reveal(s: ImpState): ImpState {
  const counts = s.votes.reduce<number[]>((acc, v) => { if (v !== null) acc[v] = (acc[v] ?? 0) + 1; return acc; }, Array(s.votes.length).fill(0));
  const top = Math.max(...counts);
  const leaders = counts.map((c, i) => (c === top && top > 0 ? i : -1)).filter((i) => i >= 0);
  // The crew catches someone only with a clear top vote on an imposter.
  const caught = leaders.length === 1 && s.imposters.includes(leaders[0]);
  const scores = s.scores.map((v, i) => v + ((s.imposters.includes(i) ? !caught : caught) ? 1 : 0));
  return { ...s, phase: "reveal", caught, scores, until: 0 };
}

export const imposterOnline: OnlineGame<ImpState, ImpMove, ImpOpts, ImpView, ImpSecret> = {
  id: "imposter",
  minSeats: 3,
  maxSeats: 12,
  maxBots: 0,
  defaults: { category: ALL_CATEGORIES, level: "Easy", imposters: 1, tell: true },

  start: (seats, opts, ctx) => deal(seats.length, opts, [], seats.map(() => 0), 1, ctx),

  move(s, seat, m, ctx) {
    if (m.round !== s.round) return null;
    if (m.t === "ready" && s.phase === "words" && !s.ready[seat]) {
      const ready = s.ready.map((r, i) => r || i === seat);
      const st = { ...s, ready };
      return ready.every((r, i) => r || ctx.away.has(i)) ? toClues(st, ctx) : st;
    }
    if (m.t === "clue" && s.phase === "clues" && s.order[s.clueTurn] === seat && m.turn === s.clueTurn) {
      const text = String(m.text ?? "").replace(/\s+/g, " ").trim().slice(0, CLUE_MAX);
      return text ? nextClue(s, text, ctx) : null;
    }
    if (m.t === "vote" && s.phase === "vote" && s.votes[seat] === null && m.target !== seat && m.target >= 0 && m.target < s.votes.length) {
      const votes = s.votes.map((v, i) => (i === seat ? m.target : v));
      const st = { ...s, votes };
      return votes.every((v, i) => v !== null || ctx.away.has(i)) ? reveal(st) : st;
    }
    return null;
  },

  view(s) {
    const rev = s.phase === "reveal";
    const { entry, imposters, votes, used, opts, ...rest } = s;
    void used; void opts;
    return {
      ...rest, voted: votes.map((v) => v !== null), votes: rev ? votes : null, imposters: rev ? imposters : null,
      words: rev ? { crew: entry.word, crewHint: entry.hint, imposter: entry.related, imposterHint: entry.relatedHint } : null,
    };
  },

  secret(s, seat) {
    const imp = s.imposters.includes(seat);
    return {
      round: s.round, word: imp ? s.entry.related : s.entry.word, hint: imp ? s.entry.relatedHint : s.entry.hint,
      imposter: s.tell ? imp : null, category: s.category, level: s.level,
    };
  },

  timers(s) {
    const t: Timer<ImpState>[] = [];
    if (s.phase === "words") t.push({ at: s.until, fire: (st, c) => toClues(st, c) });
    if (s.phase === "clues") t.push({ at: s.until, fire: (st, c) => nextClue(st, "(no clue)", c) });
    if (s.phase === "vote") t.push({ at: s.until, fire: (st) => reveal(st) });
    return t;
  },

  over: () => false,
};

/** The host's "Next round" button. */
export const nextRound = (s: ImpState, ctx: Ctx) => (s.phase === "reveal" ? deal(s.ready.length, s.opts, s.used, s.scores, s.round + 1, ctx) : null);
