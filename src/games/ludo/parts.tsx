"use client";
import type { ReactNode } from "react";
import { Bot, Check, Crown, History, WifiOff } from "lucide-react";
import Die from "@/components/game/Die";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import type { Hop } from "./anim";
import Board, { PAINT } from "./Board";
import { COLOURS, COLOUR_NAMES, finishPos, type Colour, type GameState } from "./engine";
import { bounds } from "./geometry";
import { ordinal } from "./text";

/** Six colour swatches; colours taken by someone else can't be picked. */
export function ColourPicker({ value, taken, onChange, label }: { value: Colour | null; taken: readonly (Colour | null)[]; onChange: (c: Colour) => void; label: string }) {
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="grid max-w-80 grid-cols-6 gap-2" role="radiogroup" aria-label={label}>
        {COLOURS.map((c) => {
          const on = c === value;
          const off = !on && taken.includes(c);
          return (
            <button
              key={c} type="button" role="radio" aria-checked={on} disabled={off} aria-label={`${COLOUR_NAMES[c]}${off ? " (taken)" : ""}`}
              onClick={() => onChange(c)}
              className={`btn-3d grid aspect-square w-full max-w-12 place-items-center rounded-full border-2 border-night text-night [--depth:3px] disabled:opacity-25 ${on ? "ring-4 ring-lav-text ring-offset-2 ring-offset-card" : ""}`}
              style={{ background: PAINT[c].base, ["--edge" as string]: PAINT[c].edge }}
            >
              {on && <Check size={20} strokeWidth={3} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** A small pawn in a player's colour, for panels and lists. */
export function Chip({ colour, size = 14 }: { colour: Colour; size?: number }) {
  return <span className="inline-block shrink-0 rounded-full border-2 border-night" style={{ width: size, height: size, background: PAINT[colour].base }} aria-hidden="true" />;
}

export interface SeatInfo { name: string; bot: boolean; avatar: number }

function Panel({ game, seat, info, active, away, me }: { game: GameState; seat: number; info: SeatInfo; active: boolean; away: boolean; me: boolean }) {
  const pl = game.players[seat];
  const home = pl.tokens.filter((t) => t === finishPos(game.board)).length;
  const place = game.finished.indexOf(seat);
  const done = place >= 0;
  const status = pl.out ? "Left" : done ? `${ordinal(place + 1)} place` : `${home}/4 home`;
  return (
    <div
      className={`flex min-w-0 items-center gap-2 rounded-2xl border-2 px-2 py-1.5 transition-colors ${active ? "bg-lav-soft" : "border-line bg-card"} ${pl.out ? "opacity-50" : ""}`}
      style={active ? { borderColor: PAINT[pl.colour].edge, boxShadow: `0 3px 0 0 ${PAINT[pl.colour].edge}` } : undefined}
      aria-current={active ? "true" : undefined}
    >
      <span className="relative shrink-0">
        {info.bot
          ? <span className="grid size-8 place-items-center rounded-full bg-lav-soft text-lav-text"><Bot size={18} aria-hidden="true" /></span>
          : <PlayerAvatar index={info.avatar} size={32} />}
        <span className="absolute -bottom-0.5 -right-0.5"><Chip colour={pl.colour} size={13} /></span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 truncate text-sm font-bold leading-tight">
          <span className="truncate">{me ? "You" : info.name}</span>
          {done && place === 0 && <Crown size={13} className="shrink-0 text-lav-text" aria-label="Winner" />}
          {away && !pl.out && <WifiOff size={13} className="shrink-0 text-muted" aria-label="Offline" />}
        </span>
        <span className="block truncate text-xs text-muted"><span className="sr-only">{COLOUR_NAMES[pl.colour]}, </span>{status}</span>
      </span>
    </div>
  );
}

/** Player panels in the order their yards sit: the top half of the board, or the bottom half (left to right). */
function Row({ game, seats, half, current, away, me }: { game: GameState; seats: SeatInfo[]; half: "top" | "bottom"; current: number | null; away: number[]; me: number }) {
  const b = game.board;
  const arms = half === "top" ? Array.from({ length: b / 2 }, (_, i) => i) : Array.from({ length: b / 2 }, (_, i) => b - 1 - i);
  return (
    <ul className={`grid gap-2 ${b === 4 ? "grid-cols-2" : "grid-cols-3"}`} aria-label={half === "top" ? "Players at the top" : "Players at the bottom"}>
      {arms.map((arm) => {
        const seat = game.players.findIndex((p) => p.arm === arm);
        return (
          <li key={arm} className="min-w-0">
            {seat >= 0 ? <Panel game={game} seat={seat} info={seats[seat]} active={seat === current} away={away.includes(seat)} me={seat === me} /> : <span className="block h-12" aria-hidden="true" />}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The game screen. Phones: players above and below the board, die at the bottom.
 * Laptops: board on the left; players, die and move history on the right.
 */
export function Table({
  game, seats, display, hop, stepMs, movable, onPick, current, die, status, action, timer, history, away = [], me = -1,
}: {
  game: GameState; seats: SeatInfo[]; display: number[][]; hop: Hop | null; stepMs: number; movable: number[];
  onPick?: (t: number) => void; current: number | null; die: { face: number | null; key: number };
  status: ReactNode; action: ReactNode; timer?: ReactNode; history: string[]; away?: number[]; me?: number;
}) {
  const box = bounds(game.board);
  const ratio = box.w / box.h;
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-6">
      <div className="grid gap-2.5">
        <div className="lg:hidden"><Row game={game} seats={seats} half="top" current={current} away={away} me={me} /></div>
        <div
          className="mx-auto w-full rounded-[1.4rem] shadow-[0_6px_0_0_var(--line)] lg:![width:min(100%,calc((100dvh-8rem)*var(--r)))]"
          style={{ ["--r" as string]: ratio, width: `min(100%, max(18rem, calc((100dvh - 20rem) * ${ratio})))` }}
        >
          <Board
            game={game} display={display} movable={movable} onPick={onPick} hop={hop} stepMs={stepMs}
            label={`Ludo board, ${game.board === 4 ? "four" : "six"}-sided`}
          />
        </div>
        <div className="lg:hidden"><Row game={game} seats={seats} half="bottom" current={current} away={away} me={me} /></div>
      </div>

      <div className="grid gap-3 lg:sticky lg:top-20">
        <ul className="hidden gap-2 lg:grid" aria-label="Players">
          {game.players.map((_, i) => (
            <li key={i}><Panel game={game} seat={i} info={seats[i]} active={i === current} away={away.includes(i)} me={i === me} /></li>
          ))}
        </ul>
        <p className="min-h-12 text-balance text-center font-semibold leading-snug" aria-live="polite">{status}</p>
        {timer}
        <div className="flex items-center gap-3">
          <Die value={die.face} rollKey={die.key} size={64} durationMs={650} />
          <div className="min-w-0 flex-1">{action}</div>
        </div>
        <section className="hidden rounded-3xl border border-line bg-card p-4 lg:block" aria-label="Move history">
          <p className="flex items-center gap-2 font-display font-bold"><History size={16} aria-hidden="true" /> Moves</p>
          {history.length === 0
            ? <p className="mt-2 text-sm text-muted">No moves yet.</p>
            : (
              <ol className="mt-2 grid max-h-64 gap-1 overflow-y-auto text-sm">
                {history.slice(-40).reverse().map((h, i) => <li key={history.length - i} className={i === 0 ? "font-semibold" : "text-muted"}>{h}</li>)}
              </ol>
            )}
        </section>
      </div>
    </div>
  );
}
