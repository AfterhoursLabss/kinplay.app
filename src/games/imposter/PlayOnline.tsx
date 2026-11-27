"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Eye, Send, Timer, Vote } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import Segmented from "@/components/game/Segmented";
import Select from "@/components/game/Select";
import OnlineRoom, { type Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { button, input, panel } from "@/lib/ui";
import { CLUE_MAX, imposterOnline, nextRound, type ImpMove, type ImpSecret, type ImpState, type ImpView } from "./online";
import { ALL_CATEGORIES, LEVELS, wordCategories, type Level } from "./words";

/** Imposter with friends, each on their own phone. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={imposterOnline} title="Imposter online" initialCode={initialCode} onExit={onExit}
      blurb="3 to 12 players, each on their own phone. Everyone sees their secret word, types one clue in turn, then votes for the imposter."
      settings={(opts, set) => set ? (
        <>
          <Select label="Category" value={opts.category} onChange={(v) => set({ category: v })}>
            {[ALL_CATEGORIES, ...wordCategories.map((c) => c.name)].map((c) => <option key={c}>{c}</option>)}
          </Select>
          <Segmented label="Difficulty" options={LEVELS} value={(LEVELS as readonly string[]).includes(opts.level) ? opts.level : "Easy"} onChange={(v: Level) => set({ level: v })} />
          <Segmented label="Imposters" options={[1, 2, 3, 4, 5] as const} value={([1, 2, 3, 4, 5] as number[]).includes(opts.imposters) ? (opts.imposters as 1) : 1} onChange={(v) => set({ imposters: v })} />
          <p className="-mt-3 text-sm text-muted">Capped at fewer than half the players.</p>
          <Segmented label="Tell imposters their role" options={["Yes", "Sneaky mode"] as const} value={opts.tell === false ? "Sneaky mode" : "Yes"} onChange={(v) => set({ tell: v === "Yes" })} />
        </>
      ) : <p className="font-bold">{opts.category} · {opts.level} · {opts.imposters} imposter{opts.imposters > 1 ? "s" : ""}{opts.tell === false ? " · sneaky mode" : ""}</p>}
    >
      {(room) => <Table room={room} />}
    </OnlineRoom>
  );
}

function Table({ room }: { room: Room<ImpView, ImpSecret, ImpMove, ImpState> }) {
  const { view: s, secret, seats, me } = room;
  const names = seats.map((x, i) => (i === me ? "You" : x.name));
  const mine = secret?.round === s.round ? secret : null;
  const now = useNow(s.phase !== "reveal");
  const secs = s.until ? Math.max(0, Math.ceil((room.local(s.until) - now) / 1000)) : null;
  const [clue, setClue] = useState("");
  const [flipped, setFlipped] = useState(false);

  // Sounds as the phase changes.
  const lastPhase = useRef(`${s.round}-${s.phase}`);
  useEffect(() => {
    const k = `${s.round}-${s.phase}`;
    if (k === lastPhase.current) return;
    lastPhase.current = k;
    if (s.phase === "reveal") (s.caught === (s.imposters?.includes(me) ? false : true) ? sfx.win : sfx.wrong)();
    else sfx.flip();
  }, [s.round, s.phase, s.caught, s.imposters, me]);
  const myClueTurn = s.phase === "clues" && s.order[s.clueTurn] === me;
  const lastClueTurn = useRef(-1);
  useEffect(() => { if (myClueTurn && lastClueTurn.current !== s.clueTurn) { lastClueTurn.current = s.clueTurn; sfx.go(); } }, [myClueTurn, s.clueTurn]);

  const timer = secs !== null && s.phase !== "reveal" && (
    <span className="inline-flex items-center gap-1 text-sm font-bold text-muted"><Timer size={16} aria-hidden="true" />{secs}s</span>
  );
  const clueList = s.clues.length > 0 && (
    <ol className="grid gap-2" aria-label="Clues">
      {s.clues.map((c, k) => (
        <li key={k} className="flex items-center gap-3 rounded-2xl border-2 border-line bg-card px-3 py-2">
          <PlayerAvatar index={c.seat} size={30} />
          <span className="w-20 shrink-0 truncate text-sm font-bold">{names[c.seat]}</span>
          <span className={`min-w-0 flex-1 break-words font-semibold ${c.text === "(no clue)" ? "text-muted" : ""}`}>{c.text}</span>
        </li>
      ))}
    </ol>
  );

  if (s.phase === "words") {
    return (
      <Enter key={`w${s.round}`} className="grid gap-4 text-center">
        <div className="flex items-center justify-between"><span className="font-bold">Round {s.round}</span>{timer}</div>
        <p className="font-semibold text-muted">Tap the card to see your secret word. Keep it to yourself.</p>
        {me >= 0 && mine && (
          <button type="button" aria-pressed={flipped} aria-label={flipped ? "Hide my word" : "Reveal my word"} onClick={() => { sfx.flip(); setFlipped(!flipped); }} className="block w-full [perspective:1000px]">
            <span className={`relative block h-72 w-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:duration-0 ${flipped ? "[transform:rotateY(180deg)]" : ""}`}>
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[2rem] bg-lav-strong text-white shadow-[0_6px_0_0_var(--lav-edge)] [backface-visibility:hidden]">
                <Eye size={48} strokeWidth={1.75} aria-hidden="true" />
                <span className="font-display text-2xl font-extrabold">Tap to reveal</span>
              </span>
              <span aria-hidden={!flipped} className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[2rem] border-2 border-line bg-card p-6 shadow-[0_6px_0_0_var(--line)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                {mine.imposter && <span className="mb-1 rounded-full bg-pink px-4 py-1.5 text-sm font-bold text-night">You are the imposter. Blend in.</span>}
                <span className="text-sm font-semibold text-muted">Your word</span>
                <span className="break-words font-display text-5xl font-extrabold text-lav-text">{mine.word}</span>
                {mine.hint && <span className="mt-2 text-lg">Hint: <span className="text-muted">{mine.hint}</span></span>}
                <span className="text-sm text-muted">{mine.category} · {mine.level}</span>
              </span>
            </span>
          </button>
        )}
        {me >= 0 && (
          <button type="button" className={button("primary", "xl", "w-full")} disabled={s.ready[me] || !flipped} onClick={() => { sfx.select(); setFlipped(false); room.send({ t: "ready", round: s.round }); }}>
            {s.ready[me] ? "Ready. Waiting for the others…" : "Got it, I'm ready"}
          </button>
        )}
        <Roster names={names} done={s.ready} doneLabel="ready" />
      </Enter>
    );
  }

  if (s.phase === "clues") {
    const turnSeat = s.order[s.clueTurn];
    return (
      <Enter key={`c${s.round}`} className="grid gap-4">
        <div className="flex items-center justify-between"><span className="font-bold">Clues · {s.clueTurn + 1} of {s.order.length}</span>{timer}</div>
        {mine && <p className="rounded-2xl bg-lav-soft px-4 py-2 text-center text-sm">Your word: <span className="font-bold">{mine.word}</span>{mine.imposter ? " (you’re the imposter)" : ""}</p>}
        {clueList}
        {myClueTurn ? (
          <form className={`${panel} grid gap-3 !p-4`} onSubmit={(e) => { e.preventDefault(); const t = clue.trim(); if (!t) return; sfx.select(); room.send({ t: "clue", round: s.round, turn: s.clueTurn, text: t }); setClue(""); }}>
            <label className="grid gap-2">
              <span className="font-display text-lg font-bold">Your clue</span>
              <input className={input} value={clue} maxLength={CLUE_MAX} autoFocus placeholder="One word or a short hint" onChange={(e) => setClue(e.target.value)} />
            </label>
            <button type="submit" className={button("primary", "lg", "w-full")} disabled={!clue.trim()}><Send size={18} aria-hidden="true" /> Send clue</button>
          </form>
        ) : (
          <p className="flex items-center justify-center gap-2 text-center font-semibold text-muted" aria-live="polite">
            <PlayerAvatar index={turnSeat} size={28} /> {names[turnSeat]} {names[turnSeat] === "You" ? "are" : "is"} thinking of a clue…
          </p>
        )}
      </Enter>
    );
  }

  if (s.phase === "vote") {
    const myVote = me >= 0 && s.voted[me];
    return (
      <Enter key={`v${s.round}`} className="grid gap-4">
        <div className="flex items-center justify-between"><span className="font-bold">Who&apos;s the imposter?</span>{timer}</div>
        {clueList}
        <p className="text-center font-semibold" aria-live="polite">{myVote ? "Vote in. Waiting for the others…" : "Tap the player you think is the imposter."}</p>
        <ul className="grid grid-cols-2 gap-2">
          {names.map((n, i) => (
            <li key={i}>
              <button type="button" disabled={me < 0 || myVote || i === me} onClick={() => { sfx.select(); room.send({ t: "vote", round: s.round, target: i }); }}
                className={button("ghost", "md", "w-full !justify-start")}>
                <PlayerAvatar index={i} size={28} /> <span className="min-w-0 flex-1 truncate text-left">{n}</span>
                {s.voted[i] && <Check size={16} className="text-lav-text" aria-label="has voted" />}
              </button>
            </li>
          ))}
        </ul>
      </Enter>
    );
  }

  // Reveal.
  const imposters = s.imposters ?? [];
  const iWasImposter = imposters.includes(me);
  const iWon = me >= 0 && (iWasImposter ? !s.caught : !!s.caught);
  const counts = names.map((_, i) => (s.votes ?? []).filter((v) => v === i).length);
  return (
    <Enter key={`r${s.round}`} className="grid gap-5 text-center">
      <div className={`rounded-[2rem] border-2 p-4 ${iWon ? "border-mint bg-mint-soft" : "border-pink bg-pink-soft"}`}>
        <p className="font-display text-2xl font-extrabold">{s.caught ? "Caught! The crew wins." : "The imposter got away!"}</p>
        <p className="mt-1 text-muted">{imposters.length > 1 ? "The imposters were" : "The imposter was"} <span className="font-bold text-ink">{imposters.map((i) => names[i]).join(" & ")}</span></p>
      </div>
      {s.words && (
        <dl className="grid grid-cols-2 gap-3 text-left">
          <div className="rounded-3xl bg-mint-soft p-4"><dt className="text-sm font-semibold text-muted">Crew word</dt><dd className="font-display text-xl font-bold">{s.words.crew}</dd></div>
          <div className="rounded-3xl bg-pink-soft p-4"><dt className="text-sm font-semibold text-muted">Imposter word</dt><dd className="font-display text-xl font-bold">{s.words.imposter}</dd></div>
        </dl>
      )}
      <ul className="grid gap-2 text-left" aria-label="Votes and scores">
        {names.map((n, i) => (
          <li key={i} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${imposters.includes(i) ? "border-pink" : "border-line"} bg-card`}>
            <PlayerAvatar index={i} size={30} />
            <span className="min-w-0 flex-1 truncate font-bold">{n}{imposters.includes(i) ? " (imposter)" : ""}</span>
            <span className="inline-flex items-center gap-1 text-sm text-muted"><Vote size={14} aria-hidden="true" />{counts[i]}</span>
            <span className="w-14 text-right font-display text-lg font-extrabold tabular-nums">{s.scores[i]} pt</span>
          </li>
        ))}
      </ul>
      {room.hostRun ? (
        <div className="grid gap-3">
          <button type="button" className={button("primary", "xl", "w-full")} onClick={() => { sfx.select(); setFlipped(false); room.hostRun!(nextRound); }}>Next round</button>
          {room.backToLobby && <button type="button" className={button("ghost", "md", "w-full")} onClick={room.backToLobby}>Back to lobby</button>}
        </div>
      ) : <p className="font-semibold text-muted">Waiting for the host to start the next round…</p>}
    </Enter>
  );
}

function Roster({ names, done, doneLabel }: { names: string[]; done: boolean[]; doneLabel: string }) {
  return (
    <ul className="flex flex-wrap justify-center gap-2 text-sm" aria-label="Players">
      {names.map((n, i) => (
        <li key={i} className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 ${done[i] ? "border-mint bg-mint-soft font-bold" : "border-line bg-card"}`}>
          <PlayerAvatar index={i} size={24} /> {n}{done[i] && <Check size={14} aria-label={doneLabel} />}
        </li>
      ))}
    </ul>
  );
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [active]);
  return now;
}
