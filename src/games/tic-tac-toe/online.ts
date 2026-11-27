/** Tic-Tac-Toe for two people on their own phones. Rounds repeat with a running score; marks swap each round. */
import type { OnlineGame } from "../../lib/online/types";
import { emptyBoard, isFull, other, play, winner, type Board, type Mark } from "./engine";

export interface TttState {
  board: Board;
  /** Mark of each seat this round. X always moves first. */
  marks: [Mark, Mark];
  turn: Mark;
  status: "playing" | "won" | "draw";
  line: number[];
  round: number;
  /** Rounds won by seat 0, seat 1, and draws. */
  tally: [number, number, number];
}
export type TttMove = { t: "play"; cell: number; round: number } | { t: "again"; round: number };

export const tttOnline: OnlineGame<TttState, TttMove, Record<string, never>, TttState> = {
  id: "tic-tac-toe",
  minSeats: 2,
  maxSeats: 2,
  maxBots: 0,
  defaults: {},
  start: () => ({ board: emptyBoard(), marks: ["X", "O"], turn: "X", status: "playing", line: [], round: 1, tally: [0, 0, 0] }),

  move(s, seat, m) {
    if (m.round !== s.round) return null;
    if (m.t === "again") {
      if (s.status === "playing") return null;
      return { ...s, board: emptyBoard(), marks: [s.marks[1], s.marks[0]], turn: "X", status: "playing", line: [], round: s.round + 1 };
    }
    if (s.status !== "playing" || s.marks[seat] !== s.turn) return null;
    const board = play(s.board, m.cell, s.turn);
    if (!board) return null;
    const w = winner(board);
    if (w) {
      const tally = [...s.tally] as TttState["tally"];
      tally[s.marks.indexOf(w.mark)]++;
      return { ...s, board, status: "won", line: [...w.line], tally };
    }
    if (isFull(board)) return { ...s, board, status: "draw", tally: [s.tally[0], s.tally[1], s.tally[2] + 1] };
    return { ...s, board, turn: other(s.turn) };
  },

  view: (s) => s,
  timers: () => [],
  over: () => false,
  shuffleSeats: true,
};
