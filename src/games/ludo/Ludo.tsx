"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, ChevronLeft, Globe, RotateCcw, Smartphone, Trophy, Users } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { useGamePhase } from "@/lib/gamePhase";
import { randInt, shuffle } from "@/lib/random";
import { button, input, panel } from "@/lib/ui";
import { NO_MOVE_MS, ROLL_MS, moveMs, type Anim } from "./anim";
import { COLOURS, COLOUR_NAMES, botChoice, move, movable, newGame, onlyChoice, roll, type BotLevel, type Colour, type GameState } from "./engine";
import { Chip, ColourPicker, Table, type SeatInfo } from "./parts";
import PlayOnline from "./PlayOnline";
import { logText, moveEntry, ordinal, type LogEntry } from "./text";
import { useTable } from "./useTable";

export const BOT_NAMES = ["Rani", "Bablu", "Chotu", "Pinky", "Golu"];
const BOT_MS = 1000;
const now = () => Date.now();

type Screen = "start" | "bot" | "friends" | "local" | "game";
interface Seat extends SeatInfo { colour: Colour }

const nextFree = (taken: (Colour | null)[]) => COLOURS.find((c) => !taken.includes(c)) ?? COLOURS[0];

export default function Ludo() {
  const invite = useInviteCode();
  const [online, setOnline] = useState(false);
  const [screen, setScreen] = useState<Screen>("start");
  useGamePhase(screen !== "game" && !online && !invite);

  // Setup
  const [myName, setMyName] = useState("");
  const [myColour, setMyColour] = useState<Colour>("red");
  const [bots, setBots] = useState(3);
  const [level, setLevel] = useState<BotLevel>("Medium");
  const [count, setCount] = useState(4);
  const [names, setNames] = useState<string[]>(["", "", "", "", "", ""]);
  const [colours, setColours] = useState<Colour[]>(["red", "green", "yellow", "blue", "purple", "orange"]);

  // Game
  const [mode, setMode] = useState<"bot" | "local">("bot");
  const [seats, setSeats] = useState<Seat[]>([]);
  const [game, setGame] = useState<GameState>(() => newGame(["red", "yellow"]));
  const [anim, setAnim] = useState<Anim | null>(null);
  const [die, setDie] = useState<{ face: number | null; key: number }>({ face: null, key: 0 });
  const [log, setLog] = useState<LogEntry[]>([]);
  const ended = useRef(false);
  const seq = useRef(0);
  const { display, hop, stepMs, busy, rolling } = useTable(game, anim);

  function begin(list: Seat[], m: "bot" | "local", replay = false) {
    sfx.select();
    track("game_start", { game_id: "ludo", replay, mode: m, players: list.length, bots: list.filter((s) => s.bot).length, level: m === "bot" ? level : undefined });
    setMode(m); setSeats(list);
    setGame(newGame(list.map((s) => s.colour)));
    setAnim(null); setDie({ face: null, key: 0 }); setLog([]); ended.current = false;
    setScreen("game");
  }

  function startBots() {
    const free = shuffle(COLOURS.filter((c) => c !== myColour));
    const botNames = shuffle(BOT_NAMES);
    begin([
      { name: myName.trim() || "You", bot: false, avatar: 0, colour: myColour },
      ...Array.from({ length: bots }, (_, i) => ({ name: botNames[i], bot: true, avatar: i + 1, colour: free[i] })),
    ], "bot");
  }

  function startLocal() {
    begin(Array.from({ length: count }, (_, i) => ({ name: names[i].trim() || `Player ${i + 1}`, bot: false, avatar: i, colour: colours[i] })), "local");
  }

  function doRoll() {
    if (game.phase !== "roll") return;
    const face = randInt(6) + 1;
    const out = roll(game, face);
    const at = now();
    const key = die.key + 1;
    setDie({ face, key });
    setAnim({ kind: "roll", key: ++seq.current, face, at, until: at + ROLL_MS + (out.kind === "move" ? 0 : NO_MOVE_MS) });
    setGame(out.state);
    setLog((l) => [...l, { kind: "roll", seat: game.turn, face, result: out.kind, again: out.again }]);
  }

  function doMove(token: number) {
    if (game.phase !== "move" || !movable(game, game.turn, game.dice!).includes(token)) return;
    const out = move(game, token);
    const at = now();
    setAnim({ kind: "move", key: ++seq.current, ev: out.event, at, until: at + moveMs(out.event) });
    setGame(out.state);
    const place = out.event.done ? out.state.finished.indexOf(out.event.player) + 1 : null;
    setLog((l) => [...l, moveEntry(out.event, place)]);
  }

  // Bots roll and move on their own, about a second apart; a player's only possible move plays itself.
  const turnIsBot = seats[game.turn]?.bot ?? false;
  const humansRacing = seats.some((s, i) => !s.bot && !game.finished.includes(i));
  useEffect(() => {
    if (screen !== "game" || game.phase === "over" || busy) return;
    const wait = humansRacing ? BOT_MS : 350;
    if (turnIsBot) {
      const id = window.setTimeout(() => (game.phase === "roll" ? doRoll() : doMove(botChoice(game, level, randInt(1_000_000) / 1_000_000))), wait);
      return () => window.clearTimeout(id);
    }
    const only = onlyChoice(game);
    if (only !== null) {
      const id = window.setTimeout(() => doMove(only), 450);
      return () => window.clearTimeout(id);
    }
  }); // runs after every render: the timers above are cheap and always reflect the latest state

  // Result: analytics once per finished game.
  const over = game.phase === "over" && !busy;
  useEffect(() => {
    if (!over || ended.current || screen !== "game") return;
    ended.current = true;
    const winner = game.finished[0];
    track("game_end", {
      game_id: "ludo", mode, players: seats.length, bots: seats.filter((s) => s.bot).length, turns: game.turns, level: mode === "bot" ? level : undefined,
      winner_type: seats[winner]?.bot ? "computer" : mode === "bot" ? "human" : "player",
      human_place: mode === "bot" ? game.finished.indexOf(0) + 1 : undefined,
    });
  }, [over, screen, game, mode, seats, level]);

  if (online || invite) return <PlayOnline initialCode={invite} onExit={() => { setOnline(false); clearInvite(); }} />;

  const back = (to: Screen) => (
    <button type="button" className={button("ghost", "md", "w-full")} onClick={() => { sfx.tap(); setScreen(to); }}>
      <ChevronLeft size={18} aria-hidden="true" /> Back
    </button>
  );

  if (screen === "start") {
    return (
      <Enter key="start" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">Race all four home.</p>
          <p className="mt-1 text-muted">Roll a 6 to get out, capture your cousins and bring every token to the centre. 2 to 6 players.</p>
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
      <Enter key="bot" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">You against the bots.</p>
          <p className="mt-1 text-muted">Pick your colour and how many bots to play.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <label className="grid gap-2">
            <span className="font-display text-lg font-bold">Your name</span>
            <input className={input} value={myName} maxLength={16} autoComplete="nickname" placeholder="e.g. Asha" onChange={(e) => setMyName(e.target.value)} />
          </label>
          <div className="grid gap-2">
            <p className="font-display text-lg font-bold">Your colour <span className="font-sans text-base font-semibold text-muted">· {COLOUR_NAMES[myColour]}</span></p>
            <ColourPicker label="Your colour" value={myColour} taken={[]} onChange={(c) => { sfx.tap(); setMyColour(c); }} />
          </div>
          <Segmented label="Bots" options={[1, 2, 3, 4, 5]} value={bots} onChange={setBots} />
          <p className="-mt-3 text-sm text-muted">{bots + 1} players in all, on the {bots + 1 > 4 ? "six" : "four"}-sided board. Bots get the other colours at random.</p>
          <div className="grid gap-2">
            <Segmented label="Bot level" options={["Easy", "Medium", "Hard"] as const} value={level} onChange={setLevel} />
            <p className="text-sm text-muted">
              {level === "Easy" ? "Bots mostly move any token. Good for little ones."
                : level === "Medium" ? "Bots capture when they can and run from danger."
                : "Bots weigh every move: they hunt, hide on safe squares and stay out of reach."}
            </p>
          </div>
        </div>
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={startBots}>Start</button>
          {back("start")}
        </div>
      </Enter>
    );
  }

  if (screen === "friends") {
    return (
      <Enter key="friends" className="grid gap-6">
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
        for (let i = 0; i < n; i++) if (next.slice(0, i).includes(next[i])) next[i] = nextFree(next.slice(0, i));
        return next;
      });
    };
    return (
      <Enter key="local" className="grid gap-6">
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold">One phone, passed around.</p>
          <p className="mt-1 text-muted">Everyone types a name and picks a colour.</p>
        </div>
        <div className={`${panel} grid gap-6`}>
          <Segmented label="Players" options={[2, 3, 4, 5, 6]} value={count} onChange={setCountTo} />
          <ul className="grid gap-4">
            {Array.from({ length: count }, (_, i) => (
              <li key={i} className="grid gap-2 rounded-3xl border-2 border-line p-2.5">
                <div className="flex items-center gap-2">
                  <PlayerAvatar index={i} size={36} />
                  <input
                    className={input} value={names[i]} maxLength={16} placeholder={`Player ${i + 1}`} aria-label={`Player ${i + 1} name`}
                    onChange={(e) => setNames((ns) => ns.map((n, j) => (j === i ? e.target.value : n)))}
                  />
                </div>
                <ColourPicker
                  label={`Player ${i + 1} colour`} value={colours[i]} taken={colours.slice(0, count).filter((_, j) => j !== i)}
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
  const playerNames = seats.map((s) => s.name);
  if (over) {
    const order = [...game.finished, ...game.players.map((_, i) => i).filter((i) => !game.finished.includes(i))];
    const winner = seats[game.finished[0]];
    const youWon = mode === "bot" && game.finished[0] === 0;
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={youWon ? "You win!" : `${winner.name} wins!`}
        subtitle={mode === "bot" && !youWon ? `You finished ${ordinal(game.finished.indexOf(0) + 1)}.` : `All four ${COLOUR_NAMES[winner.colour].toLowerCase()} tokens home in ${game.turns} turns.`}
        actions={[
          { label: "Play again", onClick: () => begin(seats, mode, true) },
          { label: "Change setup", onClick: () => { sfx.tap(); setScreen(mode === "bot" ? "bot" : "local"); }, icon: <RotateCcw size={18} aria-hidden="true" /> },
        ]}
      >
        <ol className="grid gap-2 text-left">
          {order.map((i, k) => (
            <li key={i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${k === 0 ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
              <span className="w-9 font-display font-extrabold">{ordinal(k + 1)}</span>
              {seats[i].bot ? <span className="grid size-[34px] place-items-center rounded-full bg-lav-soft text-lav-text"><Bot size={18} aria-hidden="true" /></span> : <PlayerAvatar index={seats[i].avatar} size={34} />}
              <span className="min-w-0 flex-1 truncate font-bold">{seats[i].name}</span>
              <Chip colour={seats[i].colour} />
              <span className="text-sm text-muted">{COLOUR_NAMES[seats[i].colour]}</span>
            </li>
          ))}
        </ol>
      </ResultCard>
    );
  }

  const cur = seats[game.turn];
  const myTurn = !cur.bot && !busy;
  const canTap = myTurn && game.phase === "move" && onlyChoice(game) === null;
  const last = log.at(-1);
  const lastText = last ? logText(last, playerNames) : "";
  const prompt = cur.bot
    ? `${cur.name} is ${game.phase === "roll" ? "rolling" : "moving"}…`
    : game.phase === "roll" ? `${mode === "bot" ? "Your" : `${cur.name}'s`} turn. Tap the die to roll.`
    : canTap ? `Tap a ${COLOUR_NAMES[cur.colour].toLowerCase()} token to move ${game.dice}.` : "Moving…";
  const status = rolling ? `${cur.name} rolls…` : busy ? lastText : (
    <>{last && last.kind !== "roll" && <span className="block text-sm text-muted">{lastText}</span>}{prompt}</>
  );

  return (
    <Enter key="game">
      <Table
        game={game} seats={seats} display={display} hop={hop} stepMs={stepMs}
        movable={canTap ? movable(game, game.turn, game.dice!) : []} onPick={(t) => { sfx.tap(); doMove(t); }}
        current={game.turn} status={status}
        die={{ ...die, canRoll: myTurn && game.phase === "roll", onRoll: () => { sfx.tap(); doRoll(); } }}
      />
    </Enter>
  );
}
