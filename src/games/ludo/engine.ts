/**
 * Ludo rules (docs/games/ludo.md), kept free of UI so they can be tested on their own.
 * Pure functions: every change returns a new state. Dice faces come in as arguments.
 *
 * Board: N arms (4 or 6) around a centre, 13 shared track squares per arm.
 * Arm k's squares, in clockwise order, have global track indexes 13k + 0..12:
 *   0-5  the arm's "out" column, inner to outer
 *   6    the outer end square (the one just before the home column)
 *   7-12 the "in" column, outer to inner
 * A colour on arm k starts on 13k + 8 (one in from the outer end) and its home column runs up
 * the middle of the same arm.
 */

export const COLOURS = ["red", "green", "yellow", "blue", "purple", "orange"] as const;
export type Colour = (typeof COLOURS)[number];
export const COLOUR_NAMES: Record<Colour, string> = { red: "Red", green: "Green", yellow: "Yellow", blue: "Blue", purple: "Purple", orange: "Orange" };

export const TOKENS = 4;
export const ARM = 13;
export const HOME_LEN = 5;
export const YARD = -1;
const START_OFFSET = 8;
const STAR_OFFSET = 8;

export type BoardKind = 4 | 6;
export const boardFor = (players: number): BoardKind => (players <= 4 ? 4 : 6);
/** Shared track squares: 52 or 78. */
export const trackLen = (b: BoardKind) => b * ARM;
/** The last shared-track position counted from a token's own start: 50 or 76. */
export const lastTrack = (b: BoardKind) => trackLen(b) - 2;
/** The centre: 56 or 82. */
export const finishPos = (b: BoardKind) => lastTrack(b) + HOME_LEN + 1;

/** Which arms are used, in clockwise (turn) order. Two players sit opposite each other. */
export function armsFor(players: number): number[] {
  if (players < 2 || players > 6) throw new Error("Ludo is for 2 to 6 players");
  if (players === 2) return [0, 2];
  return Array.from({ length: players }, (_, i) => i);
}

export const startSquare = (b: BoardKind, arm: number) => (arm * ARM + START_OFFSET) % trackLen(b);
/** Global track index of a token on `arm` at relative position `pos` (0..lastTrack). */
export const globalSquare = (b: BoardKind, arm: number, pos: number) => (startSquare(b, arm) + pos) % trackLen(b);

/** Safe squares: every start square and the star 8 steps after it, on every arm (used or not). */
export function isSafe(b: BoardKind, square: number) {
  const r = (((square - START_OFFSET) % ARM) + ARM) % ARM;
  return r === 0 || r === STAR_OFFSET;
}

export interface PlayerState {
  colour: Colour;
  arm: number;
  /** -1 yard, 0..lastTrack shared track, then the home column, then finishPos. */
  tokens: number[];
  /** Taken off the game (online: away too long). Their tokens are not on the board. */
  out: boolean;
}

export interface GameState {
  board: BoardKind;
  players: PlayerState[];
  /** Index into players. */
  turn: number;
  phase: "roll" | "move" | "over";
  /** The face waiting to be played while phase is "move". */
  dice: number | null;
  /** Sixes in a row this turn. */
  sixes: number;
  /** Players in finishing order. When the game is over the last unfinished player is appended. */
  finished: number[];
  /** Turns played (one turn can hold several rolls). */
  turns: number;
}

export function newGame(colours: Colour[]): GameState {
  if (new Set(colours).size !== colours.length) throw new Error("Each player needs a different colour");
  const arms = armsFor(colours.length);
  return {
    board: boardFor(colours.length),
    players: colours.map((colour, i) => ({ colour, arm: arms[i], tokens: Array(TOKENS).fill(YARD), out: false })),
    turn: 0, phase: "roll", dice: null, sixes: 0, finished: [], turns: 0,
  };
}

export const isDone = (s: GameState, p: number) => s.players[p].tokens.every((t) => t === finishPos(s.board));
const isActive = (s: GameState, p: number) => !s.players[p].out && !s.finished.includes(p);

/** Where a token would go with `face`, or null when it cannot move. */
export function target(b: BoardKind, pos: number, face: number): number | null {
  if (pos === YARD) return face === 6 ? 0 : null;
  if (pos >= finishPos(b)) return null;
  const to = pos + face;
  return to <= finishPos(b) ? to : null;
}

/** Tokens of player `p` that can move with `face`. */
export function movable(s: GameState, p: number, face: number): number[] {
  const out: number[] = [];
  s.players[p].tokens.forEach((pos, i) => { if (target(s.board, pos, face) !== null) out.push(i); });
  return out;
}

/** Tokens of every player on a global track square, by player. */
function tokensOn(s: GameState, square: number) {
  const by = new Map<number, number[]>();
  s.players.forEach((pl, p) => {
    if (pl.out) return;
    pl.tokens.forEach((pos, i) => {
      if (pos >= 0 && pos <= lastTrack(s.board) && globalSquare(s.board, pl.arm, pos) === square) by.set(p, [...(by.get(p) ?? []), i]);
    });
  });
  return by;
}

function nextTurn(s: GameState, from: number): number {
  for (let k = 1; k <= s.players.length; k++) {
    const p = (from + k) % s.players.length;
    if (isActive(s, p)) return p;
  }
  return from;
}

/** Ends the game when at most one player is still racing; that player is placed last. */
function settleOver(s: GameState): GameState {
  const racing = s.players.map((_, p) => p).filter((p) => isActive(s, p));
  if (racing.length > 1) return s;
  return { ...s, phase: "over", dice: null, finished: [...s.finished, ...racing] };
}

function passTurn(s: GameState): GameState {
  return { ...s, turn: nextTurn(s, s.turn), phase: "roll", dice: null, sixes: 0, turns: s.turns + 1 };
}

export type RollKind = "move" | "no-move" | "three-sixes";
export interface RollOutcome { state: GameState; kind: RollKind; movable: number[]; again: boolean }

/** The player whose turn it is rolls `face`. */
export function roll(s: GameState, face: number): RollOutcome {
  if (s.phase !== "roll") throw new Error("Not time to roll");
  if (!Number.isInteger(face) || face < 1 || face > 6) throw new Error("A die shows 1 to 6");
  const sixes = face === 6 ? s.sixes + 1 : 0;
  if (sixes === 3) return { state: passTurn(s), kind: "three-sixes", movable: [], again: false };
  const can = movable(s, s.turn, face);
  if (can.length === 0) {
    // A six still earns another roll, even when nothing could use it.
    if (face === 6) return { state: { ...s, sixes }, kind: "no-move", movable: [], again: true };
    return { state: passTurn(s), kind: "no-move", movable: [], again: false };
  }
  return { state: { ...s, phase: "move", dice: face, sixes }, kind: "move", movable: can, again: false };
}

export interface Capture { player: number; token: number; from: number }
export interface MoveEvent {
  player: number;
  token: number;
  from: number;
  to: number;
  face: number;
  /** Positions stepped through, one per pip (a token leaving the yard steps straight to 0). */
  path: number[];
  captured: Capture[];
  /** The token reached the centre. */
  home: boolean;
  /** The player has all four tokens in the centre. */
  done: boolean;
  /** The same player rolls again. */
  again: boolean;
}
export interface MoveOutcome { state: GameState; event: MoveEvent }

/** The player whose turn it is moves `token` by the rolled face. */
export function move(s: GameState, token: number): MoveOutcome {
  if (s.phase !== "move" || s.dice === null) throw new Error("Roll first");
  const p = s.turn;
  const face = s.dice;
  const from = s.players[p].tokens[token];
  if (from === undefined) throw new Error("No such token");
  const to = target(s.board, from, face);
  if (to === null) throw new Error("That token cannot move");

  const path = from === YARD ? [0] : Array.from({ length: to - from }, (_, k) => from + 1 + k);
  let players = s.players.map((pl, i) => (i === p ? { ...pl, tokens: pl.tokens.map((t, j) => (j === token ? to : t)) } : pl));

  const captured: Capture[] = [];
  if (to <= lastTrack(s.board)) {
    const sq = globalSquare(s.board, s.players[p].arm, to);
    if (!isSafe(s.board, sq)) {
      for (const [q, toks] of tokensOn(s, sq)) {
        // Only a single token is sent home; two or more of one colour hold the square.
        if (q !== p && toks.length === 1) captured.push({ player: q, token: toks[0], from: s.players[q].tokens[toks[0]] });
      }
      players = players.map((pl, i) => {
        const hits = captured.filter((c) => c.player === i);
        return hits.length ? { ...pl, tokens: pl.tokens.map((t, j) => (hits.some((c) => c.token === j) ? YARD : t)) } : pl;
      });
    }
  }

  const home = to === finishPos(s.board);
  let next: GameState = { ...s, players, dice: null };
  const done = isDone(next, p);
  if (done) next = settleOver({ ...next, finished: [...next.finished, p] });
  const again = !done && (face === 6 || captured.length > 0 || home);
  const event: MoveEvent = { player: p, token, from, to, face, path, captured, home, done, again };

  if (next.phase === "over") return { state: next, event };
  if (again) return { state: { ...next, phase: "roll" }, event };
  return { state: passTurn(next), event };
}

/** Takes a player out of the game (online: away for too long). Their tokens leave the board. */
export function removePlayer(s: GameState, p: number): GameState {
  if (s.phase === "over" || s.players[p].out) return s;
  const players = s.players.map((pl, i) => (i === p ? { ...pl, out: true, tokens: pl.tokens.map(() => YARD) } : pl));
  let next: GameState = { ...s, players };
  next = settleOver(next);
  if (next.phase === "over") return next;
  return s.turn === p ? passTurn(next) : next;
}

/* ---------- Bot logic (section 7 of the spec) ---------- */

/**
 * How many opponent tokens could land on this token with one roll: it must be alone on a normal
 * track square, and they must be 1 to 6 squares behind it without turning into their home column first.
 */
export function threats(s: GameState, p: number, token: number): number {
  const b = s.board;
  const pl = s.players[p];
  const pos = pl.tokens[token];
  if (pos < 0 || pos > lastTrack(b)) return 0;
  const sq = globalSquare(b, pl.arm, pos);
  if (isSafe(b, sq)) return 0;
  if (pl.tokens.some((t, j) => j !== token && t === pos)) return 0; // not alone
  const n = trackLen(b);
  let count = 0;
  s.players.forEach((o, q) => {
    if (q === p || o.out) return;
    for (const t of o.tokens) {
      if (t < 0 || t > lastTrack(b)) continue;
      const dist = (sq - globalSquare(b, o.arm, t) + n) % n;
      if (dist >= 1 && dist <= 6 && t + dist <= lastTrack(b)) count++;
    }
  });
  return count;
}

/** A token on the shared track that an opponent could land on with one roll. */
export const inDanger = (s: GameState, p: number, token: number) => threats(s, p, token) > 0;

/** Progress of a token, for "furthest ahead" (the yard counts as least). */
const progress = (pos: number) => pos;

export type BotLevel = "Easy" | "Medium" | "Hard";

/**
 * The token a bot moves. Phase must be "move". `r` is a random number in [0, 1).
 * - Easy: usually a random token (70%), otherwise the Medium choice.
 * - Medium: the priority list in section 7 of the spec. Also used for timed-out and away players.
 * - Hard: scores every move (see `hardChoice`).
 */
export function botChoice(s: GameState, level: BotLevel = "Medium", r = 0): number {
  if (s.phase !== "move" || s.dice === null) throw new Error("Roll first");
  if (level === "Easy" && r < 0.7) {
    const can = movable(s, s.turn, s.dice);
    return can[Math.min(can.length - 1, Math.floor((r / 0.7) * can.length))];
  }
  return level === "Hard" ? hardChoice(s) : ruleChoice(s);
}

/** Chance that at least one of `k` opponent tokens rolls the exact number to land on us. */
const hitChance = (k: number) => 1 - (5 / 6) ** k;

/**
 * Hard bot: weighs each move instead of taking the first rule that fits. It values reaching home,
 * captures (more for tokens far along), escaping and avoiding danger (scaled by how many opponents
 * can hit and how much progress is at stake), safe squares, pairs that block, and setting up a capture,
 * and it counts the danger the move leaves for its other tokens.
 */
function hardChoice(s: GameState): number {
  const p = s.turn;
  const b = s.board;
  const n = trackLen(b);
  // Everything is measured in squares of progress. A token in the yard is worth -OUT: it needs a 6,
  // and getting tokens out early matters (tuned by simulating games against Medium).
  const OUT = 30;
  const worth = (pos: number) => (pos === YARD ? -OUT : pos);
  const risk = (st: GameState, t: number) => hitChance(threats(st, p, t)) * (worth(st.players[p].tokens[t]) + OUT) * 0.7;
  let best = -1;
  let bestScore = -Infinity;
  for (const token of movable(s, p, s.dice!)) {
    const from = s.players[p].tokens[token];
    const out = move(s, token);
    const after = out.state;
    const to = out.event.to;
    let score = worth(to) - worth(from);
    if (out.event.home) score += 10;
    if (from <= lastTrack(b) && to > lastTrack(b)) score += 4;
    for (const c of out.event.captured) score += c.from + OUT + 6; // their loss, plus our extra roll
    if (to <= lastTrack(b) && after.players[p].tokens.filter((t) => t === to).length > 1) score += 2;
    // Danger to all our tokens, before the move and after it.
    for (let t = 0; t < s.players[p].tokens.length; t++) score += risk(s, t) - risk(after, t);
    // A lone opponent 1-6 squares ahead is a capture we might make next turn.
    if (to >= 0 && to <= lastTrack(b)) {
      const sq = globalSquare(b, s.players[p].arm, to);
      after.players.forEach((o, q) => {
        if (q === p || o.out) return;
        o.tokens.forEach((t, k) => {
          if (t < 0 || t > lastTrack(b) || isSafe(b, globalSquare(b, o.arm, t))) return;
          if (o.tokens.some((u, m) => m !== k && u === t)) return;
          const d = (globalSquare(b, o.arm, t) - sq + n) % n;
          if (d >= 1 && d <= 6 && to + d <= lastTrack(b)) score += (t + OUT) / 4;
        });
      });
    }
    if (score > bestScore || (score === bestScore && from > s.players[p].tokens[best])) { best = token; bestScore = score; }
  }
  return best;
}

/** The priority list from section 7 of the spec. */
function ruleChoice(s: GameState): number {
  if (s.phase !== "move" || s.dice === null) throw new Error("Roll first");
  const p = s.turn;
  const b = s.board;
  const options = movable(s, p, s.dice).map((token) => {
    const from = s.players[p].tokens[token];
    const out = move(s, token);
    const to = out.event.to;
    const after = out.state;
    const safeSquare = to > lastTrack(b) || (to >= 0 && isSafe(b, globalSquare(b, s.players[p].arm, to)));
    return {
      token, from,
      home: out.event.home,
      victim: Math.max(-1, ...out.event.captured.map((c) => progress(c.from))),
      escapes: inDanger(s, p, token) && !inDanger({ ...after, turn: p }, p, token),
      intoHome: from <= lastTrack(b) && to > lastTrack(b) && !out.event.home,
      leaveYard: from === YARD,
      safeSquare,
      dangerAfter: inDanger({ ...after, turn: p }, p, token),
    };
  });
  const furthest = (list: typeof options) => list.reduce((a, o) => (progress(o.from) > progress(a.from) ? o : a)).token;
  const rules: ((o: (typeof options)[number]) => boolean)[] = [
    (o) => o.home,
    (o) => o.victim >= 0,
    (o) => o.escapes,
    (o) => o.intoHome,
    (o) => o.leaveYard,
    (o) => o.safeSquare,
    (o) => !o.dangerAfter,
  ];
  for (const [i, rule] of rules.entries()) {
    const hit = options.filter(rule);
    if (!hit.length) continue;
    // A capture goes for the victim furthest ahead; everything else for our furthest token.
    if (i === 1) return hit.reduce((a, o) => (o.victim > a.victim || (o.victim === a.victim && o.from > a.from) ? o : a)).token;
    return furthest(hit);
  }
  return furthest(options);
}

/** True when every movable token would make the same move, so there is nothing to choose. */
export function onlyChoice(s: GameState): number | null {
  if (s.phase !== "move" || s.dice === null) return null;
  const can = movable(s, s.turn, s.dice);
  const spots = new Set(can.map((t) => s.players[s.turn].tokens[t]));
  return spots.size === 1 ? can[0] : null;
}
