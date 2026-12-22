/** Animation timing for Ludo, shared by the one-device game and online play (the host waits for it). */
import type { GameState, MoveEvent } from "./engine";

/** The token that is mid-walk, and which step it is on (each step replays its hop). */
export interface Hop { player: number; token: number; step: number }

export const ROLL_MS = 700;
/** Extra pause after a roll that moves nothing, so people can read it. */
export const NO_MOVE_MS = 700;
export const STEP_MS = 190;
export const CAPTURE_MS = 420;
const SETTLE_MS = 180;

export const walkMs = (ev: MoveEvent) => ev.path.length * STEP_MS;
export const moveMs = (ev: MoveEvent) => walkMs(ev) + (ev.captured.length ? CAPTURE_MS : 0) + SETTLE_MS;

/** What the screen is showing: a die tumbling or a token walking. Times are this phone's clock. */
export type Anim =
  | { kind: "roll"; key: number; face: number; at: number; until: number }
  | { kind: "move"; key: number; ev: MoveEvent; at: number; until: number };

/**
 * Where each token is drawn `t` ms into a move. `state` is the position after the move: the
 * moving token walks its path, and anything it captured stays put until it lands, then slides home.
 */
export function displayAt(state: GameState, ev: MoveEvent | null, t: number): { display: number[][]; hop: Hop | null; stepMs: number } {
  const display = state.players.map((p) => [...p.tokens]);
  if (!ev || t >= moveMs(ev)) return { display, hop: null, stepMs: STEP_MS };
  const tt = Math.max(0, t);
  const step = Math.min(ev.path.length - 1, Math.floor(tt / STEP_MS));
  display[ev.player][ev.token] = ev.path[step];
  const walked = tt >= walkMs(ev);
  if (!walked) for (const c of ev.captured) display[c.player][c.token] = c.from;
  return { display, hop: walked ? null : { player: ev.player, token: ev.token, step }, stepMs: walked && ev.captured.length ? CAPTURE_MS : STEP_MS };
}
