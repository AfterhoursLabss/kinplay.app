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
  /**
   * The room survives its people: if the host drops off or leaves, the next player in joining order hosts;
   * someone who lost their seat gets it back with the same name and code; removed players can't return; and
   * moves wait in line, so none is lost when they are sent quickly. Needs `scribble`-style access in database.rules.json.
   */
  resilient?: boolean;
  /**
   * For games with a live drawing or similar stream that is too frequent for `move`: the one seat that may write
   * to the room's `live` channel now (or null). A new `key` empties the channel.
   */
  stage?(s: S): { key: string; seat: number | null };
}
