"use client";
import { Star } from "lucide-react";
import { ARM, COLOUR_NAMES, HOME_LEN, YARD, finishPos, isSafe, lastTrack, startSquare, type Colour, type GameState } from "./engine";
import type { Hop } from "./anim";
import { bounds, cell, homeCell, homeTriangle, poly, tokenPoint, trackCell, yard, type Pt } from "./geometry";

/** Piece colours. Board artwork keeps fixed fills in both themes, like the game covers. */
export const PAINT: Record<Colour, { base: string; soft: string; edge: string }> = {
  red: { base: "#F27A8A", soft: "#FFD9DF", edge: "#B94357" },
  green: { base: "#5CC497", soft: "#D2F0E2", edge: "#2C8A62" },
  yellow: { base: "#FFCB57", soft: "#FFF0C4", edge: "#C28E12" },
  blue: { base: "#67A6EE", soft: "#D6E7FC", edge: "#2F6CB5" },
  purple: { base: "#A58AF3", soft: "#E6DDFF", edge: "#6A4FC9" },
  orange: { base: "#FF9B57", soft: "#FFE1CB", edge: "#C4632A" },
};
const INK = "#292638";
const PAPER = "#FFFDF8";
const EMPTY = "#EDE8DF";
const LINE = 0.045;


/** A classic pawn, about one square tall, standing on the point (0, 0). */
function Pawn({ colour }: { colour: Colour }) {
  const p = PAINT[colour];
  return (
    <g strokeWidth={0.04} stroke={INK}>
      <ellipse cx={0} cy={0.31} rx={0.36} ry={0.11} fill={INK} opacity={0.22} stroke="none" />
      <ellipse cx={0} cy={0.25} rx={0.32} ry={0.11} fill={p.edge} />
      <path d="M-0.3 0.22 C-0.28 0.02 -0.12 -0.02 -0.1 -0.12 L0.1 -0.12 C0.12 -0.02 0.28 0.02 0.3 0.22 Z" fill={`url(#ludo-g-${colour})`} />
      <ellipse cx={0} cy={-0.12} rx={0.15} ry={0.055} fill={p.base} />
      <circle cx={0} cy={-0.29} r={0.17} fill={`url(#ludo-g-${colour})`} />
      <circle cx={-0.06} cy={-0.35} r={0.05} fill="#fff" opacity={0.75} stroke="none" />
    </g>
  );
}

function Square({ pts, fill, children }: { pts: Pt[]; fill: string; children?: React.ReactNode }) {
  return (
    <>
      <polygon points={poly(pts)} fill={fill} stroke={INK} strokeWidth={LINE} strokeLinejoin="round" />
      {children}
    </>
  );
}

const where = (s: GameState, p: number, pos: number) => {
  if (pos === YARD) return "in the yard";
  if (pos >= finishPos(s.board)) return "home";
  if (pos > lastTrack(s.board)) return `${finishPos(s.board) - pos} from home`;
  return `${pos + 1} squares out`;
};

/**
 * The Ludo board with every token on it. `display` is where each token is drawn (it can lag the
 * game state while a move animates). Tokens listed in `movable` belong to the player whose turn it
 * is and can be tapped.
 */
export default function Board({ game, display, movable, onPick, hop, stepMs, label }: {
  game: GameState; display: number[][]; movable: number[]; onPick?: (token: number) => void; hop: Hop | null; stepMs: number; label: string;
}) {
  const b = game.board;
  const box = bounds(b);
  const byArm = new Map(game.players.map((pl, i) => [pl.arm, i]));
  const colourOf = (arm: number) => {
    const p = byArm.get(arm);
    return p === undefined || game.players[p].out ? null : game.players[p].colour;
  };
  const hit = b === 4 ? 0.95 : 1.15;

  // Tokens sharing a square spread out a little and shrink so all of them stay visible.
  const tokens: { p: number; t: number; at: Pt; scale: number }[] = [];
  const groups = new Map<string, { p: number; t: number }[]>();
  display.forEach((list, p) => {
    if (game.players[p].out) return;
    list.forEach((pos, t) => {
      const at = tokenPoint(b, game.players[p].arm, pos, t);
      const key = pos === YARD || pos >= finishPos(b) ? `${p}-${t}` : `${at.x.toFixed(2)},${at.y.toFixed(2)}`;
      groups.set(key, [...(groups.get(key) ?? []), { p, t }]);
    });
  });
  for (const members of groups.values()) {
    members.forEach(({ p, t }, k) => {
      const base = tokenPoint(b, game.players[p].arm, display[p][t], t);
      const n = members.length;
      const ang = (k / n) * Math.PI * 2 - Math.PI / 2;
      const r = n > 1 ? 0.22 : 0;
      tokens.push({ p, t, at: { x: base.x + Math.cos(ang) * r, y: base.y + Math.sin(ang) * r }, scale: n > 1 ? 0.74 : 1 });
    });
  }
  const isMovable = (p: number, t: number) => p === game.turn && movable.includes(t);
  const order = (o: (typeof tokens)[number]) => (hop && o.p === hop.player && o.t === hop.token ? 2 : isMovable(o.p, o.t) ? 1 : 0);
  tokens.sort((a, c) => order(a) - order(c) || a.at.y - c.at.y);

  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className="block h-auto w-full touch-manipulation select-none" role="group" aria-label={label}
      data-sfx="off"
    >
      <defs>
        {(Object.keys(PAINT) as Colour[]).map((c) => (
          <radialGradient key={c} id={`ludo-g-${c}`} cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#fff" stopOpacity={0.55} />
            <stop offset="35%" stopColor={PAINT[c].base} />
            <stop offset="100%" stopColor={PAINT[c].edge} />
          </radialGradient>
        ))}
      </defs>
      <rect x={box.x + 0.12} y={box.y + 0.12} width={box.w - 0.24} height={box.h - 0.24} rx={0.7} fill={PAPER} stroke={INK} strokeWidth={0.12} />

      {/* Yards */}
      {Array.from({ length: b }, (_, arm) => {
        const y = yard(b, arm);
        const c = colourOf(arm);
        const fill = c ? PAINT[c].base : EMPTY;
        const spots = [0, 1, 2, 3].map((t) => tokenPoint(b, arm, YARD, t));
        return (
          <g key={`yard-${arm}`}>
            {y.round ? (
              <>
                <circle cx={y.centre.x} cy={y.centre.y} r={y.size / 2} fill={fill} stroke={INK} strokeWidth={0.07} />
                <circle cx={y.centre.x} cy={y.centre.y} r={y.size / 2 - 0.6} fill={PAPER} stroke={INK} strokeWidth={LINE} />
              </>
            ) : (
              <>
                <rect x={y.centre.x - 3} y={y.centre.y - 3} width={6} height={6} rx={0.45} fill={fill} stroke={INK} strokeWidth={0.07} />
                <rect x={y.centre.x - 2.15} y={y.centre.y - 2.15} width={4.3} height={4.3} rx={0.55} fill={PAPER} stroke={INK} strokeWidth={LINE} />
              </>
            )}
            {spots.map((s, k) => (
              <circle key={k} cx={s.x} cy={s.y} r={b === 4 ? 0.58 : 0.5} fill={c ? PAINT[c].soft : EMPTY} stroke={c ? PAINT[c].edge : INK} strokeOpacity={c ? 1 : 0.25} strokeWidth={0.06} />
            ))}
          </g>
        );
      })}

      {/* Track, start squares, stars and home columns */}
      {Array.from({ length: b }, (_, arm) => {
        const c = colourOf(arm);
        return (
          <g key={`arm-${arm}`}>
            {Array.from({ length: ARM }, (_, i) => {
              const sq = arm * ARM + i;
              const tc = trackCell(sq);
              const { corners, centre } = cell(b, tc.arm, tc.row, tc.col);
              const isStart = startSquare(b, arm) === sq;
              const owner = c;
              const fill = isStart ? (owner ? PAINT[owner].base : EMPTY) : PAPER;
              return (
                <Square key={i} pts={corners} fill={fill}>
                  {isSafe(b, sq) && (
                    <Star
                      x={centre.x - 0.32} y={centre.y - 0.32} width={0.64} height={0.64} strokeWidth={2.2} aria-hidden="true"
                      color={isStart ? (owner ? PAINT[owner].edge : INK) : INK} fill={isStart ? "#fff" : "none"} opacity={isStart ? 0.9 : 0.4}
                    />
                  )}
                </Square>
              );
            })}
            {Array.from({ length: HOME_LEN }, (_, k) => {
              const h = homeCell(arm, k);
              return <Square key={`h${k}`} pts={cell(b, h.arm, h.row, h.col).corners} fill={c ? PAINT[c].base : EMPTY} />;
            })}
          </g>
        );
      })}

      {/* Centre */}
      {Array.from({ length: b }, (_, arm) => {
        const c = colourOf(arm);
        return <polygon key={`tri-${arm}`} points={poly(homeTriangle(b, arm))} fill={c ? PAINT[c].base : EMPTY} stroke={INK} strokeWidth={LINE} strokeLinejoin="round" />;
      })}

      {/* Tokens */}
      {tokens.map(({ p, t, at, scale }) => {
        const pl = game.players[p];
        const can = isMovable(p, t) && !!onPick;
        const hopping = hop && hop.player === p && hop.token === t;
        const name = `${COLOUR_NAMES[pl.colour]} token ${t + 1}, ${where(game, p, display[p][t])}`;
        return (
          <g
            key={`${p}-${t}`}
            style={{ transform: `translate(${at.x}px, ${at.y}px)`, transition: `transform ${stepMs}ms ease-out` }}
            className={can ? "ludo-token cursor-pointer outline-none" : "pointer-events-none"}
            {...(can ? {
              role: "button", tabIndex: 0, "aria-label": `Move ${name}`,
              onClick: () => onPick!(t),
              onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick!(t); } },
            } : { "aria-hidden": true })}
          >
            {can && (
              <>
                <circle r={hit} fill="transparent" />
                <circle r={0.46} cy={0.05} fill="none" stroke={INK} strokeWidth={0.09} className="ludo-pulse" />
                <circle r={0.6} cy={0.05} fill="none" stroke={INK} strokeWidth={0.08} className="ludo-focus" opacity={0} />
              </>
            )}
            <g key={hopping ? hop.step : "still"} className={hopping ? "ludo-hop" : undefined}>
              <g style={{ transform: `scale(${scale})` }}>
                <Pawn colour={pl.colour} />
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
