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
import { button, input, panel } from "@/lib/ui";
import { botStep } from "./bot";
import { callUno, catchPlayer, draw, inPlay, keep, newGame, play, publicView, ranking, type GameState } from "./engine";
import { Result, Table, WhoStarts, type Player, type TableAction } from "./parts";
import PlayOnline from "./PlayOnline";

const ME = 0;
const BOTS = ["Rani", "Bablu", "Chotu"];
const FIRST_MS = 2200, BOT_MS = 1100;
/** Bots speed up once the player has finished. */
const WATCH_MS = 500;
/** While someone can still call UNO or be caught, a Hard bot waits this long to catch, and the next bot this long to act. */
const CATCH_MS = 2200, WINDOW_MS = 2800;
const LEVEL_HELP: Record<Level, string> = {
  Easy: "Bots play any card that fits and sometimes forget UNO. Catch them!",
  Medium: "Bots stack when they can and keep their Wilds for later.",
  Hard: "Bots save draw cards, go after whoever is about to win, and catch you if you forget UNO.",
};

type Screen = "start" | "bot" | "first" | "game";

export default function Uno() {
  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  const [screen, setScreen] = useState<Screen>("start");
  useGamePhase((screen === "start" || screen === "bot") && !online && !invite);

  const [name, setName] = useState("");
  const [level, setLevel] = useState<Level>("Medium");
  const [game, setGame] = useState<GameState | null>(null);
  const players: Player[] = [
    { name: name.trim() || "You", bot: false, avatar: 0, me: true },
    ...BOTS.map((b, i) => ({ name: b, bot: true, avatar: i + 1, me: false })),
  ];

  function start(replay = false) {
    sfx.select();
    track("game_start", { game_id: "uno", replay, mode: "computer", players: players.length, difficulty: level });
    setGame(newGame(players.map(() => false), Math.random));
    setScreen("first");
  }

  function update(next: GameState | null) {
    if (!next) return;
    setGame(next);
    if (next.over) track("game_end", { game_id: "uno", mode: "computer", players: players.length, difficulty: level, human_place: ranking(next).indexOf(ME) + 1, turns: next.turns });
  }
  function act(a: TableAction) {
    if (!game) return;
    update(a.t === "play" ? play(game, ME, a.card, a.suit)
      : a.t === "draw" ? draw(game, ME, Math.random)
      : a.t === "keep" ? keep(game, ME)
      : a.t === "uno" ? callUno(game, ME)
      : catchPlayer(game, ME, a.seat, Math.random));
  }

  useEffect(() => {
    if (screen !== "first") return;
    const id = window.setTimeout(() => setScreen("game"), FIRST_MS);
    return () => window.clearTimeout(id);
  }, [screen]);

  // Bots act about a second apart. Hard bots also catch a player who forgot UNO.
  useEffect(() => {
    if (screen !== "game" || !game || game.over) return;
    const ids: number[] = [];
    if (game.catchable === ME && level === "Hard") {
      const by = players.findIndex((p, i) => p.bot && inPlay(game, i));
      ids.push(window.setTimeout(() => update(catchPlayer(game, by, ME, Math.random)), CATCH_MS));
    }
    if (players[game.turn].bot) {
      ids.push(window.setTimeout(() => update(botStep(game, game.turn, level, Math.random)), game.catchable !== null ? WINDOW_MS : inPlay(game, ME) ? BOT_MS : WATCH_MS));
    }
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [screen, game, level]); // eslint-disable-line react-hooks/exhaustive-deps -- once per change to the game

  if (online || invite) return <PlayOnline initialCode={invite} onExit={() => { setOnline(false); setScreen("start"); clearInvite(); }} />;

  if (screen === "start") {
    return (
      <Enter key="start" className="mx-auto grid w-full max-w-lg gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Match it, stack it, call UNO.</p>
          <p className="mt-1 text-muted">Get rid of your cards before everyone else, and pass the +2s and +4s along. 2 to 10 players.</p>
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

  if (screen === "bot" || !game) {
    return (
      <Enter key="bot" className="mx-auto grid w-full max-w-lg gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">You against three bots.</p>
          <p className="mt-1 text-muted">Every bot plays for itself, and there is no timer.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <label className="grid gap-2">
            <span className="font-display text-lg font-bold">Your name</span>
            <input className={input} value={name} maxLength={16} autoComplete="nickname" placeholder="e.g. Asha" onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="grid gap-2">
            <Segmented label="Level" options={LEVELS} value={level} onChange={setLevel} />
            <p className="text-sm text-muted">{LEVEL_HELP[level]}</p>
          </div>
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

  if (screen === "first") return <WhoStarts player={players[game.turn]} />;

  if (game.over) {
    return (
      <Result
        t={publicView(game)} players={players}
        actions={[
          { label: "Play again", onClick: () => start(true) },
          { label: "Back", onClick: () => { sfx.tap(); setScreen("start"); }, icon: <ChevronLeft size={18} aria-hidden="true" /> },
        ]}
      />
    );
  }
  return (
    <Enter key="game">
      <Table t={publicView(game)} hand={game.hands[ME]} drawn={game.turn === ME ? game.drawn : null} me={ME} players={players} onAction={act} />
    </Enter>
  );
}
