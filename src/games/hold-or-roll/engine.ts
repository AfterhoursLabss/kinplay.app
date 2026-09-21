/**
 * Hold or Roll (the dice game "Pig"). On your turn keep rolling one die and adding to your
 * turn total. Roll a 1 and you lose the turn total and your turn. Or hold to bank the total.
 * First to reach the target wins.
 */

export const TARGETS = [50, 100] as const;

export interface State {
  players: number;
  target: number;
  scores: number[];
  turn: number;
  /** Points at risk this turn (not yet banked). */
  turnTotal: number;
  winner: number | null;
  /** Rolls each player has taken. */
  rolls: number[];
}

export type Event = "add" | "pig" | "win";

export const newGame = (players: number, target: number): State => ({
  players, target, scores: Array(players).fill(0), turn: 0, turnTotal: 0, winner: null, rolls: Array(players).fill(0),
});

const next = (s: State) => (s.turn + 1) % s.players;

/** Roll the die (1-6). A 1 ends the turn and loses the turn total; anything else adds to it. Reaching the target wins at once. */
export function roll(s: State, die: number): { state: State; event: Event } {
  if (s.winner !== null) throw new Error("The game is over");
  if (!Number.isInteger(die) || die < 1 || die > 6) throw new Error("A die shows 1 to 6");
  const rolls = s.rolls.map((r, i) => (i === s.turn ? r + 1 : r));
  if (die === 1) return { state: { ...s, rolls, turnTotal: 0, turn: next(s) }, event: "pig" };
  const turnTotal = s.turnTotal + die;
  if (s.scores[s.turn] + turnTotal >= s.target) {
    // No reason to keep rolling: bank it and win.
    const scores = s.scores.map((x, i) => (i === s.turn ? x + turnTotal : x));
    return { state: { ...s, rolls, scores, turnTotal: 0, winner: s.turn }, event: "win" };
  }
  return { state: { ...s, rolls, turnTotal }, event: "add" };
}

/** Bank the turn total and pass the turn. Holding with nothing at risk is not allowed. */
export function hold(s: State): State {
  if (s.winner !== null) throw new Error("The game is over");
  if (s.turnTotal === 0) throw new Error("Nothing to hold: roll first");
  const scores = s.scores.map((x, i) => (i === s.turn ? x + s.turnTotal : x));
  return { ...s, scores, turnTotal: 0, turn: next(s) };
}
