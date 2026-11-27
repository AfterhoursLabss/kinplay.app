/**
 * Fast Fingers online: a reflex race for 2-8 players. The host decides when "TAP!" appears and
 * keeps it secret until then; each phone times its own reaction from when it showed "TAP!", so
 * network lag never decides who wins.
 */
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";

export const TARGET = 3;
const GO_WINDOW_MS = 3_500;
const RESULT_MS = 3_200;
const MIN_MS = 80; // faster than a person can react: treated as a jump
export const BOT_NAMES = ["Flash", "Zippy", "Blitz", "Swift", "Dash"];

export type Tap = { ms: number } | { early: true } | null;
export interface FastState {
  round: number;
  phase: "wait" | "go" | "result" | "over";
  /** Server time "TAP!" appears. Host only until it happens. */
  goAt: number;
  until: number;
  taps: Tap[];
  wins: number[];
  /** Winner of the last round, or null if nobody tapped in time. */
  winner: number | null;
  bots: (number | null)[];
}
export interface FastView extends Omit<FastState, "goAt" | "bots"> { bots: boolean[] }
export type FastMove = { t: "tap"; round: number; ms: number } | { t: "early"; round: number };

function newRound(s: FastState, ctx: Ctx, round: number): FastState {
  const goAt = ctx.now + 1800 + ctx.rng() * 3500;
  return { ...s, round, phase: "wait", goAt, until: goAt, taps: s.taps.map(() => null), winner: null };
}

function settle(s: FastState, ctx: Ctx): FastState {
  const times = s.taps.map((t) => (t && "ms" in t ? t.ms : Infinity));
  const best = Math.min(...times);
  const winner = best === Infinity ? null : times.indexOf(best);
  const wins = s.wins.map((w, i) => (i === winner ? w + 1 : w));
  const over = winner !== null && wins[winner] >= TARGET;
  return { ...s, phase: over ? "over" : "result", until: ctx.now + RESULT_MS, winner, wins };
}

/** Everyone still here has tapped (or jumped): no need to wait out the window. */
const allIn = (s: FastState, ctx: Ctx) => s.taps.every((t, i) => t !== null || ctx.away.has(i));

export const fastOnline: OnlineGame<FastState, FastMove, Record<string, never>, FastView> = {
  id: "fast-fingers",
  minSeats: 2,
  maxSeats: 8,
  maxBots: 3,
  defaults: {},

  start(seats, _opts, ctx) {
    const s: FastState = {
      round: 0, phase: "wait", goAt: 0, until: 0, taps: seats.map(() => null), wins: seats.map(() => 0), winner: null,
      bots: seats.map((x) => (x.uid ? null : 230 + ctx.rng() * 120)),
    };
    return newRound(s, ctx, 1);
  },

  move(s, seat, m, ctx) {
    if (m.round !== s.round || s.taps[seat]) return null;
    let tap: Tap = null;
    if (m.t === "early" && s.phase === "wait") tap = { early: true };
    else if (m.t === "tap" && s.phase === "go") tap = Number.isFinite(m.ms) && m.ms >= MIN_MS ? { ms: Math.round(Math.min(m.ms, 9999)) } : { early: true };
    if (!tap) return null;
    const st = { ...s, taps: s.taps.map((t, i) => (i === seat ? tap : t)) };
    return st.phase === "go" && allIn(st, ctx) ? settle(st, ctx) : st;
  },

  view(s) {
    const { goAt, bots, ...rest } = s;
    void goAt;
    return { ...rest, bots: bots.map((b) => b !== null) };
  },

  timers(s, ctx) {
    const t: Timer<FastState>[] = [];
    if (s.phase === "wait") {
      t.push({ at: s.goAt, fire: (st, c) => {
        const go: FastState = { ...st, phase: "go", until: c.now + GO_WINDOW_MS };
        return allIn(go, c) ? settle(go, c) : go;
      } });
    } else if (s.phase === "go") {
      t.push({ at: s.until, fire: settle });
      // Computer players react in their own time, now and then a bit slower.
      s.bots.forEach((base, i) => {
        if (base === null || s.taps[i]) return;
        const ms = Math.round(base + ctx.rng() * 140 + (ctx.rng() < 0.15 ? 200 : 0));
        t.push({ at: Math.max(ctx.now + 50, s.until - GO_WINDOW_MS + ms), fire: (st, c) => fastOnline.move(st, i, { t: "tap", round: st.round, ms }, c) });
      });
    } else if (s.phase === "result") {
      t.push({ at: s.until, fire: (st, c) => newRound(st, c, st.round + 1) });
    }
    // A rare jumpy computer player taps before "TAP!".
    if (s.phase === "wait") s.bots.forEach((base, i) => {
      if (base !== null && !s.taps[i] && ctx.rng() < 0.03) t.push({ at: s.goAt - 300, fire: (st, c) => fastOnline.move(st, i, { t: "early", round: st.round }, c) });
    });
    return t;
  },

  over: (s) => s.phase === "over",
};
