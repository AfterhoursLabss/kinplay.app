"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Bot, Check, Flame, LogOut, Timer, Trophy, Zap } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import ProgressBar from "@/components/game/ProgressBar";
import ResultCard from "@/components/game/ResultCard";
import Segmented from "@/components/game/Segmented";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { LEVELS, type Level } from "@/lib/levels";
import { panel } from "@/lib/ui";
import { BOT_NAMES, COUNTS, triviaOnline, type TriviaMove, type TriviaState, type TriviaView } from "./online";

const LETTERS = ["A", "B", "C", "D"];

/** Trivia Trail with friends, everyone answering at once on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={triviaOnline} title="Trivia Trail online" initialCode={initialCode} onExit={onExit} botNames={BOT_NAMES}
      blurb="Everyone answers the same question at the same time on their own phone. Right answers score, and the fastest right answer gets a bonus."
      settings={(opts, set) => set ? (
        <>
          <Segmented label="Difficulty" options={LEVELS} value={(LEVELS as readonly string[]).includes(opts.level) ? opts.level : "Easy"} onChange={(v: Level) => set({ level: v })} />
          <Segmented label="Questions" options={COUNTS} value={(COUNTS as readonly number[]).includes(opts.count) ? (opts.count as (typeof COUNTS)[number]) : 10} onChange={(v) => set({ count: v })} />
        </>
      ) : <p className="font-bold">{opts.level} · {opts.count} questions</p>}
    >
      {(room) => <Quiz room={room} />}
    </OnlineRoom>
  );
}

function Quiz({ room }: { room: Room<TriviaView, unknown, TriviaMove, TriviaState> }) {
  const { view: s, seats, me } = room;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const [mine, setMine] = useState<{ index: number; choice: string } | null>(null);
  const myPick = s.phase === "reveal" ? s.picks?.[me] ?? null : mine?.index === s.index ? mine.choice : null;
  const answered = s.answered[me] || myPick !== null;
  const now = useNow(s.phase === "ask");
  const secs = Math.max(0, Math.ceil((room.local(s.until) - now) / 1000));

  // Sounds on the reveal.
  const revealed = useRef(-1);
  useEffect(() => {
    if (s.phase !== "reveal" || revealed.current === s.index) return;
    revealed.current = s.index;
    if (me >= 0) (s.picks?.[me] === s.answer ? sfx.correct : sfx.wrong)();
  }, [s.phase, s.index, s.picks, s.answer, me]);
  const ended = useRef(false);
  useEffect(() => {
    if (!room.over || ended.current) return;
    ended.current = true;
    (s.scores[me] === Math.max(...s.scores) ? sfx.win : sfx.tap)();
  }, [room.over, s.scores, me]);

  if (room.over) {
    const top = Math.max(...s.scores);
    const ranked = names.map((name, i) => ({ name, i, score: s.scores[i] })).sort((a, b) => b.score - a.score);
    const winners = ranked.filter((r) => r.score === top);
    return (
      <ResultCard
        icon={<Trophy size={64} strokeWidth={1.5} className="text-sun" fill="currentColor" aria-hidden="true" />}
        title={winners.length > 1 ? `Tie: ${winners.map((w) => w.name).join(" & ")}` : winners[0].name === "You" ? "You win!" : `${winners[0].name} wins!`}
        subtitle={`${s.total} questions.`}
        actions={[
          ...(room.backToLobby ? [{ label: "Back to lobby", onClick: room.backToLobby }] : []),
          { label: "Leave room", onClick: room.leave, icon: <LogOut size={18} aria-hidden="true" /> },
        ]}
      >
        <ol className="grid gap-2 text-left">
          {ranked.map((r) => (
            <li key={r.i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${r.score === top ? "border-sun bg-sun-soft" : "border-line bg-card"}`}>
              <Face bot={s.bots[r.i]} index={r.i} size={34} />
              <span className="flex-1 font-bold">{r.name}</span>
              <span className="font-display text-xl font-extrabold tabular-nums">{r.score} pts</span>
            </li>
          ))}
        </ol>
      </ResultCard>
    );
  }

  const rev = s.phase === "reveal";
  function pick(o: string) {
    if (rev || answered || me < 0) return;
    sfx.tap();
    setMine({ index: s.index, choice: o });
    room.send({ t: "answer", index: s.index, choice: o });
  }

  return (
    <Enter key={`q${s.index}`} className="grid gap-4">
      <ProgressBar value={(s.index + (rev ? 1 : 0)) / s.total} label={`Question ${s.index + 1} of ${s.total}`} />
      <div className="flex items-center justify-between gap-3 text-sm font-bold text-muted">
        <span>Question {s.index + 1} of {s.total}</span>
        {!rev && <span className={`inline-flex items-center gap-1 ${secs <= 5 ? "text-ink" : ""}`}><Timer size={16} aria-hidden="true" />{secs}s</span>}
      </div>
      <div className={`${panel} !p-5`}>
        <span className="rounded-full bg-lav-soft px-3 py-1 text-sm font-bold">{s.topic}</span>
        <h2 className="mt-3 font-display text-2xl font-extrabold leading-snug sm:text-3xl">{s.q}</h2>
      </div>
      <ul className="grid gap-3">
        {s.options.map((o, i) => {
          const right = rev && o === s.answer;
          const wrong = rev && o === myPick && !right;
          const chosen = !rev && o === myPick;
          const tone = right ? "border-mint bg-mint-soft [--edge:var(--mint-edge)]"
            : wrong ? "border-pink bg-pink-soft [--edge:var(--pink-edge)]"
            : chosen ? "border-lav-strong bg-lav-soft [--edge:var(--lav-edge)]" : "border-line bg-card [--edge:var(--line)]";
          const who = rev ? names.filter((_, k) => s.picks?.[k] === o) : [];
          return (
            <li key={o}>
              <motion.button
                type="button" onClick={() => pick(o)} aria-disabled={rev || answered} aria-pressed={chosen}
                animate={wrong ? { x: [0, -9, 9, -6, 6, 0] } : right ? { scale: [1, 1.04, 1] } : {}} transition={{ duration: 0.35 }}
                className={`btn-3d flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-3 py-2 text-left text-lg font-bold ${tone} ${(rev && !right && !wrong) || (answered && !chosen && !rev) ? "opacity-60" : ""}`}
              >
                <span className={`grid size-9 shrink-0 place-items-center rounded-xl border-2 text-sm font-extrabold ${right ? "border-mint bg-mint text-night" : wrong ? "border-pink bg-pink text-night" : "border-line text-muted"}`}>{LETTERS[i]}</span>
                <span className="min-w-0 flex-1">
                  {o}
                  {who.length > 0 && <span className="block text-xs font-semibold text-muted">{who.join(", ")}</span>}
                </span>
              </motion.button>
            </li>
          );
        })}
      </ul>
      <ul className="flex flex-wrap justify-center gap-2 text-sm" aria-label="Players">
        {names.map((n, i) => (
          <li key={i} className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 ${rev && s.gained[i] ? "border-mint bg-mint-soft font-bold" : "border-line bg-card"}`}>
            <Face bot={s.bots[i]} index={i} size={24} /> {n} {s.scores[i]}
            {!rev && s.answered[i] && <Check size={14} className="text-lav-text" aria-label="answered" />}
            {rev && s.gained[i] === 2 && <Zap size={14} className="text-lav-text" aria-label="fastest" />}
            {s.streaks[i] > 1 && <span className="inline-flex items-center text-xs"><Flame size={13} className="text-peach" fill="currentColor" aria-hidden="true" />{s.streaks[i]}</span>}
          </li>
        ))}
      </ul>
      <p className="text-center font-semibold" aria-live="polite">
        {rev ? (myPick === s.answer ? (s.gained[me] === 2 ? "Correct, and the fastest! +2" : "Correct! +1") : `The answer was ${s.answer}.`)
          : answered ? "Locked in. Waiting for the others…" : "Pick your answer."}
      </p>
    </Enter>
  );
}

function Face({ bot, index, size }: { bot: boolean; index: number; size: number }) {
  return bot
    ? <span className="grid shrink-0 place-items-center rounded-full bg-lav-soft text-lav-text" style={{ width: size, height: size }}><Bot size={size * 0.6} aria-hidden="true" /></span>
    : <PlayerAvatar index={index} size={size} />;
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [active]);
  return now;
}
