"use client";
import { useEffect, useState } from "react";
import { Bot, ChevronLeft, Globe, Smartphone, Users } from "lucide-react";
import { ColourPicker } from "@/components/game/ColourPicker";
import Enter from "@/components/game/Enter";
import Segmented from "@/components/game/Segmented";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import { track } from "@/lib/analytics";
import { COLOURS, COLOUR_NAMES, nextFree, type Colour } from "@/lib/colours";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { LEVELS, type Level } from "@/lib/levels";
import { pick, randInt } from "@/lib/random";
import { button, input, panel } from "@/lib/ui";
import { botLine, defaultSize, draw, initials, newGame, scores, winners, type GameState } from "./engine";
import { Result, SizeSelect, Table, WhoStarts, type Player } from "./parts";
import PlayOnline from "./PlayOnline";

const ME = 0, BOT = 1;
const MY_COLOUR: Colour = "blue";
const FIRST_MS = 2200, BOT_MS = 1000;
const LEVEL_HELP: Record<Level, string> = {
  Easy: "Draws any free line. Good for little ones.",
  Medium: "Closes every square it can and avoids giving them away.",
  Hard: "Plans around chains, and may give up two squares to win many more.",
};

type Screen = "start" | "bot" | "friends" | "local" | "first" | "game";

export default function DotsAndBoxes() {
  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  const [screen, setScreen] = useState<Screen>("start");
  useGamePhase(screen !== "first" && screen !== "game" && !online && !invite);

  // Setup
  const [myName, setMyName] = useState("");
  const [level, setLevel] = useState<Level>("Medium");
  const [botSize, setBotSize] = useState(defaultSize(2));
  const [count, setCount] = useState(2);
  const [size, setSize] = useState(defaultSize(2));
  const [names, setNames] = useState<string[]>(["", "", "", "", "", ""]);
  const [colours, setColours] = useState<Colour[]>([...COLOURS]);

  // Game
  const [mode, setMode] = useState<"computer" | "local">("computer");
  const [players, setPlayers] = useState<Player[]>([]);
  const [game, setGame] = useState<GameState | null>(null);

  function begin(list: Player[], m: "computer" | "local", dots: number, replay = false) {
    sfx.select();
    track("game_start", { game_id: "dots-and-boxes", replay, mode: m, players: list.length, board_size: dots, difficulty: m === "computer" ? level : undefined });
    setMode(m); setPlayers(list);
    setGame(newGame(dots, list.length, randInt(list.length)));
    setScreen("first");
  }
  const startBot = () => begin([
    { name: myName.trim() || "You", colour: MY_COLOUR, me: true },
    { name: "Bot", colour: pick(COLOURS.filter((c) => c !== MY_COLOUR)), me: false },
  ], "computer", botSize);
  const startLocal = () => begin(Array.from({ length: count }, (_, i) => ({ name: names[i].trim() || `Player ${i + 1}`, colour: colours[i], me: false })), "local", size);

  function play(line: number) {
    if (!game) return;
    const next = draw(game, game.turn, line);
    if (!next) return;
    setGame(next);
    if (!next.over) return;
    const won = winners(next);
    track("game_end", {
      game_id: "dots-and-boxes", mode, players: players.length, board_size: next.size, top_score: Math.max(...scores(next)),
      difficulty: mode === "computer" ? level : undefined,
      result: won.length > 1 ? "tie" : mode === "computer" ? (won[0] === ME ? "won" : "lost") : "won",
    });
  }

  useEffect(() => {
    if (screen !== "first") return;
    const id = window.setTimeout(() => setScreen("game"), FIRST_MS);
    return () => window.clearTimeout(id);
  }, [screen]);

  // The bot waits before each line, so its moves are easy to follow.
  const botTurn = screen === "game" && mode === "computer" && !!game && !game.over && game.turn === BOT;
  useEffect(() => {
    if (!botTurn) return;
    const id = window.setTimeout(() => play(botLine(game!, level, Math.random)), BOT_MS);
    return () => window.clearTimeout(id);
  }, [botTurn, game, level]); // eslint-disable-line react-hooks/exhaustive-deps -- once per bot line

  if (online || invite) return <PlayOnline initialCode={invite} onExit={() => { setOnline(false); setScreen("start"); clearInvite(); }} />;

  const back = (to: Screen) => (
    <button type="button" className={button("ghost", "md", "w-full")} onClick={() => { sfx.tap(); setScreen(to); }}>
      <ChevronLeft size={18} aria-hidden="true" /> Back
    </button>
  );
  const setup = "mx-auto grid w-full max-w-lg gap-6";

  if (screen === "start") {
    return (
      <Enter key="start" className={setup}>
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Join the dots, close the squares.</p>
          <p className="mt-1 text-muted">Draw the fourth side to claim a square and go again. Most squares wins. 2 to 6 players.</p>
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => { sfx.select(); setScreen("bot"); }}>
            <Bot size={22} aria-hidden="true" /> Play with bot
          </button>
          <button type="button" className={button("ghost", "lg", "w-full")} onClick={() => { sfx.select(); setScreen("friends"); }}>
            <Users size={20} aria-hidden="true" /> Play with friends
          </button>
        </div>
      </Enter>
    );
  }

  if (screen === "bot") {
    return (
      <Enter key="bot" className={setup}>
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">You against the bot.</p>
          <p className="mt-1 text-muted">Take your time, there is no timer.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <label className="grid gap-2">
            <span className="font-display text-lg font-bold">Your name</span>
            <input className={input} value={myName} maxLength={16} autoComplete="nickname" placeholder="e.g. Asha" onChange={(e) => setMyName(e.target.value)} />
          </label>
          <div className="grid gap-2">
            <Segmented label="Level" options={LEVELS} value={level} onChange={setLevel} />
            <p className="text-sm text-muted">{LEVEL_HELP[level]}</p>
          </div>
          <SizeSelect value={botSize} onChange={setBotSize} />
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={startBot}>Start</button>
          {back("start")}
        </div>
      </Enter>
    );
  }

  if (screen === "friends") {
    return (
      <Enter key="friends" className={setup}>
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Play with friends.</p>
          <p className="mt-1 text-muted">Pass one phone around, or each play on your own phone.</p>
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => { sfx.select(); setScreen("local"); }}>
            <Smartphone size={22} aria-hidden="true" /> One device
          </button>
          <button type="button" className={button("ghost", "lg", "w-full")} onClick={() => { sfx.select(); setOnline(true); }}>
            <Globe size={20} aria-hidden="true" /> Own device
          </button>
          {back("start")}
        </div>
      </Enter>
    );
  }

  if (screen === "local") {
    const setCountTo = (n: number) => {
      setCount(n);
      setSize(defaultSize(n));
      // Keep colours unique for the visible players.
      setColours((cs) => {
        const next = [...cs];
        for (let i = 0; i < n; i++) if (next.slice(0, i).includes(next[i])) next[i] = nextFree(next.slice(0, i));
        return next;
      });
    };
    return (
      <Enter key="local" className={setup}>
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">One phone, passed around.</p>
          <p className="mt-1 text-muted">Everyone types a name and picks a colour.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <Segmented label="Players" options={[2, 3, 4, 5, 6]} value={count} onChange={setCountTo} />
          <SizeSelect value={size} onChange={setSize} />
          <ul className="grid gap-4">
            {Array.from({ length: count }, (_, i) => (
              <li key={i} className="grid gap-3 rounded-3xl border-2 border-line p-3">
                <input
                  className={input} value={names[i]} maxLength={16} placeholder={`Player ${i + 1}`} aria-label={`Player ${i + 1} name`}
                  onChange={(e) => setNames((ns) => ns.map((n, j) => (j === i ? e.target.value : n)))}
                />
                <ColourPicker
                  label={`Player ${i + 1} colour, now ${COLOUR_NAMES[colours[i]]}`} value={colours[i]} taken={colours.slice(0, count).filter((_, j) => j !== i)}
                  onChange={(c) => { sfx.tap(); setColours((cs) => cs.map((x, j) => (j === i ? c : x))); }}
                />
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={startLocal}>Ready</button>
          {back("friends")}
        </div>
      </Enter>
    );
  }

  /* ---------- Game ---------- */
  if (!game) return null;
  if (screen === "first") return <WhoStarts player={players[game.turn]} label={initials(players.map((p) => p.name))[game.turn]} />;

  if (game.over) {
    return (
      <Result
        game={game} players={players}
        actions={[
          { label: "Play again", onClick: () => begin(players, mode, game.size, true) },
          { label: "Back", onClick: () => { sfx.tap(); setScreen("start"); }, icon: <ChevronLeft size={18} aria-hidden="true" /> },
        ]}
      />
    );
  }

  return (
    <Enter key="game">
      <Table game={game} players={players} canDraw={!botTurn} onDraw={play} />
    </Enter>
  );
}
