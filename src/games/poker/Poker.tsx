"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Coins, RotateCcw, Trophy } from "lucide-react";
import Enter from "@/components/game/Enter";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { randomSeed } from "@/lib/prng";
import { shuffle } from "@/lib/random";
import { button, panel } from "@/lib/ui";
import { decide, jitterStyle, STYLES, type Style } from "./bot";
import { act, alive, newTable, startHand, viewFor, type Action, type Table } from "./engine";
import Online from "./Online";
import { cleanCode } from "./rooms";
import TableView from "./TableView";
import Standings from "./Standings";
import { actionText, dealMessage, fmt, namesFor, STACKS, styleLabel } from "./text";

const MODES = ["Vs computer", "With friends"] as const;
type Mode = (typeof MODES)[number];
const OPPONENTS = [1, 2, 3, 4, 5, 6, 7] as const;
const YOU = 0;

export default function Poker() {
  const room = cleanCode(useSearchParams().get("room") ?? "");
  const [mode, setMode] = useState<Mode>(room ? "With friends" : "Vs computer");
  const [online, setOnline] = useState(false);
  const [screen, setScreen] = useState<"setup" | "game" | "over">("setup");
  const [opponents, setOpponents] = useState<(typeof OPPONENTS)[number]>(2);
  const [stack, setStack] = useState<(typeof STACKS)[number]>(1000);
  const [table, setTable] = useState<Table | null>(null);
  const [styles, setStyles] = useState<Style[]>([]);
  const [moods, setMoods] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [record, setRecord] = useState({ handsWon: 0, biggest: 0 });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useGamePhase(screen === "setup" && !online);

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clearTimers, []);

  function start(replay = false) {
    sfx.select();
    clearTimers();
    const picked = shuffle(STYLES).slice(0, opponents).map((s) => jitterStyle(s, Math.random));
    const t = newTable(["You", ...picked.map((s) => s.name)], stack, randomSeed());
    track("game_start", { game_id: "poker", mode: "computer", replay, opponents, chips: stack });
    setStyles(picked); setMoods(picked.map(() => 0)); setTable(t); setRecord({ handsWon: 0, biggest: 0 });
    setMessage(dealMessage(t, namesFor(t, YOU))); setScreen("game");
    sfx.flip();
  }

  /** Applies an action for whoever is to act, with sound and the hand-end bookkeeping. */
  function apply(t: Table, a: Action) {
    const text = actionText(t, a, namesFor(t, YOU));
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
    if (t.seats[YOU].out || alive(t) < 2) {
      track("game_end", { game_id: "poker", mode: "computer", opponents: t.seats.length - 1, chips: stack, result: t.seats[YOU].out ? "lost" : "won", hands: t.handNo });
    }
  }

  function nextHand() {
    if (!table) return;
    clearTimers();
    if (table.seats[YOU].out || alive(table) < 2) { sfx.tap(); setScreen("over"); return; }
    const t = startHand(table);
    setTable(t);
    setMessage(dealMessage(t, namesFor(t, YOU), table.bb));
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

  if (online) return <Online initialCode={room} onExit={() => setOnline(false)} />;

  if (screen === "setup") {
    const friends = mode === "With friends";
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Texas Hold&apos;em</p>
          <p className="mt-1 text-muted">
            {friends
              ? "Up to 8 players, each on their own phone. Join with a code, and fill empty seats with computer players if you like."
              : "You against the computer. They only see their own cards, so they guess, call, fold and bluff like real players."}
          </p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <Segmented label="Play" options={MODES} value={mode} onChange={setMode} />
          {!friends && (
            <>
              <Segmented label="Opponents" options={OPPONENTS} value={opponents} onChange={setOpponents} />
              <div>
                <Segmented label="Starting chips" options={STACKS} value={stack} onChange={setStack} format={fmt} />
                <p className="mt-2 text-sm text-muted">Blinds start at 10/20 and go up every 8 hands.</p>
              </div>
            </>
          )}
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
        {friends
          ? <button type="button" className={button("primary", "xl", "w-full")} onClick={() => { sfx.select(); setOnline(true); }}>Continue</button>
          : <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Deal me in</button>}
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
        <Standings rows={order.map(({ s, i }) => ({ seat: i, name: i === YOU ? "You" : s.name, stack: s.stack, note: i === YOU ? undefined : styleLabel(styles[i - 1]) }))} />
      </ResultCard>
    );
  }

  const names = namesFor(table, YOU);
  return (
    <Enter key="game">
      <TableView
        table={table} me={YOU} names={names} message={message}
        onAction={(a) => apply(table, a)}
        next={{ label: table.seats[YOU].out || alive(table) < 2 ? "See results" : "Next hand", onClick: nextHand }}
      />
    </Enter>
  );
}
