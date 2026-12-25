/**
 * Scribble rules (docs/games/scribble.md): one player draws a word, the others type guesses. It is only
 * played online, each on their own device. The host's phone runs this file; the word goes to the drawer
 * alone until someone guesses it. The drawing travels separately (`stage` below and raster.ts).
 */
import { hasBadWord } from "../../lib/badWords";
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";
import { ALL_WORDS, type Word } from "./words";

export const MIN_PLAYERS = 2, MAX_PLAYERS = 10;
export const MIN_ROUNDS = 2, MAX_ROUNDS = 8;
/** How long "Asha starts" shows. */
export const FIRST_MS = 3500;
export const CHOOSE_MS = 15_000;
export const DRAW_MS = 80_000;
export const RESULT_MS = 7000;
/** With only one player connected for this long, the game ends. */
export const ALONE_MS = 60_000;
/** Once two people want to play again, the others have this long to join in. */
export const AGAIN_MS = 10_000;
export const CHOICES = 5;
export const DRAWER_POINTS = 20;
export const MAX_GUESS = 40;
const CHAT_SIZE = 80;
/** Custom words offered in each choice of 5, while there are unused ones. */
const CUSTOM_CHOICES = 2;

/* ---------- Words and guesses ---------- */

/** Capitals and spaces don't matter: "Ice  Cream" and "icecream" are the same guess. */
export const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");
export const cleanGuess = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, MAX_GUESS);

/** One letter off: one letter changed, missing or extra. */
export function isClose(a: string, b: string): boolean {
  const [s, l] = [[...norm(a)], [...norm(b)]].sort((x, y) => x.length - y.length);
  if (l.length - s.length > 1) return false;
  let i = 0;
  while (i < s.length && s[i] === l[i]) i++;
  const rest = l.slice(i + 1).join("");
  return i < l.length && rest === s.slice(s.length === l.length ? i + 1 : i).join("");
}
export type Verdict = "correct" | "close" | "wrong";
export const judge = (guess: string, word: string): Verdict => (norm(guess) === norm(word) ? "correct" : isClose(guess, word) ? "close" : "wrong");

export const MAX_CUSTOM = 100;
/** Splits what the host typed (commas or new lines) into usable words, and says which were turned down. */
export function parseCustom(text: string): { words: string[]; rejected: string[] } {
  const words: string[] = [], rejected: string[] = [], seen = new Set<string>();
  for (const raw of text.split(/[,\n]/)) {
    const w = raw.replace(/\s+/g, " ").trim();
    if (!w || seen.has(norm(w))) continue;
    seen.add(norm(w));
    const ok = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} '-]*$/u.test(w) && w.length >= 2 && w.length <= 24 && !hasBadWord(w) && words.length < MAX_CUSTOM;
    (ok ? words : rejected).push(w);
  }
  return { words, rejected };
}

/* ---------- Scoring ---------- */

/** 100 for an instant guess, down to 50 as time runs out. */
export const guessPoints = (leftMs: number) => Math.round(50 + 50 * Math.max(0, Math.min(1, leftMs / DRAW_MS)));

/* ---------- State ---------- */

export interface ChatLine { id: number; seat: number; /** Null for a correct guess, which stays hidden. */ text: string | null }
export type EndReason = "guessed" | "time" | "left" | "stopped";

export interface ScribbleState {
  phase: "first" | "choose" | "draw" | "result" | "over";
  /** Goes up with each "Play again". */
  game: number;
  /** 1-based. */
  round: number;
  rounds: number;
  /** Seats in drawing order: the random first drawer, then joining order. */
  order: number[];
  pos: number;
  /** Goes up every turn and never restarts, so late taps can be told apart. */
  turn: number;
  deadline: number;
  /** Seats in this game (after "Play again", only those who chose it). */
  playing: boolean[];
  /** Seats the host removed. They never come back. */
  removed: boolean[];
  scores: number[];
  /** Points earned this turn. */
  gained: number[];
  guessed: boolean[];
  word: Word | null;
  choices: Word[];
  /** Words already drawn in this game. */
  used: string[];
  custom: string[];
  chat: ChatLine[];
  nextId: number;
  /** Ids of guesses that were one letter off. Only told to the player who made them. */
  close: number[];
  reported: boolean[];
  /** Reports the host hasn't answered yet. */
  openReport: boolean;
  reason: EndReason | null;
  aloneAt: number | null;
  again: boolean[];
  againAt: number | null;
}
export interface ScribbleView extends Pick<ScribbleState,
  "phase" | "game" | "round" | "rounds" | "turn" | "deadline" | "playing" | "removed" | "scores" | "gained" | "guessed" | "chat" | "reported" | "openReport" | "reason" | "aloneAt" | "again" | "againAt"> {
  drawer: number;
  /** Only once the turn is over. */
  word: string | null;
}
export interface ScribbleSecret { turn: number; choices: Word[]; /** The word, for the drawer and those who have guessed it. */ word: string | null; close: number[] }

export type ScribbleMove =
  | { t: "pick"; i: number; turn: number }
  | { t: "guess"; text: string; turn: number }
  | { t: "report"; turn: number }
  | { t: "again"; on: boolean };

export interface ScribbleOpts {
  players: number;
  rounds: number;
  /** How many custom words the host has added. The words themselves stay on the host's phone until the start. */
  customCount: number;
  customWords?: string[];
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const count = (a: readonly boolean[]) => a.filter(Boolean).length;
const set = <T,>(a: readonly T[], i: number, v: T) => a.map((x, k) => (k === i ? v : x));
export const drawerOf = (s: ScribbleState) => s.order[s.pos];

const inGame = (s: ScribbleState, seat: number) => s.playing[seat] && !s.removed[seat];
const here = (s: ScribbleState, seat: number, ctx: Ctx) => inGame(s, seat) && !ctx.away.has(seat);
const connected = (s: ScribbleState, ctx: Ctx) => s.playing.map((_, i) => i).filter((i) => here(s, i, ctx));

/** Five unused words: a couple of the host's own if there are any, the rest from different places in the built-in list. */
export function pickChoices(used: readonly string[], custom: readonly string[], rng: () => number): Word[] {
  const gone = new Set(used.map(norm));
  const own = shuffle(custom.filter((w) => !gone.has(norm(w))), rng).slice(0, CUSTOM_CHOICES).map((word) => ({ word, category: "Your words" }));
  own.forEach((w) => gone.add(norm(w.word)));
  const rest = shuffle(ALL_WORDS.filter((w) => !gone.has(norm(w.word))), rng).slice(0, CHOICES - own.length);
  return shuffle([...own, ...rest], rng);
}

function newGame(playing: boolean[], removed: boolean[], rounds: number, custom: string[], game: number, turn: number, ctx: Ctx): ScribbleState {
  const none = playing.map(() => false), zero = playing.map(() => 0);
  const seats = playing.flatMap((p, i) => (p && !removed[i] ? [i] : []));
  // Someone who is offline can't be shown as the first drawer.
  const able = seats.filter((i) => !ctx.away.has(i));
  const pool = able.length ? able : seats;
  const at = seats.indexOf(pool[Math.floor(ctx.rng() * pool.length)]);
  return {
    phase: "first", game, round: 1, rounds, order: [...seats.slice(at), ...seats.slice(0, at)], pos: 0, turn, deadline: ctx.now + FIRST_MS,
    playing, removed, scores: zero, gained: zero, guessed: none, word: null, choices: [], used: [], custom,
    chat: [], nextId: 1, close: [], reported: none, openReport: false, reason: null, aloneAt: null, again: none, againAt: null,
  };
}

const over = (s: ScribbleState): ScribbleState => ({ ...s, phase: "over", choices: [], openReport: false, aloneAt: null, again: s.playing.map(() => false), againAt: null });

/** Shows the drawer their words. */
const choose = (s: ScribbleState, ctx: Ctx): ScribbleState => ({
  ...s, phase: "choose", deadline: ctx.now + CHOOSE_MS, word: null, choices: pickChoices(s.used, s.custom, ctx.rng),
  gained: s.playing.map(() => 0), guessed: s.playing.map(() => false), chat: [], close: [], reported: s.playing.map(() => false), openReport: false, reason: null,
});

/** The next connected player's turn. People who are away lose theirs. */
function nextTurn(s: ScribbleState, ctx: Ctx): ScribbleState {
  let { pos, round } = s;
  for (let tries = 0; tries < s.order.length * 2; tries++) {
    if (++pos >= s.order.length) { pos = 0; round++; }
    if (round > s.rounds) return over(s);
    if (here(s, s.order[pos], ctx)) return choose({ ...s, pos, round, turn: s.turn + 1 }, ctx);
  }
  return over(s);
}

function startDrawing(s: ScribbleState, i: number, ctx: Ctx): ScribbleState {
  const word = s.choices[i];
  return { ...s, phase: "draw", word, choices: [], used: [...s.used, word.word], deadline: ctx.now + DRAW_MS };
}

const endTurn = (s: ScribbleState, reason: EndReason, ctx: Ctx): ScribbleState => ({ ...s, phase: "result", reason, openReport: false, deadline: ctx.now + RESULT_MS });

/* The host's own controls, called through `room.hostRun`. */
export const stopTurn = (s: ScribbleState, ctx: Ctx) => (s.phase === "draw" ? endTurn(s, "stopped", ctx) : null);
export const keepDrawing = (s: ScribbleState) => (s.openReport ? { ...s, openReport: false } : null);
export const removeSeat = (s: ScribbleState, seat: number) => (s.removed[seat] ? null : { ...s, removed: set(s.removed, seat, true), again: set(s.again, seat, false) });

const wantAgain = (s: ScribbleState, ctx: Ctx) => s.again.map((a, i) => a && !s.removed[i] && !ctx.away.has(i));
const again = (s: ScribbleState, ctx: Ctx) => {
  const want = wantAgain(s, ctx);
  return count(want) >= MIN_PLAYERS ? newGame(want, s.removed, s.rounds, s.custom, s.game + 1, s.turn + 1, ctx) : null;
};

export const scribbleOnline: OnlineGame<ScribbleState, ScribbleMove, ScribbleOpts, ScribbleView, ScribbleSecret> = {
  id: "scribble",
  minSeats: MIN_PLAYERS,
  maxSeats: MAX_PLAYERS,
  maxBots: 0,
  defaults: { players: MAX_PLAYERS, rounds: 3, customCount: 0 },
  shuffleSeats: false, // turns follow the joining order
  rematch: true,
  resilient: true,

  start(seats, opts, ctx) {
    const rounds = Math.max(MIN_ROUNDS, Math.min(MAX_ROUNDS, Math.round(Number(opts.rounds)) || 3));
    return newGame(seats.map(() => true), seats.map(() => false), rounds, parseCustom((opts.customWords ?? []).join("\n")).words, 1, 1, ctx);
  },

  move(s, seat, m, ctx) {
    if (s.removed[seat]) return null;
    if (m.t === "again") return s.phase === "over" ? { ...s, again: set(s.again, seat, !!m.on) } : null;
    if (m.turn !== s.turn || !inGame(s, seat)) return null;
    const drawer = drawerOf(s);
    if (m.t === "pick") return s.phase === "choose" && seat === drawer && s.choices[m.i] ? startDrawing(s, m.i, ctx) : null;
    if (s.phase !== "draw" || !s.word || seat === drawer) return null;
    if (m.t === "report") return s.reported[seat] ? null : { ...s, reported: set(s.reported, seat, true), openReport: true };
    if (m.t !== "guess" || s.guessed[seat] || ctx.now >= s.deadline) return null;

    const text = cleanGuess(String(m.text ?? ""));
    if (!text) return null;
    const verdict = judge(text, s.word.word);
    if (verdict !== "correct" && hasBadWord(text)) return null;
    const id = s.nextId;
    const next = { ...s, nextId: id + 1, chat: [...s.chat, { id, seat, text: verdict === "correct" ? null : text }].slice(-CHAT_SIZE) };
    if (verdict === "close") return { ...next, close: [...s.close, id] };
    if (verdict === "wrong") return next;
    const points = (x: number, i: number) => x + (i === seat ? guessPoints(s.deadline - ctx.now) : i === drawer ? DRAWER_POINTS : 0);
    return { ...next, guessed: set(s.guessed, seat, true), scores: s.scores.map(points), gained: s.gained.map(points) };
  },

  view: (s) => ({
    phase: s.phase, game: s.game, round: s.round, rounds: s.rounds, turn: s.turn, deadline: s.deadline, playing: s.playing, removed: s.removed,
    scores: s.scores, gained: s.gained, guessed: s.guessed, chat: s.chat, reported: s.reported, openReport: s.openReport, reason: s.reason,
    aloneAt: s.aloneAt, again: s.again, againAt: s.againAt, drawer: drawerOf(s),
    word: s.phase === "result" || s.phase === "over" ? s.word?.word ?? null : null,
  }),

  secret(s, seat) {
    const drawing = seat === drawerOf(s);
    const mine = new Set(s.chat.filter((c) => c.seat === seat).map((c) => c.id));
    return {
      turn: s.turn,
      choices: drawing && s.phase === "choose" ? s.choices : [],
      word: s.phase === "draw" && (drawing || s.guessed[seat]) ? s.word!.word : null,
      close: s.close.filter((id) => mine.has(id)),
    };
  },

  /** The drawer may write to the shared canvas, and only while drawing. A new turn starts a clean one. */
  stage: (s) => ({ key: String(s.turn), seat: s.phase === "draw" ? drawerOf(s) : null }),

  timers(s, ctx) {
    const t: Timer<ScribbleState>[] = [];
    if (s.phase === "over") {
      const want = wantAgain(s, ctx);
      if (count(want) >= MIN_PLAYERS) {
        if (want.every((w, i) => w || s.removed[i] || ctx.away.has(i))) t.push({ at: ctx.now, fire: again });
        else if (s.againAt === null) t.push({ at: ctx.now, fire: (x, c) => ({ ...x, againAt: c.now + AGAIN_MS }) });
        else t.push({ at: s.againAt, fire: again });
      } else if (s.againAt !== null) t.push({ at: ctx.now, fire: (x) => ({ ...x, againAt: null }) });
      return t;
    }

    const on = connected(s, ctx), drawer = drawerOf(s), drawerHere = here(s, drawer, ctx);
    if (on.length < MIN_PLAYERS) {
      t.push(s.aloneAt === null ? { at: ctx.now, fire: (x, c) => ({ ...x, aloneAt: c.now + ALONE_MS }) } : { at: s.aloneAt, fire: over });
    } else if (s.aloneAt !== null) t.push({ at: ctx.now, fire: (x) => ({ ...x, aloneAt: null }) });

    if (s.phase === "draw") {
      const waiting = on.filter((i) => i !== drawer);
      if (!drawerHere) t.push({ at: ctx.now, fire: (x, c) => endTurn(x, "left", c) });
      else if (waiting.length && waiting.every((i) => s.guessed[i])) t.push({ at: ctx.now, fire: (x, c) => endTurn(x, "guessed", c) });
      else t.push({ at: s.deadline, fire: (x, c) => endTurn(x, "time", c) });
      return t;
    }
    // Between turns, wait for a second player instead of using up the rounds.
    if (on.length < MIN_PLAYERS) return t;
    if (s.phase === "result") t.push({ at: s.deadline, fire: nextTurn });
    else if (!drawerHere) t.push({ at: ctx.now, fire: nextTurn });
    else if (s.phase === "first") t.push({ at: s.deadline, fire: choose });
    else t.push({ at: s.deadline, fire: (x, c) => startDrawing(x, Math.floor(c.rng() * x.choices.length), c) });
    return t;
  },

  over: (s) => s.phase === "over",
};

/** Seats of this game from first to last, with places (ties share one). Removed players are left out. */
export function standings(v: Pick<ScribbleView, "scores" | "playing" | "removed">): { seat: number; score: number; place: number }[] {
  const rows = v.scores.map((score, seat) => ({ seat, score })).filter((r) => v.playing[r.seat] && !v.removed[r.seat]).sort((a, b) => b.score - a.score || a.seat - b.seat);
  return rows.map((r) => ({ ...r, place: rows.findIndex((x) => x.score === r.score) + 1 }));
}
