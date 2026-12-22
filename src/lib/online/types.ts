/**
 * The contract every online game implements. The host's phone runs it (see host.ts); everyone
 * else only sees what `view` and `secret` return. All functions are pure: they get the time and
 * a random source as arguments and return new state.
 */

/** A seat at the table: a person (`uid`) or a computer player (`uid: null`). */
export interface Seat { uid: string | null; name: string }

export interface Ctx {
  /** Server time in ms. */
  now: number;
  rng: () => number;
  /** Seats whose person is offline or has left; give them less time. */
  away: ReadonlySet<number>;
}

/** Something the host does by itself at time `at`: a computer move, a timeout or a countdown. */
export interface Timer<S> { at: number; fire: (s: S, ctx: Ctx) => S | null }

export interface OnlineGame<S, M, O extends object = Record<string, never>, V = unknown, P = unknown> {
  /** Same as the game id in src/data/games.ts. */
  id: string;
  /** Seats allowed, counting computer players. */
  minSeats: number;
  maxSeats: number;
  /** Most computer players the host may add (0 = none). */
  maxBots: number;
  /** Lobby settings and their defaults. Stored in the room's meta. */
  defaults: O;
  /** Deals or sets up a new game. Seats are already in play order. */
  start(seats: Seat[], opts: O, ctx: Ctx): S;
  /** A person's move. Return null to ignore it (not their turn, stale, illegal). */
  move(s: S, seat: number, m: M, ctx: Ctx): S | null;
  /** What everyone may see. Must not include anyone's secrets. */
  view(s: S): V;
  /** What only this seat may see (their cards, their word), or null. */
  secret?(s: S, seat: number): P;
  /** What the host should do next by itself. Recomputed after every change. */
  timers(s: S, ctx: Ctx): Timer<S>[];
  /** True once the game has a final result. */
  over(s: S): boolean;
  /** Whether to shuffle seats at the start (default true). */
  shuffleSeats?: boolean;
  /** Keep taking moves and running timers after the game is over, for a "Play again" inside the room (Bingo). */
  rematch?: boolean;
}
