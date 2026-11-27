"use client";
import { useEffect, useState } from "react";
import { Coins, Minus, Plus, Timer, WifiOff } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import { sfx } from "@/lib/feedback";
import { button, panel } from "@/lib/ui";
import { describe } from "./cards";
import { legal, potSize, type Action, type Table } from "./engine";
import PlayingCard from "./PlayingCard";
import { fmt, resultLines } from "./text";

const roundTo = (x: number, step: number) => Math.round(x / step) * step;

export interface NextStep { label?: string; onClick?: () => void; note?: string; /** Local time (ms) the next hand is dealt, for a countdown. */ at?: number | null }

/**
 * The poker table as one player sees it. `table` only needs the viewer's own hole cards and any
 * cards shown at a showdown; other hole cards may be empty (online play never sends them).
 */
export default function TableView({ table, me, names, message, onAction, next, deadline, offline = [] }: {
  table: Table;
  /** The viewer's seat. */
  me: number;
  /** Display names, with the viewer as "You". */
  names: string[];
  message: string;
  /** Called with the viewer's action on their turn. */
  onAction: (a: Action) => void;
  /** What happens after a hand: a button, a note ("Next hand in 5"), or both. */
  next: NextStep;
  /** When the seat to act runs out of time (local clock, ms), if there is a turn timer. */
  deadline?: number | null;
  /** Seats whose player has lost their connection. */
  offline?: number[];
}) {
  const [raisingAt, setRaisingAt] = useState<string | null>(null);
  const [raiseTo, setRaiseTo] = useState(0);
  const turnKey = `${table.handNo}-${table.street}-${table.toAct}-${table.currentBet}`;
  const raising = raisingAt === turnKey;
  const setRaising = (on: boolean) => setRaisingAt(on ? turnKey : null);
  const now = useNow(!!deadline || !!next.at);

  const mine = table.seats[me];
  const over = table.phase === "over";
  const r = table.result;
  const myTurn = !over && table.toAct === me && !!mine;
  const L = myTurn ? legal(table, me) : null;
  const pot = potSize(table);
  const highlight = new Set(r?.showdown ? r.winningCards : []);
  const step = table.bb >= 50 ? 25 : 5;
  const isBet = table.currentBet === 0;
  const others = table.seats.map((_, i) => i).filter((i) => i !== me);
  // Seats to the left of the viewer come first, so the order follows the turn.
  others.sort((a, b) => ((a - me + table.seats.length) % table.seats.length) - ((b - me + table.seats.length) % table.seats.length));
  const many = others.length > 3;
  const secondsLeft = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;

  function openRaise() {
    if (!L) return;
    sfx.tap();
    const pref = isBet ? roundTo(pot * 0.5, step) : L.minRaiseTo;
    setRaiseTo(Math.min(L.maxRaiseTo, Math.max(L.minRaiseTo, pref)));
    setRaising(true);
  }
  function preset(frac: number | "min" | "max") {
    if (!L) return;
    const to = frac === "min" ? L.minRaiseTo : frac === "max" ? L.maxRaiseTo : roundTo(table.currentBet + (pot + L.toCall) * frac, step);
    setRaiseTo(Math.min(L.maxRaiseTo, Math.max(L.minRaiseTo, to)));
  }
  function send(a: Action) {
    if (!myTurn) return;
    setRaising(false);
    onAction(a);
  }

  const lines = resultLines(table, names);
  const youWon = !!r && r.won[me] > 0;
  const youLost = !!r && !youWon && !!mine && mine.total > 0;
  const hasCards = (i: number) => { const s = table.seats[i]; return !s.folded && (!s.out || s.total > 0); };

  return (
    <div className="grid gap-3">
      <p className="text-center text-sm font-bold text-muted">Hand {table.handNo} · Blinds {table.sb}/{table.bb}</p>

      <ul className={`mx-auto grid w-full max-w-3xl gap-2 sm:gap-3 ${["grid-cols-1", "grid-cols-1", "grid-cols-2", "grid-cols-3"][others.length] ?? "grid-cols-4"}`} aria-label="Other players">
        {others.map((i) => {
          const s = table.seats[i];
          const thinking = !over && table.toAct === i;
          const showCards = !!r && r.shown.includes(i);
          const winner = !!r && r.won[i] > 0;
          const gone = s.out && !s.total;
          const status = gone ? "Out" : thinking ? (secondsLeft !== null ? `${secondsLeft}s` : "Thinking") : s.allIn ? "All in" : s.folded ? "Folded" : s.last ?? "";
          return (
            <li key={i} className={`relative min-w-0 rounded-2xl border-2 text-center transition-colors ${many ? "p-1.5" : "p-2"} ${winner ? "border-sun bg-sun-soft" : thinking ? "border-lav-strong bg-lav-soft" : "border-line bg-card"} ${(s.folded || gone) && !winner ? "opacity-60" : ""}`}>
              {table.dealer === i && <DealerChip />}
              <div className={`flex items-center gap-2 ${others.length === 1 ? "justify-center" : "flex-col gap-1"}`}>
                <span className="relative">
                  <PlayerAvatar index={i} size={many ? 26 : 32} />
                  {offline.includes(i) && (
                    <span className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full bg-ink text-cream" title="Offline">
                      <WifiOff size={10} aria-label="Offline" />
                    </span>
                  )}
                </span>
                <div className="min-w-0 max-w-full">
                  <p className={`truncate font-bold ${many ? "text-xs" : "text-sm"}`}>{names[i]}</p>
                  <p className="flex items-center justify-center gap-1 text-xs font-bold tabular-nums text-muted"><Coins size={12} aria-hidden="true" />{fmt(s.stack)}</p>
                </div>
              </div>
              <div className="mt-1.5 flex justify-center gap-1" aria-label={`${names[i]}'s cards`}>
                {hasCards(i)
                  ? [0, 1].map((k) => {
                      const c = showCards ? s.hole[k] ?? null : null;
                      return <PlayingCard key={`${table.handNo}-${k}-${showCards}`} card={c} size="sm" highlight={c !== null && highlight.has(c)} delay={k * 0.05} />;
                    })
                  : <div className="h-11" aria-hidden="true" />}
              </div>
              <p className={`mt-1 flex h-5 items-center justify-center gap-1 truncate text-xs font-bold ${thinking ? "animate-pulse text-lav-text" : "text-muted"}`}>
                {thinking && secondsLeft !== null && <Timer size={12} aria-hidden="true" />}{status}
              </p>
              <BetPill amount={s.bet} />
            </li>
          );
        })}
      </ul>

      <section aria-label="Table" className="rounded-[2rem] border-2 border-mint bg-mint-soft p-3">
        <div className="flex justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-sm font-extrabold tabular-nums"><Coins size={15} className="text-lav-text" aria-hidden="true" />Pot {fmt(pot)}</span>
        </div>
        <div className="mx-auto mt-3 grid max-w-xl grid-cols-5 gap-1.5 sm:gap-2.5" aria-label="Shared cards">
          {Array.from({ length: 5 }, (_, k) => {
            const c = table.board[k];
            return c === undefined
              ? <div key={k} className="aspect-[5/7] rounded-xl border-2 border-dashed border-mint" aria-hidden="true" />
              : <PlayingCard key={`${table.handNo}-${k}`} card={c} highlight={highlight.has(c)} dim={!!r?.showdown && !highlight.has(c)} delay={k < 3 ? k * 0.08 : 0} />;
          })}
        </div>
      </section>

      <p className="min-h-6 text-center font-semibold" aria-live="polite">
        {myTurn ? `${L!.toCall > 0 ? `${fmt(L!.toCall)} to call. ` : ""}Your move.${secondsLeft !== null ? ` ${secondsLeft}s left.` : ""}` : message}
      </p>

      <div className="grid gap-3 md:grid-cols-2 md:items-stretch">
        <div className={`rounded-[2rem] border-2 p-3 ${youWon ? "border-sun bg-sun-soft" : myTurn ? "border-lav-strong bg-card" : "border-line bg-card"}`}>
          <div className="flex items-center gap-3">
            <div className="relative flex gap-1.5" aria-label="Your cards">
              {table.dealer === me && <DealerChip />}
              {mine && mine.hole.length > 0
                ? mine.hole.map((c, k) => <PlayingCard key={`${table.handNo}-me-${k}`} card={c} size="lg" highlight={highlight.has(c)} dim={mine.folded} delay={k * 0.06} />)
                : <p className="py-6 text-sm text-muted">{mine?.out ? "Out of chips. Watching." : "Dealing…"}</p>}
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-display text-xl font-extrabold tabular-nums"><Coins size={18} className="text-lav-text" aria-hidden="true" />{fmt(mine?.stack ?? 0)}</p>
              {mine && mine.hole.length === 2 && (
                <p className="text-sm text-muted">{mine.folded ? "You folded" : describe(mine.hole, table.board)}</p>
              )}
              <BetPill amount={mine?.bet ?? 0} align="start" />
            </div>
          </div>
        </div>

        {over ? (
          <Enter key={`result-${table.handNo}`} className={`grid gap-3 rounded-[2rem] border-2 p-4 ${youWon ? "border-mint bg-mint-soft" : youLost ? "border-pink bg-pink-soft" : "border-line bg-card"}`}>
            <div role="status" className="grid gap-1 text-center">
              {lines.map((line) => <p key={line} className="font-bold">{line}</p>)}
              {!r!.showdown && <p className="text-sm text-muted">{youWon ? "Everyone else folded. You don't have to show." : "Everyone else folded, so nobody shows their cards."}</p>}
            </div>
            {(next.note || next.at) && (
              <p className="text-center text-sm font-bold text-muted">
                {next.note}{next.note && next.at ? " " : ""}{next.at ? `Next hand in ${Math.max(0, Math.ceil((next.at - now) / 1000))}s.` : ""}
              </p>
            )}
            {next.label && next.onClick && (
              <button type="button" className={button("primary", "xl", "w-full")} onClick={next.onClick}>{next.label}</button>
            )}
          </Enter>
        ) : raising && L ? (
          <Enter key="raise" className={`${panel} grid gap-3 !p-4`}>
            <p className="text-center text-sm font-bold text-muted">{isBet ? "Bet" : "Raise to"}</p>
            <div className="flex items-center justify-between gap-3">
              <button type="button" aria-label="Less" className={button("ghost", "lg", "!px-0 w-14")} disabled={raiseTo <= L.minRaiseTo} onClick={() => setRaiseTo((x) => Math.max(L.minRaiseTo, x - table.bb))}><Minus size={22} aria-hidden="true" /></button>
              <p className="font-display text-4xl font-extrabold tabular-nums" aria-live="polite">{fmt(raiseTo)}</p>
              <button type="button" aria-label="More" className={button("ghost", "lg", "!px-0 w-14")} disabled={raiseTo >= L.maxRaiseTo} onClick={() => setRaiseTo((x) => Math.min(L.maxRaiseTo, x + table.bb))}><Plus size={22} aria-hidden="true" /></button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {([["Min", "min"], ["Half", 0.5], ["Pot", 1], ["All in", "max"]] as const).map(([label, f]) => (
                <button key={label} type="button" className={button("ghost", "sm", "!px-1")} onClick={() => preset(f)}>{label}</button>
              ))}
            </div>
            <div className="grid grid-cols-[auto_1fr] gap-2">
              <button type="button" className={button("ghost", "lg")} onClick={() => { sfx.tap(); setRaising(false); }}>Back</button>
              <button type="button" className={button("primary", "lg")} onClick={() => send({ type: "raise", to: raiseTo })}>
                {raiseTo === L.maxRaiseTo ? `All in ${fmt(raiseTo)}` : `${isBet ? "Bet" : "Raise to"} ${fmt(raiseTo)}`}
              </button>
            </div>
          </Enter>
        ) : (
          <div className="grid grid-cols-3 gap-2 md:content-center">
            <button type="button" className={button("ghost", "lg", "!px-2")} disabled={!myTurn || L!.canCheck} onClick={() => send({ type: "fold" })}>Fold</button>
            <button type="button" className={button("mint", "lg", "!px-2")} disabled={!myTurn} onClick={() => send(L!.canCheck ? { type: "check" } : { type: "call" })}>
              {!L ? "Check" : L.canCheck ? "Check" : L.toCall >= mine.stack ? "All in" : `Call ${fmt(L.toCall)}`}
            </button>
            <button type="button" className={button("primary", "lg", "!px-2")} disabled={!myTurn || !L!.canRaise} onClick={openRaise}>{isBet ? "Bet" : "Raise"}</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Current time, ticking twice a second while `active`. */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function DealerChip() {
  return (
    <span className="absolute -right-1.5 -top-1.5 z-10 grid size-6 place-items-center rounded-full border-2 border-card bg-ink text-[11px] font-extrabold text-cream" role="img" aria-label="Dealer">
      D
    </span>
  );
}

function BetPill({ amount, align = "center" }: { amount: number; align?: "center" | "start" }) {
  return (
    <div className={`mt-1 flex h-6 ${align === "center" ? "justify-center" : "justify-start"}`}>
      {amount > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full bg-sun px-2 text-xs font-extrabold tabular-nums text-night">
          <Coins size={12} aria-hidden="true" />{fmt(amount)}
        </span>
      )}
    </div>
  );
}
