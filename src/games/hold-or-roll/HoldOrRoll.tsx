"use client";
import { useEffect, useRef, useState } from "react";
import { Dices, Hand, RotateCcw, Trophy } from "lucide-react";
import Die from "@/components/game/Die";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import PlayerSetup, { cleanNames } from "@/components/game/PlayerSetup";
import ProgressBar from "@/components/game/ProgressBar";
import Segmented from "@/components/game/Segmented";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { randInt } from "@/lib/random";
import { button, panel } from "@/lib/ui";
import { TARGETS, hold, newGame, roll, type State } from "./engine";

const ROLL_MS = 600;

export default function HoldOrRoll() {
  const [names, setNames] = useState(["Player 1", "Player 2"]);
  const [target, setTarget] = useState<number>(50);
  const [screen, setScreen] = useState<"setup" | "game">("setup");
  const [players, setPlayers] = useState<string[]>([]);
  const [game, setGame] = useState<State>(() => newGame(2, 50));
  const [rolling, setRolling] = useState(false);
  const [face, setFace] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function start(replay = false) {
    sfx.select();
    clearTimeout(timer.current);
    const list = cleanNames(names);
    track("game_start", { game_id: "hold-or-roll", replay, players: list.length, target });
    setPlayers(list); setGame(newGame(list.length, target)); setRolling(false); setFace(null); setMessage(""); setScreen("game");
  }

  function doRoll() {
    if (rolling || game.winner !== null) return;
    const die = randInt(6) + 1;
    const who = players[game.turn];
    const lost = game.turnTotal;
    const out = roll(game, die);
    setRolling(true); setMessage(""); sfx.flip();
    timer.current = setTimeout(() => {
      setRolling(false); setFace(die); setGame(out.state);
      if (out.event === "pig") {
        sfx.wrong();
        setMessage(lost > 0 ? `${who} rolled a 1 and loses ${lost} points.` : `${who} rolled a 1. Turn over.`);
      } else if (out.event === "win") {
        sfx.win();
        setMessage(`${who} rolled a ${die} and reaches ${game.target}!`);
        track("game_end", { game_id: "hold-or-roll", players: game.players, target: game.target, winner: out.state.winner! + 1, rolls: out.state.rolls.reduce((a, b) => a + b, 0) });
      } else {
        sfx.tap();
        setMessage(`${who} rolled a ${die}.`);
      }
    }, ROLL_MS);
  }

  function doHold() {
    if (rolling || game.winner !== null || game.turnTotal === 0) return;
    sfx.correct();
    setMessage(`${players[game.turn]} banks ${game.turnTotal} points.`);
    setGame(hold(game));
  }

  if (screen === "setup") {
    return (
      <Enter key="setup" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Hold or roll?</p>
          <p className="mt-1 text-muted">Keep rolling to build your points, but a 1 wipes them out. Bank them before it does.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <PlayerSetup names={names} onChange={setNames} min={2} max={4} />
          <div>
            <Segmented label="Race to" options={TARGETS} value={target as (typeof TARGETS)[number]} onChange={setTarget} format={(n) => `${n} points`} />
            <p className="mt-2 text-sm text-muted">{target === 50 ? "A quick game." : "The full-length game."}</p>
          </div>
          <details className="rounded-2xl bg-lav-soft px-4 py-3">
            <summary className="font-bold">How to play</summary>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted">
              <li>On your turn, roll the die as many times as you like. Every roll adds to your turn total.</li>
              <li>Roll a 1 and you lose the turn total, and your turn ends.</li>
              <li>Tap Hold to bank the turn total into your score and pass the turn.</li>
              <li>First to reach the target wins.</li>
            </ol>
          </details>
        </div>
        <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Start</button>
      </Enter>
    );
  }

  const over = game.winner !== null && !rolling;
  const current = game.turn;

  return (
    <Enter key="game" className="grid gap-4">
      <ul className="grid grid-cols-2 gap-2" aria-label="Scores">
        {players.map((name, i) => {
          const active = i === current && !over;
          return (
            <li key={i} className={`rounded-2xl border-2 p-2.5 ${active ? "border-lav-strong bg-lav-soft" : "border-line bg-card"}`}>
              <div className="flex items-center gap-2">
                <PlayerAvatar index={i} size={30} />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{name}</span>
                <span className="font-display text-xl font-extrabold tabular-nums">{game.scores[i]}</span>
              </div>
              <ProgressBar value={game.scores[i] / game.target} label={`${name}: ${game.scores[i]} of ${game.target}`} className="mt-2 !h-2.5" />
              <p className="mt-1.5 h-4 text-xs font-bold text-lav-text">{active && game.turnTotal > 0 ? `+${game.turnTotal} at risk` : ""}</p>
            </li>
          );
        })}
      </ul>

      {over ? (
        <div className={`${panel} grid gap-4 text-center`}>
          <Trophy size={48} strokeWidth={1.5} className="mx-auto text-sun" fill="currentColor" aria-hidden="true" />
          <div>
            <p className="font-display text-3xl font-extrabold">{players[game.winner!]} wins!</p>
            <p className="mt-1 text-muted">with {game.scores[game.winner!]} points in {game.rolls[game.winner!]} rolls.</p>
          </div>
          <div className="grid gap-3">
            <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start(true)}>Play again</button>
            <button type="button" className={button("ghost", "md", "w-full")} onClick={() => { sfx.tap(); setScreen("setup"); }}>
              <RotateCcw size={18} aria-hidden="true" /> Change setup
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className={`${panel} flex items-center justify-around gap-4 !p-4`}>
            <Die value={face} rolling={rolling} size={104} />
            <div className="text-center">
              <p className="text-sm font-bold text-muted">Turn total</p>
              <p className="font-display text-6xl font-extrabold tabular-nums" aria-live="polite">{game.turnTotal}</p>
              <p className="text-sm text-muted">{players[current]}</p>
            </div>
          </div>
          <p className="min-h-6 text-center font-semibold" aria-live="polite">{message || `${players[current]}, roll or hold?`}</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className={button("primary", "xl")} disabled={rolling} onClick={doRoll}>
              <Dices size={22} aria-hidden="true" /> Roll
            </button>
            <button type="button" className={button("ghost", "xl")} disabled={rolling || game.turnTotal === 0} onClick={doHold}>
              <Hand size={22} aria-hidden="true" /> Hold
            </button>
          </div>
        </>
      )}
    </Enter>
  );
}
