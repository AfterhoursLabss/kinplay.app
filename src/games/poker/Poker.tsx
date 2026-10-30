"use client";
import { useEffect, useRef, useState } from "react";
import { Coins, Minus, Plus, RotateCcw, Trophy } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { randomSeed } from "@/lib/prng";
import { shuffle } from "@/lib/random";
import { button, panel } from "@/lib/ui";
import { decide, jitterStyle, STYLES, type Style } from "./bot";
import { describe } from "./cards";
import { act, alive, legal, newTable, potSize, startHand, viewFor, type Action, type Table } from "./engine";
import PlayingCard from "./PlayingCard";

const OPPONENTS = [1, 2, 3] as const;
const STACKS = [500, 1000, 2000] as const;
const YOU = 0;

const fmt = (n: number) => n.toLocaleString("en-US");
const roundTo = (x: number, step: number) => Math.round(x / step) * step;

/** How a computer player played, shown on the results screen. */
function styleLabel(s: Style) {
  const a = s.tight > 0.6 ? "Tight" : s.tight < 0.42 ? "Loose" : "Steady";
  const b = s.aggro > 0.62 ? "aggressive" : s.aggro < 0.42 ? "a caller" : "balanced";
  return `${a}, ${b}${s.bluff > 0.16 ? ", bluffs a lot" : ""}`;
}

/** What just happened, built from the table before the action is applied. */
function actionText(t: Table, a: Action) {
  const i = t.toAct!;
  const you = i === YOU;
  const name = t.seats[i].name;
  const verb = (me: string, them: string) => `${name} ${you ? me : them}`;
  const L = legal(t, i);
  switch (a.type) {
    case "fold": return `${verb("fold", "folds")}.`;
    case "check": return `${verb("check", "checks")}.`;
    case "call": return L.toCall >= t.seats[i].stack ? `${verb("call", "calls")} all in.` : `${verb("call", "calls")} ${fmt(L.toCall)}.`;
    case "raise":
      if (a.to === L.maxRaiseTo) return `${verb("go", "goes")} all in!`;
      return t.currentBet === 0 ? `${verb("bet", "bets")} ${fmt(a.to)}.` : `${verb("raise to", "raises to")} ${fmt(a.to)}.`;
  }
}

export default function Poker() {
  const [screen, setScreen] = useState<"setup" | "game" | "over">("setup");
  const [opponents, setOpponents] = useState<(typeof OPPONENTS)[number]>(2);
  const [stack, setStack] = useState<(typeof STACKS)[number]>(1000);
  const [table, setTable] = useState<Table | null>(null);
  const [styles, setStyles] = useState<Style[]>([]);
  const [moods, setMoods] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [raising, setRaising] = useState(false);
  const [raiseTo, setRaiseTo] = useState(0);
  const [record, setRecord] = useState({ handsWon: 0, biggest: 0 });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useGamePhase(screen === "setup");

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clearTimers, []);

  function start(replay = false) {
    sfx.select();
    clearTimers();
    const rng = Math.random;
    const picked = shuffle(STYLES).slice(0, opponents).map((s) => jitterStyle(s, rng));
    const names = ["You", ...picked.map((s) => s.name)];
    const t = newTable(names, stack, randomSeed());
    track("game_start", { game_id: "poker", replay, opponents, chips: stack });
    setStyles(picked); setMoods(picked.map(() => 0)); setTable(t); setRecord({ handsWon: 0, biggest: 0 });
    setRaising(false); setMessage(dealMessage(t)); setScreen("game");
    sfx.flip();
  }

  function dealMessage(t: Table) {
    const dealer = t.seats[t.dealer].name;
    return `Hand ${t.handNo}. ${dealer === "You" ? "You have" : `${dealer} has`} the button.`;
  }

  /** Applies an action for whoever is to act, with sound and the hand-end bookkeeping. */
  function apply(t: Table, a: Action) {
    const text = actionText(t, a);
    const next = act(t, a);
    if (a.type === "raise") sfx.select(); else if (a.type === "fold") sfx.flip(); else sfx.tap();
    setTable(next);
    setMessage(text);
    if (next.phase === "over") endHand(next);
    else if (next.board.length > t.board.length) sfx.flip();
  }

  function endHand(t: Table) {
    const r = t.result!;
    if (r.won[YOU] > 0) {
      sfx.win();
      setRecord((x) => ({ handsWon: x.handsWon + 1, biggest: Math.max(x.biggest, r.won[YOU]) }));
    } else if (r.showdown && r.shown.includes(YOU)) sfx.wrong();
    // A painful loss puts a computer player on tilt for a few hands.
    setMoods((m) => m.map((mood, k) => {
      const seat = t.seats[k + 1];
      const lost = seat.total - r.won[k + 1];
      const hurt = r.showdown && r.shown.includes(k + 1) && lost > (seat.stack + lost) * 0.3;
      return Math.min(1, mood * 0.75 + (hurt ? 0.5 : 0));
    }));
    const gameOver = t.seats[YOU].out || alive(t) < 2;
    if (gameOver) {
      track("game_end", { game_id: "poker", opponents: t.seats.length - 1, chips: stack, result: t.seats[YOU].out ? "lost" : "won", hands: t.handNo });
    }
  }

  function nextHand() {
    if (!table) return;
    clearTimers();
    if (table.seats[YOU].out || alive(table) < 2) { sfx.tap(); setScreen("over"); return; }
    const t = startHand(table);
    const blindsUp = t.bb !== table.bb;
    setTable(t); setRaising(false);
    setMessage(blindsUp ? `Blinds are up: ${t.sb}/${t.bb}. ${dealMessage(t)}` : dealMessage(t));
    sfx.flip();
  }

  // Computer players think for a moment, then act. They decide from what they can see only.
  useEffect(() => {
    if (screen !== "game" || !table || table.phase !== "betting" || table.toAct === null || table.toAct === YOU) return;
    const i = table.toAct;
    const youAreOut = table.seats[YOU].folded || table.seats[YOU].allIn;
    const id = setTimeout(() => {
      const d = decide(viewFor(table, i), styles[i - 1], moods[i - 1] ?? 0, Math.random);
      const wait = Math.max(150, d.thinkMs * (youAreOut ? 0.5 : 1) - 350);
      timers.current.push(setTimeout(() => apply(table, d.action), wait));
    }, 350);
    timers.current.push(id);
    return clearTimers;
    // apply/moods/styles are stable for the life of this table state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, screen]);

  if (screen === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Texas Hold&apos;em</p>
          <p className="mt-1 text-muted">You against the computer. They only see their own cards, so they guess, call, fold and bluff like real players.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <Segmented label="Opponents" options={OPPONENTS} value={opponents} onChange={setOpponents} />
          <div>
            <Segmented label="Starting chips" options={STACKS} value={stack} onChange={setStack} format={fmt} />
            <p className="mt-2 text-sm text-muted">Blinds start at 10/20 and go up every 8 hands.</p>
          </div>
          <details className="rounded-2xl bg-lav-soft px-4 py-3">
            <summary className="font-bold">How to play</summary>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted">
              <li>Everyone gets two private cards. Five shared cards come in three steps: the flop (3), the turn (1) and the river (1).</li>
              <li>Before each step there is a round of betting. Check or call to stay in, raise to put pressure on, or fold to give up the hand.</li>
              <li>Make the best five-card hand from your two cards and the five shared ones. Best hand at the end wins the pot, unless everyone else folds first.</li>
              <li>Hands from best to worst: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card.</li>
              <li>Win every chip at the table to win the game. Run out and you&apos;re out.</li>
            </ol>
          </details>
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Deal me in</button>
      </Enter>
    );
  }

  if (!table) return null;

  if (screen === "over") {
    const won = !table.seats[YOU].out;
    const order = table.seats.map((s, i) => ({ s, i })).sort((a, b) => b.s.stack - a.s.stack);
    return (
      <ResultCard
        icon={won ? <Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" /> : <Coins size={64} strokeWidth={1.5} className="text-muted" aria-hidden="true" />}
        title={won ? "You took every chip!" : "Out of chips"}
        subtitle={`${table.handNo} hands played. You won ${record.handsWon}${record.biggest ? `, biggest pot ${fmt(record.biggest)}` : ""}.`}
        actions={[
          { label: "Play again", onClick: () => start(true) },
          { label: "Change setup", onClick: () => { sfx.tap(); setScreen("setup"); }, icon: <RotateCcw size={18} aria-hidden="true" /> },
        ]}
      >
        <ol className="grid gap-2 text-left">
          {order.map(({ s, i }) => (
            <li key={i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${s.stack > 0 ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
              <PlayerAvatar index={i} size={34} />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{s.name}</span>
                {i !== YOU && <span className="block text-sm text-muted">{styleLabel(styles[i - 1])}</span>}
              </span>
              <span className="font-display text-xl font-extrabold tabular-nums">{fmt(s.stack)}</span>
            </li>
          ))}
        </ol>
      </ResultCard>
    );
  }

  const me = table.seats[YOU];
  const over = table.phase === "over";
  const r = table.result;
  const myTurn = !over && table.toAct === YOU;
  const L = myTurn ? legal(table, YOU) : null;
  const pot = potSize(table);
  const highlight = new Set(r?.showdown ? r.winningCards : []);
  const step = table.bb >= 50 ? 25 : 5;
  const isBet = table.currentBet === 0;

  function openRaise() {
    if (!L) return;
    sfx.tap();
    const pref = isBet ? roundTo(pot * 0.5, step) : L.minRaiseTo;
    setRaiseTo(Math.min(L.maxRaiseTo, Math.max(L.minRaiseTo, pref)));
    setRaising(true);
  }
  function preset(frac: number | "min" | "max") {
    if (!L) return;
    const to = frac === "min" ? L.minRaiseTo : frac === "max" ? L.maxRaiseTo : roundTo(table!.currentBet + (pot + L.toCall) * frac, step);
    setRaiseTo(Math.min(L.maxRaiseTo, Math.max(L.minRaiseTo, to)));
  }
  function you(a: Action) {
    if (!myTurn) return;
    setRaising(false);
    apply(table!, a);
  }

  const resultLines = r ? r.pots.map((p, k) => {
    const names = p.winners.map((w) => table.seats[w].name);
    const who = names.length > 1 ? `${names.join(" and ")} split` : names[0] === "You" ? "You win" : `${names[0]} wins`;
    const what = r.pots.length > 1 ? `${k === 0 ? "the main pot" : "a side pot"} of ${fmt(p.amount)}` : fmt(p.amount);
    if (p.eligible.length === 1 && r.showdown) return `${names[0] === "You" ? "You get" : `${names[0]} gets`} ${fmt(p.amount)} back.`;
    return `${who} ${what}${p.hand ? ` with ${p.hand}` : ""}.`;
  }) : [];
  const youWon = !!r && r.won[YOU] > 0;
  const youLost = !!r && !youWon && me.total > 0;

  return (
    <Enter key="game" className="grid gap-3">
      <p className="text-center text-sm font-bold text-muted">Hand {table.handNo} · Blinds {table.sb}/{table.bb}</p>

      <ul className={`mx-auto grid w-full max-w-3xl gap-2 sm:gap-3 ${["", "grid-cols-1", "grid-cols-2", "grid-cols-3"][table.seats.length - 1]}`} aria-label="Opponents">
        {table.seats.map((s, i) => {
          if (i === YOU) return null;
          const thinking = !over && table.toAct === i;
          const showCards = !!r && r.shown.includes(i);
          const winner = !!r && r.won[i] > 0;
          const status = s.out && !s.total ? "Out" : thinking ? "Thinking" : s.allIn ? "All in" : s.folded ? "Folded" : s.last ?? "";
          return (
            <li key={i} className={`relative rounded-2xl border-2 p-2 text-center transition-colors ${winner ? "border-sun bg-sun-soft" : thinking ? "border-lav-strong bg-lav-soft" : "border-line bg-card"} ${(s.folded || (s.out && !s.total)) && !winner ? "opacity-60" : ""}`}>
              {table.dealer === i && <DealerChip />}
              <div className={`flex items-center gap-2 ${table.seats.length === 2 ? "justify-center" : "flex-col"}`}>
                <PlayerAvatar index={i} size={32} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{s.name}</p>
                  <p className="flex items-center justify-center gap-1 text-xs font-bold tabular-nums text-muted"><Coins size={12} aria-hidden="true" />{fmt(s.stack)}</p>
                </div>
              </div>
              <div className="mt-1.5 flex justify-center gap-1" aria-label={`${s.name}'s cards`}>
                {s.hole.length > 0 && !s.folded
                  ? s.hole.map((c, k) => <PlayingCard key={`${table.handNo}-${k}-${showCards}`} card={showCards ? c : null} size="sm" highlight={showCards && highlight.has(c)} delay={k * 0.05} />)
                  : <div className="h-11" aria-hidden="true" />}
              </div>
              <p className={`mt-1 h-5 truncate text-xs font-bold ${thinking ? "animate-pulse text-lav-text" : "text-muted"}`} aria-live={thinking ? "polite" : undefined}>{status}</p>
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
        {myTurn ? (L!.toCall > 0 ? `${fmt(L!.toCall)} to call. Your move.` : "Your move.") : message}
      </p>

      <div className="grid gap-3 md:grid-cols-2 md:items-stretch">
      <div className={`rounded-[2rem] border-2 p-3 ${youWon ? "border-sun bg-sun-soft" : myTurn ? "border-lav-strong bg-card" : "border-line bg-card"}`}>
        <div className="flex items-center gap-3">
          <div className="relative flex gap-1.5" aria-label="Your cards">
            {table.dealer === YOU && <DealerChip />}
            {me.hole.length > 0
              ? me.hole.map((c, k) => <PlayingCard key={`${table.handNo}-me-${k}`} card={c} size="lg" highlight={highlight.has(c)} dim={me.folded} delay={k * 0.06} />)
              : <p className="py-6 text-sm text-muted">Out of chips</p>}
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 font-display text-xl font-extrabold tabular-nums"><Coins size={18} className="text-lav-text" aria-hidden="true" />{fmt(me.stack)}</p>
            {me.hole.length > 0 && (
              <p className="text-sm text-muted">{me.folded ? "You folded" : describe(me.hole, table.board)}</p>
            )}
            <BetPill amount={me.bet} align="start" />
          </div>
        </div>
      </div>

      {over ? (
        <Enter key={`result-${table.handNo}`} className={`grid gap-3 rounded-[2rem] border-2 p-4 ${youWon ? "border-mint bg-mint-soft" : youLost ? "border-pink bg-pink-soft" : "border-line bg-card"}`}>
          <div role="status" className="grid gap-1 text-center">
            {resultLines.map((line) => <p key={line} className="font-bold">{line}</p>)}
            {!r!.showdown && <p className="text-sm text-muted">{r!.won[YOU] > 0 ? "Everyone else folded. You don't have to show." : "Everyone else folded, so nobody shows their cards."}</p>}
          </div>
          <button type="button" className={button("primary", "xl", "w-full")} onClick={nextHand}>
            {me.out || alive(table) < 2 ? "See results" : "Next hand"}
          </button>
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
            <button type="button" className={button("primary", "lg")} onClick={() => you({ type: "raise", to: raiseTo })}>
              {raiseTo === L.maxRaiseTo ? `All in ${fmt(raiseTo)}` : `${isBet ? "Bet" : "Raise to"} ${fmt(raiseTo)}`}
            </button>
          </div>
        </Enter>
      ) : (
        <div className="grid grid-cols-3 gap-2 md:content-center">
          <button type="button" className={button("ghost", "lg", "!px-2")} disabled={!myTurn || L!.canCheck} onClick={() => you({ type: "fold" })}>Fold</button>
          <button type="button" className={button("mint", "lg", "!px-2")} disabled={!myTurn} onClick={() => you(L!.canCheck ? { type: "check" } : { type: "call" })}>
            {!L ? "Check" : L.canCheck ? "Check" : L.toCall >= me.stack ? "All in" : `Call ${fmt(L.toCall)}`}
          </button>
          <button type="button" className={button("primary", "lg", "!px-2")} disabled={!myTurn || !L!.canRaise} onClick={openRaise}>{isBet ? "Bet" : "Raise"}</button>
        </div>
      )}
      </div>
    </Enter>
  );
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
