"use client";
import { useEffect, useState } from "react";
import { Bot, ChevronLeft, Users } from "lucide-react";
import Enter from "@/components/game/Enter";
import Segmented from "@/components/game/Segmented";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { LEVELS, type Level } from "@/lib/levels";
import { randInt } from "@/lib/random";
import { button, panel } from "@/lib/ui";
import { BOT_BINGO_MS, bingo, botNumber, call, canBingo, lettersCut, newGame, randomGrid, setupFor, strike, type GameState, type Grid } from "./engine";
import { Arrange, Result, Table, WhoStarts, type Player } from "./parts";
import PlayOnline from "./PlayOnline";

const { size: SIZE, word: WORD } = setupFor(2);
const ME = 0, BOT = 1;
const FIRST_MS = 2200, BOT_CALL_MS = 1400, BOT_STRIKE_MS = 900;
const LEVEL_HELP: Record<Level, string> = {
  Easy: "Calls numbers at random and is slow to press BINGO.",
  Medium: "Works on its best line.",
  Hard: "Works on many lines at once and presses BINGO fast.",
};
const PLAYERS: Player[] = [
  { name: "You", bot: false, avatar: 0, me: true },
  { name: "Bot", bot: true, avatar: 1, me: false },
];

type Screen = "start" | "bot" | "arrange" | "first" | "game";

export default function Bingo() {
  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  const [screen, setScreen] = useState<Screen>("start");
  useGamePhase((screen === "start" || screen === "bot") && !online && !invite);

  const [level, setLevel] = useState<Level>("Medium");
  const [game, setGame] = useState<GameState | null>(null);

  function start(replay = false) {
    sfx.select();
    track("game_start", { game_id: "bingo", replay, mode: "computer", difficulty: level });
    setGame(null);
    setScreen("arrange");
  }

  function ready(grid: Grid) {
    setGame(newGame(SIZE, [grid, randomGrid(SIZE, Math.random)], randInt(2)));
    setScreen("first");
  }

  /** Presses BINGO for a seat and reports the result. */
  function press(seat: number) {
    if (!game) return;
    const won = bingo(game, seat);
    if (!won) return;
    setGame(won);
    track("game_end", { game_id: "bingo", mode: "computer", difficulty: level, result: seat === ME ? "won" : "lost", calls: won.called.length });
  }

  useEffect(() => {
    if (screen !== "first") return;
    const id = window.setTimeout(() => setScreen("game"), FIRST_MS);
    return () => window.clearTimeout(id);
  }, [screen]);

  // The bot strikes the called number, and calls one on its turn.
  useEffect(() => {
    if (screen !== "game" || !game || game.phase === "over") return;
    const strikes = game.phase === "strike" && !game.struck[BOT];
    const calls = game.phase === "call" && game.turn === BOT;
    if (!strikes && !calls) return;
    const id = window.setTimeout(() => {
      const n = strikes ? game.called.at(-1)! : botNumber(game, BOT, level, Math.random);
      if (n !== null) setGame((g) => (g && (strikes ? strike(g, BOT, n) : call(g, BOT, n))) ?? g);
    }, strikes ? BOT_STRIKE_MS : BOT_CALL_MS);
    return () => window.clearTimeout(id);
  }, [screen, game, level]);

  // With all its letters cut, the bot presses BINGO after a delay.
  const botDone = !!game && canBingo(game, BOT);
  const [botPress, setBotPress] = useState(0);
  useEffect(() => {
    if (!botDone) return;
    const id = window.setTimeout(() => setBotPress((k) => k + 1), BOT_BINGO_MS[level]);
    return () => window.clearTimeout(id);
  }, [botDone, level]);
  useEffect(() => {
    if (!botPress) return;
    const id = window.setTimeout(() => press(BOT), 0);
    return () => window.clearTimeout(id);
  }, [botPress]); // eslint-disable-line react-hooks/exhaustive-deps -- once per press, with the latest game

  if (online || invite) return <PlayOnline initialCode={invite} onExit={() => { setOnline(false); clearInvite(); }} />;

  if (screen === "start") {
    return (
      <Enter key="start" className="mx-auto grid w-full max-w-lg gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Call it, strike it, shout BINGO.</p>
          <p className="mt-1 text-muted">Arrange your own grid, take turns calling numbers and cut a letter for every line. 2 to 5 players.</p>
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => { sfx.select(); setScreen("bot"); }}>
            <Bot size={22} aria-hidden="true" /> Play with bot
          </button>
          <button type="button" className={button("ghost", "lg", "w-full")} onClick={() => { sfx.select(); setOnline(true); }}>
            <Users size={20} aria-hidden="true" /> Play with friends
          </button>
        </div>
      </Enter>
    );
  }

  if (screen === "bot") {
    return (
      <Enter key="bot" className="mx-auto grid w-full max-w-lg gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">You against the bot.</p>
          <p className="mt-1 text-muted">A 5 by 5 grid, five letters to cut and no timers.</p>
        </div>
        <div className={`${panel} grid gap-3`}>
          <Segmented label="Level" options={LEVELS} value={level} onChange={setLevel} />
          <p className="text-sm text-muted">{LEVEL_HELP[level]}</p>
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => start()}>Start</button>
          <button type="button" className={button("ghost", "md", "w-full")} onClick={() => { sfx.tap(); setScreen("start"); }}>
            <ChevronLeft size={18} aria-hidden="true" /> Back
          </button>
        </div>
      </Enter>
    );
  }

  if (screen === "arrange" || !game) return <Enter key="arrange"><Arrange size={SIZE} onReady={ready} /></Enter>;
  if (screen === "first") return <WhoStarts player={PLAYERS[game.turn]} />;

  if (game.phase === "over") {
    return (
      <Result
        word={WORD} players={PLAYERS} winner={game.winner!} cut={[lettersCut(game, ME), lettersCut(game, BOT)]}
        subtitle={`BINGO after ${game.called.length} numbers, on ${level}.`}
        actions={[
          { label: "Play again", onClick: () => start(true) },
          { label: "Back", onClick: () => { sfx.tap(); setScreen("start"); }, icon: <ChevronLeft size={18} aria-hidden="true" /> },
        ]}
      />
    );
  }

  return (
    <Enter key="game">
      <Table
        game={game} grid={game.grids[ME]} me={ME} players={PLAYERS} onBingo={() => press(ME)}
        onCall={(n) => setGame((g) => (g && call(g, ME, n)) ?? g)} onStrike={(n) => setGame((g) => (g && strike(g, ME, n)) ?? g)}
      />
    </Enter>
  );
}
