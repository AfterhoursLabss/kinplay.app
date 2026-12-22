"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Trophy, WifiOff } from "lucide-react";
import Enter from "@/components/game/Enter";
import ResultCard, { type ResultAction } from "@/components/game/ResultCard";
import { COLOUR_NAMES, PAINT, type Colour } from "@/lib/colours";
import { sfx } from "@/lib/feedback";
import { initials } from "@/lib/initials";
import { panel } from "@/lib/ui";
import type { LastMove } from "./anim";
import { canPlace, ranking, totals, type GameState } from "./engine";
import OrbBoard from "./OrbBoard";
import { useExplosions } from "./useExplosions";

/** `me` is true only where one person plays on this device. `sat` = not in this round. */
export interface Player { name: string; colour: Colour; me: boolean; away?: boolean; sat?: boolean }

/** A player's orb with their initials. */
export function Tag({ colour, label, size = 32 }: { colour: Colour; label: string; size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full border-2 font-display font-extrabold text-night" aria-hidden="true"
      style={{ width: size, height: size, background: PAINT[colour].base, borderColor: PAINT[colour].edge, fontSize: size * [0.5, 0.42, 0.32][Math.min(2, label.length - 1)] }}
    >
      {label}
    </span>
  );
}

/** Shows the randomly picked first player before the first orb. */
export function WhoStarts({ player, label }: { player: Player; label: string }) {
  return (
    <Enter key="first" className={`${panel} mx-auto grid w-full max-w-md justify-items-center gap-3 text-center`}>
      <motion.div initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
        <Tag colour={player.colour} label={label} size={96} />
      </motion.div>
      <p className="font-display text-3xl font-extrabold" role="status">{player.me ? "You start!" : `${player.name} starts!`}</p>
      <p className="text-muted">{player.me ? "Get ready to place the first orb." : "They place the first orb."}</p>
    </Enter>
  );
}

/** `tight` = four in a row, where a small phone has little room. */
function Chip({ player, label, orbs, active, out, tight }: { player: Player; label: string; orbs: number; active: boolean; out: boolean; tight: boolean }) {
  return (
    <li
      aria-current={active ? "true" : undefined}
      className={`flex min-w-0 items-center rounded-xl border-2 py-1 ${tight ? "gap-1 px-1 sm:gap-1.5 sm:px-1.5" : "gap-1.5 px-1.5"} transition-colors lg:gap-2.5 lg:rounded-2xl lg:px-2.5 lg:py-1.5 ${active ? "bg-lav-soft" : "border-line bg-card"} ${out ? "opacity-50" : ""}`}
      style={active ? { borderColor: PAINT[player.colour].edge } : undefined}
    >
      <Tag colour={player.colour} label={label} size={tight ? 22 : 26} />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-xs font-bold lg:text-sm">{player.me ? "You" : player.name}<span className="sr-only">, {COLOUR_NAMES[player.colour]}</span></span>
        <span className="flex items-center gap-1 whitespace-nowrap text-[11px] text-muted lg:text-xs">
          {out ? "Out" : `${orbs} orb${orbs === 1 ? "" : "s"}`}
          {player.away && !out && <WifiOff size={11} aria-label="Offline" />}
        </span>
      </span>
    </li>
  );
}

/**
 * The game screen for every mode. Phones and tablets: players and turn on top, board below.
 * Laptops: board on the left, players and turn on the right. The board's width is worked out from the
 * height left over, so all of it fits on screen without scrolling.
 */
export function Table({ game, last, players, mine, onPlace, onSettled, timer }: {
  game: GameState; last: LastMove | null; players: Player[];
  /** Whether this device may play for the player whose turn it is. */
  mine: boolean; onPlace: (cell: number) => void; onSettled?: (busy: boolean) => void; timer?: ReactNode;
}) {
  const labels = initials(players.map((p) => p.name));
  const { shown, busy } = useExplosions(game, last);
  useEffect(() => { onSettled?.(busy); }, [busy, onSettled]);

  // Online, a tap shows at once while it travels to the host; it clears by itself if it got lost.
  const [tapped, setTapped] = useState<{ cell: number; key: number } | null>(null);
  useEffect(() => {
    if (!tapped) return;
    const id = window.setTimeout(() => setTapped(null), 2500);
    return () => window.clearTimeout(id);
  }, [tapped]);
  const waiting = !!tapped && tapped.key === (last?.key ?? 0);
  const can = (cell: number) => mine && !busy && !waiting && canPlace(game, game.turn, cell);

  // A bang when someone is knocked out, once their last orb is taken.
  const outs = game.gone.length;
  const before = useRef(outs);
  useEffect(() => {
    if (busy || outs === before.current) return;
    if (outs > before.current) sfx.boom();
    before.current = outs;
  }, [outs, busy]);

  const count = totals(busy ? { ...game, ...shown } : game, players.length);
  const solo = players.some((p) => p.me);
  const p = players[busy ? shown.seat : game.turn];
  const lost = !busy && last ? game.gone.filter((i) => !last.from.gone.includes(i)) : [];
  const name = (i: number) => (players[i].me ? "You" : players[i].name);
  const news = lost.length ? `${lost.map(name).join(", ")} ${lost.length === 1 && !players[lost[0]].me ? "is" : "are"} out. ` : "";
  const status = busy && shown.burst ? `${p.me ? "Your" : `${p.name}'s`} chain: ${shown.burst.wave + 1}`
    : p.me ? `${news}Your turn. Place an orb.` : solo || !mine ? `${news}${p.name} is choosing a cell…` : `${news}${p.name}'s turn. Place an orb.`;

  const seated = players.map((x, i) => ({ ...x, i })).filter((x) => !x.sat);
  const chipCols = seated.length <= 4 ? seated.length : seated.length <= 6 ? 3 : 4;
  // Everything on screen besides the board: header and padding, chips, status, and online the room bar and timer.
  const top = 7.4 + Math.ceil(seated.length / chipCols) * 3 + 2.6 + (timer ? 6.4 : 0);
  const size = { "--ratio": game.cols / game.rows, "--top": `${top}rem`, "--side": timer ? "10.5rem" : "7rem" } as CSSProperties;

  return (
    <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[auto_1fr] lg:gap-x-8" style={size}>
      <div className="grid content-start gap-2 lg:col-start-2 lg:gap-3">
        <ul className="grid gap-1.5 max-lg:[grid-template-columns:repeat(var(--chips),minmax(0,1fr))] lg:gap-2" style={{ ["--chips" as string]: chipCols }} aria-label="Players">
          {seated.map((x) => <Chip key={x.i} player={x} label={labels[x.i]} orbs={count[x.i]} active={x.i === (busy ? shown.seat : game.turn)} out={!busy && game.out[x.i]} tight={chipCols === 4} />)}
        </ul>
        <p className="flex min-h-8 items-center justify-center gap-2 text-center text-sm font-bold leading-tight sm:text-base lg:justify-start lg:text-left" aria-live="polite">
          <Tag colour={p.colour} label="" size={16} />{status}
        </p>
        {timer}
      </div>
      <div className="mx-auto [width:min(100%,calc((100dvh-var(--top))*var(--ratio)))] lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:[width:min(100%,calc((100dvh-var(--side))*var(--ratio)))]">
        <OrbBoard
          rows={game.rows} cols={game.cols} shown={shown} colours={players.map((x) => x.colour)} labels={labels} names={players.map((x) => (x.me ? "you" : x.name))}
          canPlace={can} pending={waiting ? { cell: tapped.cell, seat: game.turn } : null}
          onPlace={(cell) => { setTapped({ cell, key: last?.key ?? 0 }); onPlace(cell); }}
        />
      </div>
    </div>
  );
}

/** The final ranking, in place of the board. */
export function Result({ game, players, actions, children }: { game: GameState; players: Player[]; actions: ResultAction[]; children?: ReactNode }) {
  const labels = initials(players.map((p) => p.name));
  const w = players[game.winner!];
  const solo = players.some((p) => p.me);
  const good = w.me || !solo;
  useEffect(() => { if (good) sfx.win(); else sfx.boom(); }, [good]);
  return (
    <ResultCard
      icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
      title={w.me ? "You win!" : `${w.name} wins!`} subtitle="Last one with orbs on the board." actions={actions}
    >
      <ol className="grid gap-2 text-left">
        {ranking(game).map((seat, k) => (
          <li key={seat} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-1.5 ${k === 0 ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
            <span className="w-5 text-center font-display font-extrabold">{k + 1}</span>
            <Tag colour={players[seat].colour} label={labels[seat]} size={32} />
            <span className="min-w-0 flex-1 truncate font-bold">{players[seat].me ? "You" : players[seat].name}</span>
          </li>
        ))}
      </ol>
      {children}
    </ResultCard>
  );
}
