/** Page Wars online: two people on their own phones. The host flips; the shuffle seed stays on the host. */
import type { Ctx, OnlineGame } from "../../lib/online/types";
import { chooseTarget, flip, livingEnemies, newGame, type GameState, type HouseRules, type Side } from "./engine";

/** Time for a turn, plus a moment for every phone to finish the page riffle. */
export const TURN_MS = 30_000;
const AWAY_MS = 6_000;
const ANIMATION_MS = 2_500;

export interface PwState { game: GameState; deadline: number | null }
export interface PwView { game: GameState; deadline: number | null }
export type PwMove = { t: "flip"; flips: number } | { t: "target"; flips: number; digit: number };
export interface PwOpts { quick: boolean; bonusTurn: boolean }

/** Seat 0 plays Odd, seat 1 Even (seats are shuffled, so that's the coin toss). */
export const sideOfSeat = (seat: number): Side => (seat === 0 ? "odd" : "even");
const seatOfSide = (side: Side) => (side === "odd" ? 0 : 1);

const withDeadline = (game: GameState, ctx: Ctx): PwState => ({
  game, deadline: game.phase === "game-over" ? null : ctx.now + ANIMATION_MS + (ctx.away.has(seatOfSide(game.turn)) ? AWAY_MS : TURN_MS),
});

export const pageWarsOnline: OnlineGame<PwState, PwMove, PwOpts, PwView> = {
  id: "page-wars",
  minSeats: 2,
  maxSeats: 2,
  maxBots: 0,
  defaults: { quick: false, bonusTurn: false },

  start: (_seats, opts, ctx) => withDeadline(newGame(Math.floor(ctx.rng() * 2 ** 31), { quick: !!opts.quick, bonusTurn: !!opts.bonusTurn } as HouseRules, "odd"), ctx),

  move(s, seat, m, ctx) {
    const g = s.game;
    if (sideOfSeat(seat) !== g.turn || m.flips !== g.flips) return null;
    if (m.t === "flip" && g.phase === "idle") return withDeadline(flip(g), ctx);
    if (m.t === "target" && g.phase === "choosing-target") {
      try { return withDeadline(chooseTarget(g, m.digit), ctx); } catch { return null; }
    }
    return null;
  },

  // The seed would let a phone work out the next page, so it never leaves the host.
  view: (s) => ({ game: { ...s.game, seed: 0 }, deadline: s.deadline }),

  timers(s) {
    if (!s.deadline || s.game.phase === "game-over") return [];
    return [{
      at: s.deadline,
      fire: (st, c) => {
        const g = st.game;
        if (g.phase === "idle") return withDeadline(flip(g), c);
        if (g.phase === "choosing-target") {
          const enemies = livingEnemies(g, g.turn);
          return withDeadline(chooseTarget(g, enemies[Math.floor(c.rng() * enemies.length)].digit), c);
        }
        return null;
      },
    }];
  },

  over: (s) => s.game.phase === "game-over",
};
