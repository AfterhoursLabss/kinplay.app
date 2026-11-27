/** Four in a Row for two people on their own phones. Rounds repeat with a running score; the starter alternates. */
import type { OnlineGame } from "../../lib/online/types";
import { drop, emptyBoard, isFull, other, winLine, type Board, type Player } from "./engine";

/** Seat 0 plays pink discs (1), seat 1 yellow (2). */
export interface FourState {
  board: Board;
  turn: Player;
  starter: Player;
  status: "playing" | "won" | "draw";
  winner: Player | null;
  line: [number, number][];
  last: { row: number; col: number } | null;
  round: number;
  /** Rounds won by seat 0, seat 1, and draws. */
  tally: [number, number, number];
}
export type FourMove = { t: "drop"; col: number; round: number } | { t: "again"; round: number };

export const fourOnline: OnlineGame<FourState, FourMove, Record<string, never>, FourState> = {
  id: "four-in-a-row",
  minSeats: 2,
  maxSeats: 2,
  maxBots: 0,
  defaults: {},
  start: () => ({ board: emptyBoard(), turn: 1, starter: 1, status: "playing", winner: null, line: [], last: null, round: 1, tally: [0, 0, 0] }),

  move(s, seat, m) {
    if (m.round !== s.round) return null;
    if (m.t === "again") {
      if (s.status === "playing") return null;
      const starter = other(s.starter);
      return { ...s, board: emptyBoard(), turn: starter, starter, status: "playing", winner: null, line: [], last: null, round: s.round + 1 };
    }
    const p = (seat + 1) as Player;
    if (s.status !== "playing" || s.turn !== p) return null;
    const d = drop(s.board, m.col, p);
    if (!d) return null;
    const last = { row: d.row, col: m.col };
    const line = winLine(d.board, d.row, m.col);
    if (line) {
      const tally = [...s.tally] as FourState["tally"];
      tally[seat]++;
      return { ...s, board: d.board, status: "won", winner: p, line, last, tally };
    }
    if (isFull(d.board)) return { ...s, board: d.board, status: "draw", last, tally: [s.tally[0], s.tally[1], s.tally[2] + 1] };
    return { ...s, board: d.board, turn: other(p), last };
  },

  view: (s) => s,
  timers: () => [],
  over: () => false,
};
