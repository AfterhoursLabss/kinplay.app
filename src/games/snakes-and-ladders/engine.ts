/** Snakes & Ladders rules, kept free of UI so they can be tested on their own. */

export const SIZE = 10;
export const LAST = SIZE * SIZE;

/** Climb: bottom square -> top square. No ladder reaches 100: the last square must be earned by walking onto it. */
export const LADDERS: Readonly<Record<number, number>> = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 92 };
/** Slide: head square -> tail square. */
export const SNAKES: Readonly<Record<number, number>> = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };

export interface Rules {
  /** Must roll exactly what is needed to land on 100; a bigger roll is wasted. */
  exactFinish: boolean;
  /** Rolling a 6 gives another roll (three 6s in a row lose the turn). */
  sixAgain: boolean;
}

/**
 * Where a numbered square sits on the board. Row 0 is the bottom. The board zig-zags:
 * row 0 runs left to right (1-10), row 1 right to left (11-20), and so on up to 100 at the top left.
 */
export function squareToCell(n: number): { row: number; col: number } {
  const row = Math.floor((n - 1) / SIZE);
  const i = (n - 1) % SIZE;
  return { row, col: row % 2 === 0 ? i : SIZE - 1 - i };
}

export type MoveKind = "plain" | "ladder" | "snake" | "blocked" | "win" | "lost-turn";

export interface Move {
  /** Squares the token steps through, one per pip (empty when it cannot move). */
  path: number[];
  /** Where the token stops after walking, before any snake or ladder. */
  landed: number;
  /** Where it ends up after a snake or ladder. */
  final: number;
  kind: MoveKind;
}

/** What happens when a token on `pos` (0 = not on the board yet) walks `roll` squares. */
export function resolveMove(pos: number, roll: number, rules: Pick<Rules, "exactFinish">): Move {
  const target = pos + roll;
  if (target > LAST && rules.exactFinish) return { path: [], landed: pos, final: pos, kind: "blocked" };
  const end = Math.min(target, LAST);
  const path: number[] = [];
  for (let s = pos + 1; s <= end; s++) path.push(s);
  const ladder = LADDERS[end];
  const snake = SNAKES[end];
  const final = ladder ?? snake ?? end;
  const kind: MoveKind = final === LAST ? "win" : ladder !== undefined ? "ladder" : snake !== undefined ? "snake" : "plain";
  return { path, landed: end, final, kind };
}

export interface GameState {
  players: number;
  rules: Rules;
  /** 0 = waiting to enter the board. */
  positions: number[];
  turn: number;
  winner: number | null;
  /** Rolls each player has taken. */
  rolls: number[];
  /** Consecutive sixes by the player whose turn it is. */
  sixes: number;
}

export function newGame(players: number, rules: Rules): GameState {
  return { players, rules, positions: Array(players).fill(0), turn: 0, winner: null, rolls: Array(players).fill(0), sixes: 0 };
}

export interface Outcome {
  state: GameState;
  move: Move;
  /** True when the same player rolls again. */
  again: boolean;
}

/** Apply a die roll (1-6) for the player whose turn it is. Pure: returns the new state. */
export function applyRoll(s: GameState, roll: number): Outcome {
  if (s.winner !== null) throw new Error("The game is over");
  if (roll < 1 || roll > 6 || !Number.isInteger(roll)) throw new Error("A die shows 1 to 6");
  const p = s.turn;
  const rolls = s.rolls.map((r, i) => (i === p ? r + 1 : r));
  const sixes = s.rules.sixAgain && roll === 6 ? s.sixes + 1 : 0;

  // Three sixes in a row: the move is void and the turn passes.
  if (sixes === 3) {
    const move: Move = { path: [], landed: s.positions[p], final: s.positions[p], kind: "lost-turn" };
    return { state: { ...s, rolls, sixes: 0, turn: (p + 1) % s.players }, move, again: false };
  }

  const move = resolveMove(s.positions[p], roll, s.rules);
  const positions = s.positions.map((x, i) => (i === p ? move.final : x));
  if (move.kind === "win") return { state: { ...s, positions, rolls, sixes: 0, winner: p }, move, again: false };

  const again = s.rules.sixAgain && roll === 6;
  return { state: { ...s, positions, rolls, sixes: again ? sixes : 0, turn: again ? p : (p + 1) % s.players }, move, again };
}
