"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Bot, Check, Timer, Trophy, WifiOff } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ResultCard, { type ResultAction } from "@/components/game/ResultCard";
import { sfx } from "@/lib/feedback";
import { button, panel } from "@/lib/ui";
import BingoGrid from "./BingoGrid";
import { emptyGrid, fullLines, isFull, nextNumber, place, randomGrid, struckBy, undo, wordFor, type GameState, type Grid } from "./engine";

export interface Player { name: string; bot: boolean; avatar: number; me: boolean; away?: boolean; out?: boolean }

export function Face({ player, size = 32 }: { player: Player; size?: number }) {
  return player.bot
    ? <span className="grid shrink-0 place-items-center rounded-full bg-lav-soft text-lav-text" style={{ width: size, height: size }}><Bot size={size * 0.56} aria-hidden="true" /></span>
    : <PlayerAvatar index={player.avatar} size={size} className="shrink-0" />;
}

/** The word, with one letter cut for each completed line. */
export function Word({ word, cut }: { word: string; cut: number }) {
  return (
    <p className="flex justify-center gap-1.5" role="img" aria-label={`${word}: ${cut} of ${word.length} letters cut`}>
      {word.split("").map((l, i) => (
        <motion.span
          key={i} aria-hidden="true" animate={i < cut ? { scale: [1.35, 1], rotate: [-10, 0] } : undefined} transition={{ duration: 0.25 }}
          className={`grid h-10 min-w-0 max-w-10 flex-1 place-items-center rounded-xl border-2 font-display text-xl font-extrabold ${
            i < cut ? "border-pink bg-pink text-night line-through decoration-[3px]" : "border-line bg-card text-ink"
          }`}
        >
          {l}
        </motion.span>
      ))}
    </p>
  );
}

export function TimerBar({ left, total, note }: { left: number; total: number; note?: string }) {
  const secs = Math.ceil(left / 1000);
  return (
    <div className="grid gap-1" role="timer" aria-label={`${secs} seconds left`}>
      <div className="h-2.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className={`h-full rounded-full transition-[width] duration-300 ease-linear ${secs <= 5 ? "bg-pink" : "bg-mint"}`} style={{ width: `${Math.min(100, (left / total) * 100)}%` }} />
      </div>
      <p className="flex items-center justify-center gap-1 text-xs font-bold text-muted"><Timer size={12} aria-hidden="true" /> {secs}s{note}</p>
    </div>
  );
}

/** Fill the grid: tap squares to place 1, 2, 3 and so on, or shuffle. `left`/`total` add a clock. */
export function Arrange({ size, onReady, left = null, total = 0, children }: {
  size: number; onReady: (grid: Grid) => void; left?: number | null; total?: number; children?: ReactNode;
}) {
  const [grid, setGrid] = useState<Grid>(() => emptyGrid(size));
  const [sent, setSent] = useState(false);
  const next = nextNumber(grid);

  // Time is up: send the grid as it is, and the gaps are filled in.
  const late = left !== null && left <= 0;
  useEffect(() => {
    if (!late || sent) return;
    const id = window.setTimeout(() => { setSent(true); onReady(grid); }, 0);
    return () => window.clearTimeout(id);
  }); // checked after every render, so it always sends the latest grid

  const locked = sent || late;
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <div className="text-center">
        <p className="font-display text-2xl font-extrabold">Arrange your grid.</p>
        <p className="mt-1 text-muted" aria-live="polite">{next ? <>Tap a square to put <span className="font-bold text-ink">{next}</span> there.</> : "All set. Tap Ready."}</p>
      </div>
      {left !== null && <TimerBar left={left} total={total} />}
      <BingoGrid
        size={size} grid={grid} label="Your grid" tappable={(sq) => !locked && grid[sq] === 0}
        onTap={(sq) => { sfx.tap(); setGrid((g) => place(g, sq)); }}
      />
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className={button("ghost", "md", "w-full")} disabled={locked || next === 1} onClick={() => { sfx.flip(); setGrid(undo); }}>Undo</button>
        <button type="button" className={button("ghost", "md", "w-full")} disabled={locked} onClick={() => { sfx.select(); setGrid(randomGrid(size, Math.random)); }}>Shuffle</button>
      </div>
      <button type="button" className={button("primary", "xl", "w-full")} disabled={locked || !isFull(grid)} onClick={() => { sfx.select(); setSent(true); onReady(grid); }}>Ready</button>
      {children}
    </div>
  );
}

/** Shows the randomly picked first caller before the first call. */
export function WhoStarts({ player }: { player: Player }) {
  return (
    <Enter key="first" className={`${panel} mx-auto grid w-full max-w-md justify-items-center gap-3 text-center`}>
      <motion.div initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
        <Face player={player} size={96} />
      </motion.div>
      <p className="font-display text-3xl font-extrabold" role="status">{player.me ? "You start!" : `${player.name} starts!`}</p>
      <p className="text-muted">{player.me ? "Get ready to call the first number." : "They call the first number."}</p>
    </Enter>
  );
}

function PlayerRow({ player, active, struck }: { player: Player; active: boolean; struck: boolean }) {
  return (
    <li
      aria-current={active ? "true" : undefined}
      className={`flex min-w-0 items-center gap-2 rounded-2xl border-2 px-2 py-1.5 ${active ? "border-lav-strong bg-lav-soft" : "border-line bg-card"} ${player.out ? "opacity-50" : ""}`}
    >
      <Face player={player} size={30} />
      <span className="min-w-0 flex-1 truncate text-sm font-bold">{player.me ? "You" : player.name}</span>
      {player.out ? <span className="text-xs text-muted">Out</span>
        : player.away ? <WifiOff size={15} className="shrink-0 text-muted" aria-label="Offline" />
        : struck ? <Check size={16} strokeWidth={3} className="shrink-0 text-lav-text" aria-label="Has struck the number" /> : null}
    </li>
  );
}

const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/**
 * The game screen for every mode. Phones: word and called number on top, grid, BINGO button, then
 * players. Laptops: grid on the left; word, called number, players and call history on the right.
 */
export function Table({ game, grid, me, players, onCall, onStrike, onBingo, timer }: {
  game: Pick<GameState, "size" | "called" | "callers" | "turn" | "phase" | "struck">; grid: Grid; me: number; players: Player[];
  onCall: (n: number) => void; onStrike: (n: number) => void; onBingo: () => void; timer?: ReactNode;
}) {
  const { size, called, callers, turn, phase } = game;
  const word = wordFor(size);
  const last = called.at(-1) ?? null;
  const caller = callers.at(-1);
  const playing = me >= 0 && !players[me].out && grid.length > 0;
  const mustStrike = playing && phase === "strike" && !game.struck[me];
  const myCall = playing && phase === "call" && turn === me && called.length < size * size;

  // Online, a tap shows at once while it travels to the host; it clears by itself if it got lost.
  const [pending, setPending] = useState<number | null>(null);
  useEffect(() => {
    if (pending === null) return;
    const id = window.setTimeout(() => setPending(null), 2500);
    return () => window.clearTimeout(id);
  }, [pending]);
  const [wrong, setWrong] = useState<{ square: number; key: number } | null>(null);
  useEffect(() => {
    if (!wrong) return;
    const id = window.setTimeout(() => setWrong(null), 500);
    return () => window.clearTimeout(id);
  }, [wrong]);

  // Letters and lines only count confirmed strikes.
  const confirmed = struckBy(game, Math.max(0, me));
  const lines = playing ? fullLines(size, grid, confirmed) : [];
  const cut = Math.min(size, lines.length);
  const complete = playing && cut === size;
  const waitingTap = pending !== null && ((mustStrike && pending === last) || (myCall && !called.includes(pending)));
  const shown = waitingTap ? new Set([...confirmed, pending]) : confirmed;

  // Sounds: someone else's call, a finished line, and all letters cut.
  const before = useRef({ calls: called.length, lines: lines.length });
  useEffect(() => {
    const b = before.current;
    if (lines.length > b.lines) { if (complete && b.lines < size) sfx.bell(); else sfx.correct(); }
    else if (called.length > b.calls && caller !== me) sfx.flip();
    before.current = { calls: called.length, lines: lines.length };
  }, [called.length, lines.length, complete, caller, me, size]);

  function tap(sq: number) {
    const n = grid[sq];
    if (mustStrike) {
      if (n !== last) { sfx.wrong(); setWrong((w) => ({ square: sq, key: (w?.key ?? 0) + 1 })); return; }
      sfx.pencil(); setPending(n); onStrike(n);
    } else if (myCall) {
      sfx.pencil(); setPending(n); onCall(n);
    }
  }

  const who = (i: number) => (i === me ? "You" : players[i].name);
  const waitingFor = players.flatMap((p, i) => (!p.out && !game.struck[i] && !(i === me && waitingTap) ? [who(i)] : []));
  const everything = phase === "call" && called.length >= size * size;
  const status = everything ? (complete ? "Every number is called. Press BINGO!" : "Every number is called.")
    : mustStrike && !waitingTap ? `Find ${last} on your grid and tap it.`
    : phase === "strike" ? `Waiting for ${list(waitingFor) || "everyone"} to strike it…`
    : myCall ? "Your turn. Tap a number to call it."
    : `${players[turn].name} is choosing a number…`;

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_auto_1fr] lg:gap-x-8">
      <div className="grid gap-3 lg:col-start-2">
        {playing && <Word word={word} cut={cut} />}
        <div className={`flex items-center gap-3 rounded-3xl border-2 p-3 ${mustStrike ? "border-sun bg-sun-soft" : myCall ? "border-lav-strong bg-lav-soft" : "border-line bg-card"}`}>
          <motion.span
            key={called.length} initial={last === null ? false : { scale: 0.3, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 380, damping: 16 }}
            className={`grid size-14 shrink-0 place-items-center rounded-full border-2 font-display text-2xl font-extrabold tabular-nums ${last === null ? "border-dashed border-line text-muted" : "border-night bg-sun text-night"} ${phase === "call" && last !== null ? "opacity-60" : ""}`}
            aria-label={last === null ? "No number called yet" : `Last number called: ${last}`} role="img"
          >
            {last ?? "?"}
          </motion.span>
          <div className="min-w-0 flex-1" aria-live="polite">
            <p className="truncate text-sm font-semibold text-muted">{last === null ? "No number called yet" : `${who(caller!)} called ${last}`}</p>
            <p className="font-bold leading-snug">{status}</p>
          </div>
        </div>
        <div className="min-h-[1.9rem] empty:hidden">{timer}</div>
      </div>

      <div className="grid content-start gap-3 lg:col-start-1 lg:row-span-3 lg:row-start-1">
        {playing ? (
          <>
            <BingoGrid
              size={size} grid={grid} struck={shown} lines={lines} wrong={wrong} label="Your grid" onTap={tap}
              tappable={(sq) => !waitingTap && !confirmed.has(grid[sq]) && (mustStrike || myCall)}
            />
            {/* Sticks to the bottom of small screens: pressing BINGO first is a race, so it must never need a scroll. */}
            <div className={`grid min-h-[4.5rem] items-center ${complete ? "sticky bottom-3 z-10" : ""}`}>
              {complete ? (
                <motion.button
                  type="button" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 400, damping: 14 }}
                  className={button("primary", "xl", "w-full !text-3xl font-display font-extrabold tracking-widest")} onClick={() => { sfx.go(); onBingo(); }}
                >
                  BINGO
                </motion.button>
              ) : (
                <p className="text-center text-sm font-semibold text-muted">Cut all {size} letters to get the BINGO button.</p>
              )}
            </div>
          </>
        ) : (
          <p role="status" className={`${panel} text-center font-semibold`}>
            {me >= 0 ? "You're not in this game. You can join in when it ends." : "You're watching. Everyone's grid is private."}
          </p>
        )}
      </div>

      <ul className={`grid grid-cols-2 content-start gap-2 lg:col-start-2 lg:grid-cols-1 ${players.length > 2 ? "sm:grid-cols-3" : ""}`} aria-label="Players">
        {players.map((p, i) => <PlayerRow key={i} player={p} active={phase === "call" && turn === i} struck={phase === "strike" && game.struck[i]} />)}
      </ul>

      <div className="hidden content-start gap-2 lg:col-start-2 lg:grid">
        <p className="font-display font-bold">Called numbers</p>
        {called.length === 0 ? <p className="text-sm text-muted">None yet.</p> : (
          <ol className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto" aria-label="Called numbers, latest first">
            {called.map((n, i) => ({ n, by: callers[i] })).reverse().map(({ n, by }) => (
              <li key={n} title={`${who(by)} called ${n}`} className="grid size-9 place-items-center rounded-full border-2 border-line bg-card text-sm font-bold tabular-nums">{n}</li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

/** Winner and everyone's letters, in place of the board. */
export function Result({ word, players, winner, cut, subtitle, actions, children }: {
  word: string; players: Player[]; winner: number; cut: number[]; subtitle: string; actions: ResultAction[]; children?: ReactNode;
}) {
  const order = players.map((_, i) => i).filter((i) => i === winner || !players[i].out).sort((a, b) => Number(b === winner) - Number(a === winner) || cut[b] - cut[a]);
  const w = players[winner];
  const won = w.me;
  useEffect(() => { if (won) sfx.win(); else sfx.boom(); }, [won]);
  return (
    <ResultCard
      icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
      title={w.me ? "You win!" : `${w.name} wins!`} subtitle={subtitle} actions={actions}
    >
      <ol className="grid gap-2 text-left">
        {order.map((i) => (
          <li key={i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${i === winner ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
            <Face player={players[i]} size={34} />
            <span className="min-w-0 flex-1 truncate font-bold">{players[i].me ? "You" : players[i].name}</span>
            <span className="text-sm text-muted">{cut[i]} of {word.length} letters</span>
          </li>
        ))}
      </ol>
      {children}
    </ResultCard>
  );
}
