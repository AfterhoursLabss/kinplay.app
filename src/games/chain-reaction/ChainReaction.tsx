"use client";
import { useCallback, useEffect, useState } from "react";
import { Bot, ChevronLeft, Globe, Smartphone, Users } from "lucide-react";
import { ColourPicker } from "@/components/game/ColourPicker";
import Enter from "@/components/game/Enter";
import Segmented from "@/components/game/Segmented";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import { track } from "@/lib/analytics";
import { COLOURS_8, COLOUR_NAMES, nextFree, type Colour } from "@/lib/colours";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { initials } from "@/lib/initials";
import { LEVELS, type Level } from "@/lib/levels";
import { pick, randInt } from "@/lib/random";
import { button, input, panel } from "@/lib/ui";
import type { LastMove } from "./anim";
import { boardFor, botCell, newGame, play, type GameState } from "./engine";
import { Result, Table, WhoStarts, type Player } from "./parts";
import PlayOnline from "./PlayOnline";

const ME = 0, BOT = 1;
const FIRST_MS = 2200, BOT_MS = 1000;
const now = () => Date.now();
const LEVEL_HELP: Record<Level, string> = {
  Easy: "Drops orbs anywhere. Good for little ones.",
  Medium: "Takes the biggest explosion and keeps away from yours.",
  Hard: "Thinks about your best reply before every orb.",
};

type Screen = "start" | "bot" | "friends" | "local" | "first" | "game";

export default function ChainReaction() {
  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  const [screen, setScreen] = useState<Screen>("start");
  useGamePhase(screen !== "first" && screen !== "game" && !online && !invite);

  // Setup
  const [myName, setMyName] = useState("");
  const [level, setLevel] = useState<Level>("Medium");
  const [myColour, setMyColour] = useState<Colour>("blue");
  const [count, setCount] = useState(2);
  const [names, setNames] = useState<string[]>(Array(8).fill(""));
  const [colours, setColours] = useState<Colour[]>([...COLOURS_8]);

  // Game
  const [mode, setMode] = useState<"computer" | "local">("computer");
  const [players, setPlayers] = useState<Player[]>([]);
  const [game, setGame] = useState<GameState | null>(null);
  const [last, setLast] = useState<LastMove | null>(null);
  // True while explosions play; the next turn and the result wait for them.
  const [busy, setBusy] = useState(false);
  const settled = useCallback((b: boolean) => setBusy(b), []);

  function begin(list: Player[], m: "computer" | "local", replay = false) {
    sfx.select();
    track("game_start", { game_id: "chain-reaction", replay, mode: m, players: list.length, difficulty: m === "computer" ? level : undefined });
    setMode(m); setPlayers(list);
    setGame(newGame(list.length, randInt(list.length))); setLast(null); setBusy(false);
    setScreen("first");
  }
  const startBot = () => begin([
    { name: myName.trim() || "You", colour: myColour, me: true },
    { name: "Bot", colour: pick(COLOURS_8.filter((c) => c !== myColour)), me: false },
  ], "computer");
  const startLocal = () => begin(Array.from({ length: count }, (_, i) => ({ name: names[i].trim() || `Player ${i + 1}`, colour: colours[i], me: false })), "local");

  function place(cell: number) {
    if (!game || busy) return;
    const next = play(game, game.turn, cell);
    if (!next) return;
    setLast({ key: (last?.key ?? 0) + 1, from: game, cell, at: now() });
    setGame(next); setBusy(true);
    if (next.winner === null) return;
    track("game_end", {
      game_id: "chain-reaction", mode, players: players.length, difficulty: mode === "computer" ? level : undefined,
      result: mode === "computer" && next.winner !== ME ? "lost" : "won",
    });
  }

  useEffect(() => {
    if (screen !== "first") return;
    const id = window.setTimeout(() => setScreen("game"), FIRST_MS);
    return () => window.clearTimeout(id);
  }, [screen]);

  // The bot waits before each orb, so its moves are easy to follow.
  const botTurn = screen === "game" && mode === "computer" && !!game && !busy && game.winner === null && game.turn === BOT;
  useEffect(() => {
    if (!botTurn) return;
    const id = window.setTimeout(() => place(botCell(game!, level, Math.random)), BOT_MS);
    return () => window.clearTimeout(id);
  }, [botTurn, game, level]); // eslint-disable-line react-hooks/exhaustive-deps -- once per bot turn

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
          <p className="font-display text-2xl font-extrabold">Fill it, burst it, take over.</p>
          <p className="mt-1 text-muted">Full cells explode and turn their neighbours your colour. Be the last one with orbs on the board. 2 to 8 players.</p>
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
            <p className="font-display text-lg font-bold">Your colour <span className="font-sans text-base font-semibold text-muted">· {COLOUR_NAMES[myColour]}</span></p>
            <ColourPicker label="Your colour" colours={COLOURS_8} value={myColour} taken={[]} onChange={(c) => { sfx.tap(); setMyColour(c); }} />
          </div>
          <div className="grid gap-2">
            <Segmented label="Level" options={LEVELS} value={level} onChange={setLevel} />
            <p className="text-sm text-muted">{LEVEL_HELP[level]}</p>
          </div>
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
      // Keep colours unique for the visible players.
      setColours((cs) => {
        const next = [...cs];
        for (let i = 0; i < n; i++) if (next.slice(0, i).includes(next[i])) next[i] = nextFree(next.slice(0, i), COLOURS_8);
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
          <div className="grid gap-2">
            <Segmented label="Players" options={[2, 3, 4, 5, 6, 7, 8]} value={count} onChange={setCountTo} />
            <p className="text-sm text-muted">A {boardFor(count).rows} by {boardFor(count).cols} board.</p>
          </div>
          <ul className="grid gap-4">
            {Array.from({ length: count }, (_, i) => (
              <li key={i} className="grid gap-3 rounded-3xl border-2 border-line p-3">
                <input
                  className={input} value={names[i]} maxLength={16} placeholder={`Player ${i + 1}`} aria-label={`Player ${i + 1} name`}
                  onChange={(e) => setNames((ns) => ns.map((n, j) => (j === i ? e.target.value : n)))}
                />
                <ColourPicker
                  colours={COLOURS_8} label={`Player ${i + 1} colour, now ${COLOUR_NAMES[colours[i]]}`} value={colours[i]} taken={colours.slice(0, count).filter((_, j) => j !== i)}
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

  if (game.winner !== null && !busy) {
    return (
      <Result
        game={game} players={players}
        actions={[
          { label: "Play again", onClick: () => begin(players, mode, true) },
          { label: "Back", onClick: () => { sfx.tap(); setScreen("start"); }, icon: <ChevronLeft size={18} aria-hidden="true" /> },
        ]}
      />
    );
  }

  return (
    <Enter key="game">
      <Table game={game} last={last} players={players} mine={mode === "local" || game.turn === ME} onPlace={place} onSettled={settled} />
    </Enter>
  );
}
