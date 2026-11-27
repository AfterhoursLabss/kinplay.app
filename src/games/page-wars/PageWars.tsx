"use client";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, LayoutGrid, Play, RotateCcw, Star } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerSetup, { cleanNames } from "@/components/game/PlayerSetup";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import OnlineButton from "@/components/online/OnlineButton";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { randomSeed } from "@/lib/prng";
import { button, panel } from "@/lib/ui";
import { pickTarget, type AiLevel } from "./ai";
import Book, { type Stats } from "./Book";
import { CREW } from "./crew";
import { chooseTarget, flip, newGame, STAGES, type GameState, type HouseRules, type Side } from "./engine";
import { ClosedBook, Desk, Switch, describe, hand } from "./parts";
import PlayOnline from "./PlayOnline";
import Sheet from "./Sheet";

const MODES = ["Pass & play", "Vs computer"] as const;
type Mode = (typeof MODES)[number];
const SIDES = ["Coin toss", "Player 1 is Odd", "Player 1 is Even"] as const;
const LEVELS: readonly AiLevel[] = ["Easy", "Normal"];
const SAVE_KEY = "page-wars-game";
const STATS_KEY = "page-wars-stats";

interface Saved { game: GameState; names: Record<Side, string>; ai: Side | null; level: AiLevel; fast: boolean }

/* Local storage, read through useSyncExternalStore so server and first client render agree. */
const listeners = new Set<() => void>();
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string | null) => {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch {}
  listeners.forEach((l) => l());
};
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
function useStored(key: string) { return useSyncExternalStore(subscribe, () => read(key), () => null); }

export default function PageWars() {
  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  const [screen, setScreen] = useState<"cover" | "setup" | "game">("cover");
  const [names, setNames] = useState(["Player 1", "Player 2"]);
  const [mode, setMode] = useState<Mode>("Pass & play");
  const [level, setLevel] = useState<AiLevel>("Normal");
  const [sides, setSides] = useState<(typeof SIDES)[number]>("Coin toss");
  const [rules, setRules] = useState<HouseRules>({ quick: false, bonusTurn: false });
  const [fast, setFast] = useState(false);
  const [showRules, setShowRules] = useState(false);

  // The game on screen, and the one waiting for the book to land.
  const [s, setS] = useState<Saved | null>(null);
  const [pending, setPending] = useState<GameState | null>(null);
  const [flipKey, setFlipKey] = useState(0);
  const [message, setMessage] = useState("");
  const [shot, setShot] = useState<number | null>(null);
  const [tab, setTab] = useState<Side>("odd");
  const savedRaw = useStored(SAVE_KEY);
  const statsRaw = useStored(STATS_KEY);
  const stats: Stats = useMemo(() => (statsRaw ? JSON.parse(statsRaw) : { played: 0, odd: 0, even: 0, fastest: null }), [statsRaw]);
  const router = useRouter();
  useGamePhase(screen !== "game" && !online && !invite);

  const g = s?.game ?? null;
  const busy = pending !== null;
  const aiTurn = !!g && !!s && s.ai === g.turn;

  // Keep an unfinished game in local storage so a refresh doesn't lose it.
  useEffect(() => {
    if (!s) return;
    write(SAVE_KEY, s.game.phase === "game-over" ? null : JSON.stringify(s));
  }, [s]);

  function begin(replay = false) {
    sfx.select();
    const list = cleanNames(names).slice(0, 2);
    const ai = mode === "Vs computer";
    const p1 = list[0], p2 = ai ? "Computer" : list[1] ?? "Player 2";
    const p1Odd = sides === "Coin toss" ? Math.random() < 0.5 : sides === "Player 1 is Odd";
    const n: Record<Side, string> = p1Odd ? { odd: p1, even: p2 } : { odd: p2, even: p1 };
    const game = newGame(randomSeed(), rules, "odd");
    setS({ game, names: n, ai: ai ? (p1Odd ? "even" : "odd") : null, level, fast });
    setPending(null); setShot(null); setTab("odd");
    setMessage(`${sides === "Coin toss" ? "Coin toss! " : ""}${n.odd} is Odd and ${n.even} is Even. ${n.odd} flips first.`);
    track("game_start", { game_id: "page-wars", replay, mode: ai ? "computer" : "local", ai_level: ai ? level : undefined, quick: rules.quick, bonus_turn: rules.bonusTurn });
    setScreen("game");
  }

  function resume() {
    if (!savedRaw) return;
    sfx.select();
    const saved = JSON.parse(savedRaw) as Saved;
    setS(saved); setPending(null); setShot(null); setTab(saved.game.turn);
    setMessage(`Welcome back. ${saved.names[saved.game.turn]}'s turn.`);
    setScreen("game");
  }

  const flipNow = useCallback(() => {
    if (!s || busy || s.game.phase !== "idle") return;
    const next = flip(s.game);
    setPending(next);
    setShot(null);
    setFlipKey((k) => k + 1);
    sfx.riffle(s.fast ? 0.5 : 1.2);
  }, [s, busy]);

  /** The book has landed: show what the page did. */
  const settle = useCallback(() => {
    if (!s || !pending) return;
    const r = pending.log[pending.log.length - 1];
    setS({ ...s, game: pending });
    setPending(null);
    setMessage(describe(r, s.names));
    if (r.kind === "build" || r.kind === "armed") sfx.pencil();
    else if (r.kind === "shoot") { sfx.go(); setTab(r.side === "odd" ? "even" : "odd"); }
    else sfx.tap();
    if (r.kind !== "shoot") setTab(pending.turn);
  }, [s, pending]);

  const target = useCallback((digit: number) => {
    if (!s || s.game.phase !== "choosing-target") return;
    const next = chooseTarget(s.game, digit);
    const r = next.log[next.log.length - 1];
    setS({ ...s, game: next });
    setShot(digit);
    setMessage(describe(r, s.names));
    sfx.pew();
    setTimeout(() => sfx.scribble(), 250);
    if (next.phase === "game-over") {
      const w = next.winner!;
      setTimeout(() => sfx.bell(), 900);
      // The fastest win only counts people, not the computer.
      const fastest = s.ai === w ? stats.fastest : Math.min(stats.fastest ?? Infinity, next.flips);
      write(STATS_KEY, JSON.stringify({ played: stats.played + 1, odd: stats.odd + (w === "odd" ? 1 : 0), even: stats.even + (w === "even" ? 1 : 0), fastest }));
      track("game_end", { game_id: "page-wars", mode: s.ai ? "computer" : "local", winner_side: w, winner_type: s.ai ? (s.ai === w ? "computer" : "human") : "player", flips: next.flips, quick: next.options.quick });
    } else setTimeout(() => setTab(next.turn), 1100);
  }, [s, stats]);

  // The computer flips by itself, and picks its own targets.
  useEffect(() => {
    if (screen !== "game" || !s || !aiTurn || busy) return;
    if (s.game.phase === "idle") { const id = setTimeout(flipNow, s.fast ? 500 : 950); return () => clearTimeout(id); }
    if (s.game.phase === "choosing-target") {
      const id = setTimeout(() => target(pickTarget(s.game, s.level, Math.random)), s.fast ? 500 : 1100);
      return () => clearTimeout(id);
    }
  }, [screen, s, aiTurn, busy, flipNow, target]);

  // Space or Enter flips the book (unless a button or field has focus).
  useEffect(() => {
    if (screen !== "game") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === "BUTTON" || el.tagName === "INPUT" || el.tagName === "A" || el.isContentEditable)) return;
      e.preventDefault();
      if (!aiTurn) flipNow();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, aiTurn, flipNow]);

  if (online || invite) return <PlayOnline initialCode={invite} onExit={() => { setOnline(false); clearInvite(); }} />;

  if (screen === "cover") {
    return (
      <Desk>
        <Enter key="cover" className="grid gap-6 py-4">
          <ClosedBook />
          <div className={`text-center ${hand}`}>
            <p className="text-3xl font-bold">Flip. Draw. Fire.</p>
            <p className="mx-auto mt-1 max-w-md text-lg">The notebook game from the last bench. Flip the book, read the last digit, draw your characters, arm them and take theirs down.</p>
          </div>
          <div className="mx-auto grid w-full max-w-sm gap-3">
            {savedRaw && <button type="button" className={button("mint", "lg", "w-full")} onClick={resume}><Play size={18} aria-hidden="true" /> Continue the last game</button>}
            <button type="button" className={button("primary", "xl", "w-full")} onClick={() => { sfx.select(); setScreen("setup"); }}>Play</button>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className={button("ghost", "md")} onClick={() => { sfx.tap(); setShowRules(false); setScreen("setup"); }}>House rules</button>
              <button type="button" className={button("ghost", "md")} onClick={() => { sfx.tap(); setShowRules((v) => !v); }} aria-expanded={showRules}><BookOpen size={18} aria-hidden="true" /> How to play</button>
            </div>
            <OnlineButton onClick={() => setOnline(true)} />
            <Link href="/#games" className={button("ghost", "md", "w-full")}><LayoutGrid size={18} aria-hidden="true" /> All games</Link>
          </div>
          {showRules && (
            <Enter key="rules" className={`${panel} mx-auto max-w-lg ${hand} text-lg`}>
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>Odd owns 1 3 5 7 9, Even owns 0 2 4 6 8. One character per digit.</li>
                <li>Flip the book. The circled page counts; only its last digit matters.</li>
                <li>Your digit: that character gets its next part. Head, face, body, hands, legs, then a gun.</li>
                <li>Their digit: your turn is wasted.</li>
                <li>An armed character fires every time its digit comes up. You pick which of theirs to take down.</li>
                <li>Dead is dead. Take down all of theirs to win.</li>
              </ol>
            </Enter>
          )}
        </Enter>
      </Desk>
    );
  }

  if (screen === "setup" || !s || !g) {
    const ai = mode === "Vs computer";
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Choose your bench</p>
          <p className="mt-1 text-muted">Two players on this phone, or you against the computer.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <Segmented label="Mode" options={MODES} value={mode} onChange={setMode} />
          {ai && <Segmented label="Computer" options={LEVELS} value={level} onChange={setLevel} />}
          <PlayerSetup key={mode} names={ai ? names.slice(0, 1) : names} onChange={(n) => setNames(ai ? [n[0], names[1]] : n)} min={ai ? 1 : 2} max={ai ? 1 : 2} />
          <Segmented label="Who is Odd?" options={SIDES} value={sides} onChange={setSides} />
          <div className="grid gap-4">
            <p className="font-display text-lg font-bold">House rules</p>
            <Switch label="Quick game" help="3 characters each (Odd 1 3 5, Even 0 2 4). Other digits waste the turn." on={rules.quick} onChange={(v) => setRules({ ...rules, quick: v })} />
            <Switch label="Bonus turn" help="Land on your own digit and flip again." on={rules.bonusTurn} onChange={(v) => setRules({ ...rules, bonusTurn: v })} />
            <Switch label="Fast mode" help="Shorter page flips and animations." on={fast} onChange={setFast} />
          </div>
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => begin()}>Open the book</button>
          <button type="button" className={button("ghost", "md", "w-full")} onClick={() => { sfx.tap(); setScreen("cover"); }}>Back to the cover</button>
        </div>
      </Enter>
    );
  }

  const over = g.phase === "game-over";
  const targeting = g.phase === "choosing-target" && !aiTurn && !busy;
  const shooter = g.turn;
  const chars = (side: Side) => g.characters.filter((c) => c.owner === side);
  const sheet = (side: Side) => (
    <Sheet
      side={side} name={s.names[side]} characters={chars(side)} active={!over && g.turn === side}
      targeting={targeting && side !== shooter} onTarget={target} shot={shot !== null && chars(side).some((c) => c.digit === shot) ? shot : null}
      winner={over && g.winner === side}
    />
  );

  if (over) {
    const w = g.winner!;
    const loser = w === "odd" ? "even" : "odd";
    return (
      <Desk>
        <ResultCard
          icon={<Star size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
          title={`${s.names[w]} wins!`}
          subtitle={`All of ${s.names[loser]}'s characters are down after ${g.flips} flips.`}
          actions={[
            { label: "Rematch", onClick: () => begin(true) },
            { label: "Change rules", onClick: () => { sfx.tap(); setScreen("setup"); }, icon: <RotateCcw size={18} aria-hidden="true" /> },
            { label: "All games", onClick: () => router.push("/#games"), icon: <LayoutGrid size={18} aria-hidden="true" /> },
          ]}
        >
          {sheet(w)}
        </ResultCard>
      </Desk>
    );
  }

  const turnName = s.names[g.turn];
  const log = g.log.slice(-10).reverse();
  return (
    <Desk>
      <div className="grid gap-4">
        <p className={`text-center text-xl font-bold ${hand}`} aria-hidden="true">
          {busy ? "Flipping…" : targeting ? `${turnName}, pick a target!` : aiTurn ? "The computer is flipping…" : `${turnName}'s turn (${g.turn === "odd" ? "Odd" : "Even"})`}
        </p>
        <Book page={(pending ?? g).page} flipKey={flipKey} fast={s.fast} stats={stats} onSettled={settle} onFlipRequest={flipNow} disabled={busy || aiTurn || g.phase !== "idle"} />
        <div className={`mx-auto mt-6 w-full max-w-xl rounded-sm bg-sun-soft px-4 py-2 text-center text-lg leading-snug shadow-[0_6px_12px_-8px_rgba(41,38,56,0.5)] ${hand}`} aria-live="polite">
          {busy ? "…" : message}
        </div>
        <button type="button" className={button("primary", "xl", "mx-auto w-full max-w-xs")} disabled={busy || aiTurn || g.phase !== "idle"} onClick={flipNow}>
          Flip!
        </button>
        <p className="-mt-2 hidden text-center text-sm text-muted [@media(pointer:fine)]:block">Space or Enter flips too. Tap the book on a phone.</p>

        {/* Phones: one sheet at a time, as tabs. Wider screens: both side by side. */}
        <div role="tablist" aria-label="Sheets" className="grid grid-cols-2 gap-2 lg:hidden">
          {(["odd", "even"] as Side[]).map((side) => (
            <button key={side} type="button" role="tab" aria-selected={tab === side} onClick={() => setTab(side)}
              className={`btn-3d min-h-11 rounded-2xl border-2 font-bold [--depth:3px] ${tab === side ? "border-ink bg-ink text-cream [--edge:var(--muted)]" : "border-line bg-card [--edge:var(--line)]"}`}>
              {s.names[side]} ({side === "odd" ? "Odd" : "Even"}){g.turn === side ? " ·" : ""}
            </button>
          ))}
        </div>
        <div className="lg:hidden">{sheet(tab)}</div>
        <div className="hidden gap-4 lg:grid lg:grid-cols-2">{sheet("odd")}{sheet("even")}</div>

        {log.length > 0 && (
          <details className={`mx-auto w-full max-w-sm rotate-1 rounded-sm bg-mint-soft px-4 py-2 shadow-[0_6px_12px_-8px_rgba(41,38,56,0.5)] ${hand}`}>
            <summary className="font-bold">Last {log.length} flips</summary>
            <ol className="mt-1 space-y-0.5 text-sm">
              {log.map((r, i) => (
                <li key={g.log.length - i}>
                  p.{r.page}, {r.digit}: {r.kind === "wasted" || r.kind === "dead-character" ? "wasted" : r.kind === "build" ? `${CREW[r.digit].name} ${STAGES[r.newStage].toLowerCase()}` : r.kind === "armed" ? `${CREW[r.digit].name} armed` : r.target !== undefined ? `${CREW[r.digit].name} shot ${CREW[r.target].name}` : `${CREW[r.digit].name} fires`}
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
    </Desk>
  );
}
