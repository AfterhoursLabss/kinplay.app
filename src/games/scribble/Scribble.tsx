"use client";
import { useEffect, useRef } from "react";
import { ChevronLeft, Trophy, WifiOff } from "lucide-react";
import Enter from "@/components/game/Enter";
import ResultCard from "@/components/game/ResultCard";
import Select from "@/components/game/Select";
import TimerBar from "@/components/game/TimerBar";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { clearInvite } from "@/components/online/invite";
import { useInviteCode } from "@/components/online/useInviteCode";
import { hasBadWord } from "@/lib/badWords";
import { sfx } from "@/lib/feedback";
import { useSaved } from "@/lib/saved";
import { useCountdown } from "@/lib/useCountdown";
import Board from "./Board";
import {
  CHOOSE_MS, DRAW_MS, MAX_PLAYERS, MAX_ROUNDS, MIN_PLAYERS, MIN_ROUNDS, RESULT_MS, keepDrawing, parseCustom, removeSeat, scribbleOnline, standings, stopTurn,
  type ScribbleMove, type ScribbleSecret, type ScribbleState, type ScribbleView,
} from "./online";
import { Chat, Choose, Ranking, Report, Scores, TurnResult, Waiting, WhoStarts, names, type Player } from "./parts";

type R = Room<ScribbleView, ScribbleSecret, ScribbleMove, ScribbleState>;
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const checkSaved = (d: unknown) => (typeof d === "string" ? d : null);

/** Scribble is only played online, so its first screen is the room screen itself. */
export default function Scribble() {
  const invite = useInviteCode();
  // The host's own words stay on this phone (others would see them in the lobby) until the game starts.
  const [saved, save] = useSaved<string>("scribble-words", checkSaved);
  const typed = saved ?? "";
  const custom = parseCustom(typed);

  return (
    <div className="mx-auto w-full max-w-lg has-[[data-wide]]:max-w-none">
      <OnlineRoom
        key={invite} game={scribbleOnline} title="Draw it. Guess it." initialCode={invite} onExit={clearInvite} isStart
        blurb="One of you draws, the rest race to guess. 2 to 10 players, each on their own phone, tablet or laptop."
        capacity={(o) => Number(o.players) || MAX_PLAYERS}
        checkName={(n) => (hasBadWord(n) ? "Please pick a friendlier name." : null)}
        startOpts={() => ({ customWords: custom.words })}
        settings={(opts, set) => {
          const players = Number(opts.players) || MAX_PLAYERS, rounds = Number(opts.rounds) || 3;
          if (!set) {
            return (
              <p className="text-sm"><span className="font-semibold">Room for</span> {players} players, {rounds} rounds{Number(opts.customCount) > 0 && `, plus ${opts.customCount} of the host's own words`}</p>
            );
          }
          return (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Select label="Room for" value={players} onChange={(v) => set({ players: Number(v) })}>
                  {range(MIN_PLAYERS, MAX_PLAYERS).map((n) => <option key={n} value={n}>{n} players</option>)}
                </Select>
                <Select label="Rounds" value={rounds} onChange={(v) => set({ rounds: Number(v) })}>
                  {range(MIN_ROUNDS, MAX_ROUNDS).map((n) => <option key={n} value={n}>{n} rounds</option>)}
                </Select>
              </div>
              <label className="grid gap-2">
                <span className="font-display text-lg font-bold">Your own words <span className="font-sans text-sm font-semibold text-muted">(optional)</span></span>
                <textarea
                  rows={3} value={typed} maxLength={2000} placeholder="e.g. Grandpa's scooter, our school, mango tree"
                  className="w-full rounded-2xl border-2 border-line bg-cream px-4 py-3 text-base font-medium outline-none transition focus:border-lav-strong"
                  onChange={(e) => save(e.target.value || null)} onBlur={() => set({ customCount: custom.words.length })}
                />
                <span className="text-sm text-muted" aria-live="polite">
                  {custom.words.length ? `${custom.words.length} word${custom.words.length === 1 ? "" : "s"} added. ` : "Put a comma or a new line between words. "}
                  {custom.rejected.length > 0 && `Not used: ${custom.rejected.slice(0, 3).map((w) => (hasBadWord(w) ? "a rude word" : w.slice(0, 24))).join(", ")}.`}
                </span>
              </label>
            </>
          );
        }}
      >
        {(room) => <div data-wide><Game room={room} /></div>}
      </OnlineRoom>
    </div>
  );
}

/** Sounds for things that happen in the room, not on this player's own tap. */
function useSounds(v: ScribbleView, me: number, close: number[]) {
  const before = useRef<{ phase: string; turn: number; mine: boolean; guessed: number; close: number; lastId: number } | null>(null);
  useEffect(() => {
    const now = { phase: v.phase, turn: v.turn, mine: !!v.guessed[me], guessed: v.guessed.filter(Boolean).length, close: close.length, lastId: v.chat.findLast?.((c) => c.seat === me)?.id ?? 0 };
    const was = before.current;
    before.current = now;
    if (!was) return;
    if (now.phase !== was.phase) {
      if (now.phase === "draw") sfx.go();
      else if (now.phase === "result") sfx.bell();
      else if (now.phase === "over") sfx.win();
      return;
    }
    if (now.turn !== was.turn) return;
    if (now.mine && !was.mine) sfx.correct();
    else if (now.lastId > was.lastId) { if (now.close > was.close) sfx.flip(); else sfx.wrong(); }
    else if (now.guessed > was.guessed) sfx.pop(now.guessed);
  }, [v, me, close]);
}

const NONE: number[] = [];

function Game({ room }: { room: R }) {
  const { view: v, seats, me } = room;
  // The private part can arrive a moment before the public one.
  const mine = room.secret?.turn === v.turn ? room.secret : null;
  const close = mine?.close ?? NONE;
  const left = useCountdown(room.local(v.deadline));
  const alone = useCountdown(v.aloneAt === null ? null : room.local(v.aloneAt));
  useSounds(v, me, close);

  const players: Player[] = seats.map((x, i) => ({ name: x.name, me: i === me, away: room.away.includes(i) }));
  const drawer = players[v.drawer];
  const drawing = me === v.drawer;

  const waiting = alone !== null && v.phase !== "over" && (
    <p role="status" className="flex items-center justify-center gap-2 rounded-2xl bg-sun-soft px-4 py-2 text-center text-sm font-bold">
      <WifiOff size={16} className="shrink-0" aria-hidden="true" /> Nobody else is connected. The game ends in {Math.ceil(alone / 1000)}s unless someone comes back.
    </p>
  );

  if (v.phase === "first") return <>{waiting}<WhoStarts player={drawer} seat={v.drawer} /></>;
  if (v.phase === "over") return <Final room={room} players={players} />;

  const total = v.phase === "draw" ? DRAW_MS : v.phase === "choose" ? CHOOSE_MS : RESULT_MS;
  const word = v.phase === "draw" ? mine?.word ?? null : null;
  return (
    <Enter key="game" className="grid gap-3">
      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="min-w-0 truncate font-display text-lg font-extrabold">
            {v.phase === "result" ? "Turn over" : drawing ? (word ? <>Draw: <span className="text-lav-text">{word}</span></> : "Your turn to draw") : `${drawer.name} is drawing`}
          </p>
          <p className="shrink-0 text-sm font-bold text-muted">Round {v.round} of {v.rounds}</p>
        </div>
        {left !== null && v.phase !== "result" && <TimerBar left={left} total={total} note={v.phase === "choose" ? (drawing ? " to choose" : ` for ${drawer.name} to choose`) : ""} />}
      </div>
      {waiting}
      {v.openReport && room.hostRun && (
        <Report
          who={names(players.filter((_, i) => v.reported[i]).map((p) => (p.me ? "You" : p.name)))}
          onStop={() => { sfx.tap(); room.hostRun?.(stopTurn); }} onKeep={() => { sfx.tap(); room.hostRun?.(keepDrawing); }}
        />
      )}
      <div className="grid items-start gap-3 md:grid-cols-[minmax(0,1fr)_13rem] md:[grid-template-areas:'board_scores'_'chat_scores'] lg:grid-cols-[12.5rem_minmax(0,1fr)_15rem] lg:[grid-template-areas:'scores_board_chat']">
        <div className="grid min-w-0 gap-3 md:[grid-area:board]">
          {v.phase === "choose"
            ? (drawing ? <Choose key={v.turn} words={mine?.choices ?? []} onPick={(i) => room.send({ t: "pick", i, turn: v.turn })} /> : <Waiting player={drawer} seat={v.drawer} />)
            : room.live && (
              <Board
                live={room.live} turn={v.turn} canDraw={drawing && v.phase === "draw"}
                label={v.word ? `${drawer.name}'s drawing of ${v.word}` : drawing ? "Your drawing. Draw here." : `${drawer.name}'s drawing`}
              />
            )}
          {v.phase === "result" && <TurnResult v={v} players={players} secs={left === null ? null : Math.ceil(left / 1000)} />}
        </div>
        <div className="min-w-0 md:[grid-area:chat]">
          <Chat
            key={v.turn} v={v} players={players} me={me} close={close} word={word}
            onGuess={(text) => room.send({ t: "guess", text, turn: v.turn })} onReport={() => room.send({ t: "report", turn: v.turn })}
          />
        </div>
        <div className="min-w-0 md:[grid-area:scores]">
          <Scores v={v} players={players} onRemove={room.remove && ((seat) => { room.hostRun?.((s) => removeSeat(s, seat)); room.remove?.(seat); })} />
        </div>
      </div>
    </Enter>
  );
}

function Final({ room, players }: { room: R; players: Player[] }) {
  const { view: v, me } = room;
  const againIn = useCountdown(v.againAt === null ? null : room.local(v.againAt));
  const winners = standings(v).filter((r) => r.place === 1).map((r) => players[r.seat]);
  const title = winners.length === 1 ? (winners[0].me ? "You win!" : `${winners[0].name} wins!`) : `${names(winners.map((p) => (p.me ? "You" : p.name)))} share the win`;
  const chosen = players.filter((p, i) => v.again[i] && !p.away);
  const wants = me >= 0 && v.again[me];
  const alone = players.every((p, i) => p.me || p.away || v.removed[i]);
  return (
    <ResultCard
      icon={<Trophy size={64} strokeWidth={1.75} className="text-lav-text" aria-hidden="true" />}
      title={title} subtitle={`After ${v.round} round${v.round === 1 ? "" : "s"}`}
      actions={[
        ...(me >= 0 ? [{ label: wants ? "Waiting for the others…" : "Play again", variant: wants ? "ghost" as const : "primary" as const, onClick: () => { sfx.select(); room.send({ t: "again", on: !wants }); } }] : []),
        { label: "Back", variant: "ghost" as const, onClick: room.leave, icon: <ChevronLeft size={18} aria-hidden="true" /> },
      ]}
    >
      <Ranking v={v} players={players} />
      <p className="text-sm text-muted" role="status">
        {alone ? "Everyone else has left this room."
          : chosen.length ? `${names(chosen.map((p) => (p.me ? "You" : p.name)))} want${chosen.length === 1 && !chosen[0].me ? "s" : ""} to play again.${againIn === null ? "" : ` Starting in ${Math.ceil(againIn / 1000)}s.`}`
          : "At least two players are needed to play again."}
      </p>
    </ResultCard>
  );
}
