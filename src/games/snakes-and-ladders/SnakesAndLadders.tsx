"use client";
import { useEffect, useState } from "react";
import { Dices, RotateCcw, Trophy } from "lucide-react";
import Die from "@/components/game/Die";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import PlayerSetup, { cleanNames } from "@/components/game/PlayerSetup";
import ResultCard from "@/components/game/ResultCard";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { randInt } from "@/lib/random";
import { button, panel } from "@/lib/ui";
import { Grid, Numbers, Overlay, TOKEN_COLORS, centre } from "./Board";
import { applyRoll, newGame, type GameState, type Outcome, type Rules } from "./engine";
import { useGamePhase } from "@/lib/gamePhase";

/** One beat of the roll animation. */
type Step =
  | { kind: "reveal"; ms: number }
  | { kind: "walk" | "jump"; square: number; ms: number }
  | { kind: "commit"; ms: number };
interface Anim { steps: Step[]; idx: number; roll: number; player: number; outcome: Outcome }

const OFFSETS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-2.4, 0], [2.4, 0]],
  3: [[-2.4, -2.2], [2.4, -2.2], [0, 2.4]],
  4: [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]],
};

function Switch({ label, help, on, onChange }: { label: string; help: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-semibold">{label}</p>
        <p className="text-sm text-muted">{help}</p>
      </div>
      <button
        type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? "bg-lav-strong" : "bg-line"}`}
      >
        <span className={`absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform ${on ? "translate-x-6" : ""}`} />
      </button>
    </div>
  );
}

export default function SnakesAndLadders() {
  const [names, setNames] = useState(["Player 1", "Player 2"]);
  const [rules, setRules] = useState<Rules>({ exactFinish: true, sixAgain: true });
  const [screen, setScreen] = useState<"setup" | "game">("setup");
  const [players, setPlayers] = useState<string[]>([]);
  const [game, setGame] = useState<GameState>(() => newGame(2, { exactFinish: true, sixAgain: true }));
  const [display, setDisplay] = useState<number[]>([0, 0]); // where tokens are drawn (moves step by step)
  const [anim, setAnim] = useState<Anim | null>(null);
  const [face, setFace] = useState<number | null>(null);
  const [rollKey, setRollKey] = useState(0);
  const [moveMs, setMoveMs] = useState(190);
  const [message, setMessage] = useState("");
  useGamePhase(screen === "setup");

  function start(replay = false) {
    sfx.select();
    const list = cleanNames(names);
    track("game_start", { game_id: "snakes-and-ladders", replay, players: list.length, exact_finish: rules.exactFinish, six_again: rules.sixAgain });
    setPlayers(list); setGame(newGame(list.length, rules)); setDisplay(Array(list.length).fill(0));
    setAnim(null); setFace(null); setRollKey(0); setMessage(""); setScreen("game");
  }

  function roll() {
    if (anim || game.winner !== null) return;
    const r = randInt(6) + 1;
    const outcome = applyRoll(game, r);
    const { move } = outcome;
    const steps: Step[] = [
      { kind: "reveal", ms: 850 },
      ...move.path.map((square): Step => ({ kind: "walk", square, ms: 190 })),
      ...(move.final !== move.landed ? [{ kind: "jump", square: move.final, ms: 520 } as Step] : []),
      { kind: "commit", ms: 450 },
    ];
    // The die starts tumbling towards the number it will show; the token moves once it has landed.
    setMessage(""); setFace(r); setRollKey((k) => k + 1); sfx.flip();
    setAnim({ steps, idx: 0, roll: r, player: game.turn, outcome });
  }

  // Plays the animation one beat at a time, then commits the result to the game state.
  useEffect(() => {
    if (!anim) return;
    const step = anim.steps[anim.idx];
    if (!step) return;
    const id = window.setTimeout(() => {
      const { outcome, player } = anim;
      if (step.kind === "reveal") {
        sfx.tap();
      } else if (step.kind === "walk" || step.kind === "jump") {
        setMoveMs(step.kind === "jump" ? 520 : 190);
        setDisplay((d) => d.map((p, i) => (i === player ? step.square : p)));
        if (step.kind === "walk") sfx.tap(); else (outcome.move.kind === "ladder" ? sfx.correct : sfx.wrong)();
      } else {
        const who = players[player];
        const { move, state } = outcome;
        const text =
          move.kind === "win" ? `${who} reaches 100!`
          : move.kind === "ladder" ? `Ladder! ${who} climbs from ${move.landed} to ${move.final}.`
          : move.kind === "snake" ? `Snake! ${who} slides from ${move.landed} down to ${move.final}.`
          : move.kind === "blocked" ? `${who} needs an exact roll to finish.`
          : move.kind === "lost-turn" ? `Three sixes in a row. ${who} loses the turn.`
          : `${who} moves to ${move.final}.`;
        setMessage(outcome.again && move.kind !== "win" ? `${text} A six: roll again!` : text);
        setGame(state);
        if (move.kind === "lost-turn") sfx.wrong();
        if (state.winner !== null) {
          sfx.win();
          track("game_end", {
            game_id: "snakes-and-ladders", players: state.players, winner: state.winner + 1,
            rolls: state.rolls.reduce((a, b) => a + b, 0), exact_finish: state.rules.exactFinish, six_again: state.rules.sixAgain,
          });
        }
        setAnim(null);
        return;
      }
      setAnim((a) => (a ? { ...a, idx: a.idx + 1 } : a));
    }, step.ms);
    return () => window.clearTimeout(id);
  }, [anim, players]);

  if (screen === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Race to 100.</p>
          <p className="mt-1 text-muted">Climb the ladders, dodge the snakes, and be first to the top.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <PlayerSetup names={names} onChange={setNames} min={2} max={4} />
          <Switch
            label="Exact roll to finish" help="You must roll exactly what you need to land on 100. Off: any big roll wins."
            on={rules.exactFinish} onChange={(v) => setRules({ ...rules, exactFinish: v })}
          />
          <Switch
            label="Roll again on a 6" help="A six gives another roll. Three sixes in a row lose the turn."
            on={rules.sixAgain} onChange={(v) => setRules({ ...rules, sixAgain: v })}
          />
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Start the race</button>
      </Enter>
    );
  }

  const over = game.winner !== null && !anim;

  if (over) {
    const order = players.map((name, i) => ({ name, i, square: game.positions[i], rolls: game.rolls[i] })).sort((a, b) => b.square - a.square);
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={`${players[game.winner!]} wins!`}
        subtitle={`Reached 100 in ${game.rolls[game.winner!]} rolls.`}
        actions={[
          { label: "Play again", onClick: () => start(true) },
          { label: "Change setup", onClick: () => { sfx.tap(); setScreen("setup"); }, icon: <RotateCcw size={18} aria-hidden="true" /> },
        ]}
      >
        <ol className="grid gap-2 text-left">
          {order.map((p) => (
            <li key={p.i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${p.i === game.winner ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
              <PlayerAvatar index={p.i} size={34} />
              <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
              <span className="text-sm text-muted">{p.i === game.winner ? "Finished" : `Square ${p.square}`} · {p.rolls} rolls</span>
            </li>
          ))}
        </ol>
      </ResultCard>
    );
  }
  const busy = anim !== null;
  const current = game.turn;
  // Tokens that share a square are spread out so all of them stay visible.
  const tokens = display.map((sq, i) => {
    if (sq === 0) return null;
    const mates = display.map((s, j) => (s === sq ? j : -1)).filter((j) => j >= 0);
    const [dx, dy] = OFFSETS[mates.length][mates.indexOf(i)];
    const c = centre(sq);
    return { i, left: c.x + dx, top: c.y + dy };
  });

  return (
    <Enter key="game" className="grid gap-4">
      <div
        className="relative mx-auto aspect-square overflow-hidden rounded-3xl border-2 border-line shadow-[0_6px_0_0_var(--line)]" data-sfx="off"
        style={{ width: "min(100%, 42rem, calc(100dvh - 27rem))", minWidth: "min(100%, 20rem)" }}
      >
        <Grid />
        <Overlay />
        <Numbers />
        {tokens.map((t) => t && (
          <div
            key={t.i} aria-hidden="true"
            className={`absolute grid aspect-square w-[5%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-night text-[clamp(6px,1.9vw,9px)] font-extrabold text-night ${t.i === current ? "ring-2 ring-ink ring-offset-1 ring-offset-transparent" : ""}`}
            style={{ left: `${t.left}%`, top: `${t.top}%`, background: TOKEN_COLORS[t.i], transition: `left ${moveMs}ms ease-out, top ${moveMs}ms ease-out` }}
          >
            {t.i + 1}
          </div>
        ))}
      </div>

      <ul className="mx-auto grid w-full max-w-2xl grid-cols-2 gap-2 sm:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]" style={{ "--n": players.length } as React.CSSProperties} aria-label="Players">
        {players.map((name, i) => (
          <li key={i} className={`flex items-center gap-2 rounded-2xl border-2 px-2.5 py-2 ${i === current ? "border-lav-strong bg-lav-soft" : "border-line bg-card"}`}>
            <PlayerAvatar index={i} size={30} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold leading-tight">{name}</span>
              <span className="block text-xs text-muted">{game.positions[i] === 0 ? "Start" : `Square ${game.positions[i]}`}</span>
            </span>
            <span className="size-3 shrink-0 rounded-full border border-night" style={{ background: TOKEN_COLORS[i] }} aria-hidden="true" />
          </li>
        ))}
      </ul>

        <div className="grid gap-3">
          <p className="min-h-6 text-center font-semibold" aria-live="polite">
            {message || `${players[current]}, roll the die.`}
          </p>
          <div className="flex items-center gap-4">
            <Die value={face} rollKey={rollKey} size={84} durationMs={750} />
            <button type="button" className={button("primary", "xl", "flex-1")} disabled={busy} onClick={roll}>
              <Dices size={22} aria-hidden="true" /> {busy ? "Rolling…" : `Roll, ${players[current]}`}
            </button>
          </div>
        </div>
    </Enter>
  );
}
