/** Pass the Bomb online: the holder types an answer to pass the bomb before the fuse runs out. */
import type { Ctx, OnlineGame } from "../../lib/online/types";
import { prompts } from "./prompts";

export const TURN_CHOICES = [10, 15, 20] as const;
export const BOOM_MS = 3_500;
const AWAY_MS = 4_000;

export interface BombState {
  lives: number[];
  startLives: number;
  holder: number;
  deck: number[];
  card: number;
  phase: "live" | "boom" | "over";
  /** When the fuse runs out (live) or the boom screen ends. Server time. */
  until: number;
  turnMs: number;
  /** Answers given so far (newest last), shown to everyone. */
  answers: { seat: number; prompt: string; text: string }[];
  key: number;
}
export interface BombView extends Omit<BombState, "deck" | "card"> { prompt: string }
export type BombMove = { t: "answer"; key: number; text: string };
export interface BombOpts { lives: number; seconds: number }

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function nextAlive(from: number, lives: number[]) {
  for (let step = 1; step <= lives.length; step++) {
    const i = (from + step) % lives.length;
    if (lives[i] > 0) return i;
  }
  return from;
}

const fuse = (s: BombState, holder: number, ctx: Ctx) => ctx.now + (ctx.away.has(holder) ? AWAY_MS : s.turnMs);

export const bombOnline: OnlineGame<BombState, BombMove, BombOpts, BombView> = {
  id: "pass-the-bomb",
  minSeats: 2,
  maxSeats: 12,
  maxBots: 0,
  defaults: { lives: 3, seconds: 15 },

  start(seats, opts, ctx) {
    const deck = prompts.map((_, i) => i);
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(ctx.rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const startLives = [1, 2, 3, 5].includes(opts.lives) ? opts.lives : 3;
    const turnMs = ((TURN_CHOICES as readonly number[]).includes(opts.seconds) ? opts.seconds : 15) * 1000;
    const holder = Math.floor(ctx.rng() * seats.length);
    const s: BombState = { lives: seats.map(() => startLives), startLives, holder, deck, card: 0, phase: "live", until: 0, turnMs, answers: [], key: 0 };
    return { ...s, until: fuse(s, holder, ctx) };
  },

  move(s, seat, m, ctx) {
    if (s.phase !== "live" || seat !== s.holder || m.key !== s.key) return null;
    const text = String(m.text ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
    // At least two letters, and no repeating an answer already given this game.
    if (norm(text).replace(/ /g, "").length < 2 || s.answers.some((a) => norm(a.text) === norm(text))) return null;
    const holder = nextAlive(seat, s.lives);
    const answers = [...s.answers, { seat, prompt: prompts[s.deck[s.card % s.deck.length]], text }].slice(-30);
    return { ...s, holder, card: s.card + 1, answers, until: fuse(s, holder, ctx), key: s.key + 1 };
  },

  view(s) {
    const { deck, card, ...rest } = s;
    return { ...rest, prompt: prompts[deck[card % deck.length]] };
  },

  timers(s) {
    if (s.phase === "live") {
      return [{ at: s.until, fire: (st, c) => ({ ...st, phase: "boom", lives: st.lives.map((v, i) => (i === st.holder ? v - 1 : v)), until: c.now + BOOM_MS, key: st.key + 1 }) }];
    }
    if (s.phase === "boom") {
      return [{
        at: s.until,
        fire: (st, c) => {
          if (st.lives.filter((v) => v > 0).length <= 1) return { ...st, phase: "over", key: st.key + 1 };
          const holder = st.lives[st.holder] > 0 ? st.holder : nextAlive(st.holder, st.lives);
          return { ...st, phase: "live", holder, card: st.card + 1, until: fuse(st, holder, c), key: st.key + 1 };
        },
      }];
    }
    return [];
  },

  over: (s) => s.phase === "over",
};
