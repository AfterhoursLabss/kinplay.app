"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Trophy, WifiOff } from "lucide-react";
import Enter from "@/components/game/Enter";
import ResultCard, { type ResultAction } from "@/components/game/ResultCard";
import Select from "@/components/game/Select";
import { COLOUR_NAMES, PAINT, type Colour } from "@/lib/colours";
import { sfx } from "@/lib/feedback";
import { panel } from "@/lib/ui";
import DotBoard from "./DotBoard";
import { SIZES, boxCount, initials, ranking, scores, type GameState } from "./engine";

/** `me` is true only where one person plays on this device. `sat` = not in this round. */
export interface Player { name: string; colour: Colour; me: boolean; away?: boolean; sat?: boolean }

const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const squares = (n: number) => `${n} square${n === 1 ? "" : "s"}`;

/** A player's square, as it looks on the board: their initials in their colour. */
export function Tag({ colour, label, size = 32 }: { colour: Colour; label: string; size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-xl border-2 font-display font-extrabold text-night" aria-hidden="true"
      style={{ width: size, height: size, background: PAINT[colour].base, borderColor: PAINT[colour].edge, fontSize: size * [0.55, 0.45, 0.36][Math.min(2, label.length - 1)] }}
    >
      {label}
    </span>
  );
}

export function SizeSelect({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <Select label="Board size" value={value} onChange={(v) => onChange(Number(v))}>
      {SIZES.map((n) => <option key={n} value={n}>{n} by {n} dots, {boxCount(n)} squares</option>)}
    </Select>
  );
}

/** Shows the randomly picked first player before the first line. */
export function WhoStarts({ player, label }: { player: Player; label: string }) {
  return (
    <Enter key="first" className={`${panel} mx-auto grid w-full max-w-md justify-items-center gap-3 text-center`}>
      <motion.div initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
        <Tag colour={player.colour} label={label} size={96} />
      </motion.div>
      <p className="font-display text-3xl font-extrabold" role="status">{player.me ? "You start!" : `${player.name} starts!`}</p>
      <p className="text-muted">{player.me ? "Get ready to draw the first line." : "They draw the first line."}</p>
    </Enter>
  );
}

function Score({ player, label, score, active, out }: { player: Player; label: string; score: number; active: boolean; out: boolean }) {
  return (
    <li
      aria-current={active ? "true" : undefined}
      className={`flex min-w-0 items-center gap-2 rounded-2xl border-2 px-2 py-1.5 transition-colors ${active ? "bg-lav-soft" : "border-line bg-card"} ${out ? "opacity-50" : ""}`}
      style={active ? { borderColor: PAINT[player.colour].edge, boxShadow: `0 3px 0 0 ${PAINT[player.colour].edge}` } : undefined}
    >
      <Tag colour={player.colour} label={label} size={30} />
      <span className="min-w-0 flex-1 truncate text-sm font-bold">{player.me ? "You" : player.name}<span className="sr-only">, {COLOUR_NAMES[player.colour]}</span></span>
      {out ? <span className="text-xs text-muted">Left</span> : player.away && <WifiOff size={14} className="shrink-0 text-muted" aria-label="Offline" />}
      <motion.span key={score} initial={{ scale: score ? 1.5 : 1 }} animate={{ scale: 1 }} className="font-display text-xl font-extrabold tabular-nums" aria-label={squares(score)}>{score}</motion.span>
    </li>
  );
}

/**
 * The game screen for every mode. Phones and tablets: scores on top, board, whose turn below.
 * Laptops: board on the left; scores and whose turn on the right.
 */
export function Table({ game, players, canDraw, onDraw, timer }: {
  game: GameState; players: Player[]; canDraw: boolean; onDraw: (line: number) => void; timer?: ReactNode;
}) {
  const labels = initials(players.map((p) => p.name));
  const pts = scores(game);
  const total = pts.reduce((a, b) => a + b, 0);
  const drawn = game.lines.filter((l) => l !== null).length;
  const { turn, last } = game;
  const drew = last === null ? null : game.lines[last];
  const solo = players.some((p) => p.me);

  // Online, a tap shows at once while it travels to the host; it clears by itself if it got lost.
  const [tapped, setTapped] = useState<number | null>(null);
  useEffect(() => {
    if (tapped === null) return;
    const id = window.setTimeout(() => setTapped(null), 2500);
    return () => window.clearTimeout(id);
  }, [tapped]);
  const waiting = canDraw && tapped !== null && game.lines[tapped] === null;

  // Sounds: a pencil stroke for each line, a chime when it closes a square.
  const before = useRef({ drawn, total });
  useEffect(() => {
    const b = before.current;
    if (drawn > b.drawn) {
      if (total === b.total) sfx.pencil();
      else if (solo && !players[drew!].me) sfx.flip();
      else sfx.correct();
    }
    before.current = { drawn, total };
  }, [drawn, total]); // eslint-disable-line react-hooks/exhaustive-deps -- once per line

  const p = players[turn];
  const again = game.taken > 0 && drew === turn;
  const status = p.me ? (again ? "You closed a square. Draw again!" : "Your turn. Draw a line.")
    : again ? `${p.name} closed a square and goes again.`
    : solo || !canDraw ? `${p.name} is choosing a line…` : `${p.name}'s turn. Draw a line.`;
  const seated = players.map((x, i) => ({ ...x, i })).filter((x) => !x.sat);

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr] lg:gap-x-8">
      <ul className={`grid content-start gap-2 lg:col-start-2 grid-cols-2 lg:grid-cols-1 ${seated.length === 2 ? "" : seated.length === 4 ? "sm:max-lg:grid-cols-4" : "sm:max-lg:grid-cols-3"}`} aria-label="Scores">
        {seated.map((x) => <Score key={x.i} player={x} label={labels[x.i]} score={pts[x.i]} active={x.i === turn} out={game.out[x.i]} />)}
      </ul>

      {/* Bigger boards use the whole width of a phone, so the lines stay easy to tap. */}
      <div className={`${game.size >= 8 ? "-mx-3 sm:mx-auto sm:w-full" : "mx-auto w-full"} sm:max-w-[max(24rem,calc(100dvh-20rem))] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:max-w-[max(24rem,calc(100dvh-8rem))]`}>
        <DotBoard
          game={game} colours={players.map((x) => x.colour)} labels={labels} names={players.map((x) => (x.me ? "you" : x.name))} colour={p.colour}
          canDraw={canDraw && !waiting} pending={waiting ? { line: tapped, seat: turn } : null} onDraw={(l) => { setTapped(l); onDraw(l); }}
        />
      </div>

      <div className="grid content-start gap-3 lg:col-start-2">
        <div
          className={`flex min-h-14 items-center gap-3 rounded-3xl border-2 p-3 ${p.me || (!solo && canDraw) ? "bg-lav-soft" : "bg-card"}`}
          style={{ borderColor: PAINT[p.colour].edge }}
        >
          <Tag colour={p.colour} label={labels[turn]} size={36} />
          <p className="min-w-0 flex-1 font-bold leading-snug" aria-live="polite">{status}</p>
        </div>
        {timer}
      </div>
    </div>
  );
}

/** The final ranking, in place of the board. */
export function Result({ game, players, actions, children }: { game: GameState; players: Player[]; actions: ResultAction[]; children?: ReactNode }) {
  const labels = initials(players.map((p) => p.name));
  const rows = ranking(game).filter((r) => !players[r.seat].sat);
  const top = rows.filter((r) => r.place === 1);
  const won = top.some((r) => players[r.seat].me);
  const solo = players.some((p) => p.me);
  useEffect(() => { if (won || !solo) sfx.win(); else sfx.boom(); }, [won, solo]);

  const names = [...top].sort((a, b) => Number(players[b.seat].me) - Number(players[a.seat].me)).map((r) => (players[r.seat].me ? "You" : players[r.seat].name));
  const early = game.lines.includes(null);
  return (
    <ResultCard
      icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
      title={top.length > 1 ? `${list(names)} share the win!` : won ? "You win!" : `${names[0]} wins!`}
      subtitle={early ? "Everyone else left the game." : `${squares(top[0].score)}${top.length > 1 ? " each" : ""} out of ${boxCount(game.size)}.`}
      actions={actions}
    >
      <ol className="grid gap-2 text-left">
        {rows.map(({ seat, score, place }) => (
          <li key={seat} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${place === 1 ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
            <span className="w-5 text-center font-display font-extrabold">{place ?? "-"}</span>
            <Tag colour={players[seat].colour} label={labels[seat]} size={34} />
            <span className="min-w-0 flex-1 truncate font-bold">{players[seat].me ? "You" : players[seat].name}</span>
            <span className="text-sm text-muted">{place === null ? "Left, " : ""}{squares(score)}</span>
          </li>
        ))}
      </ol>
      {children}
    </ResultCard>
  );
}
