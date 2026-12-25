"use client";
import { useState, type FormEvent } from "react";
import { Check, Flag, Pencil, Trophy, WifiOff, X } from "lucide-react";
import Enter from "@/components/game/Enter";
import PlayerAvatar from "@/components/game/PlayerAvatar";
import { hasBadWord } from "@/lib/badWords";
import { sfx } from "@/lib/feedback";
import { button, input } from "@/lib/ui";
import { MAX_GUESS, cleanGuess, standings, type ScribbleView, type Verdict } from "./online";
import type { Word } from "./words";

export interface Player { name: string; me: boolean; away: boolean }
export const names = (list: string[]) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`);
const card = "rounded-3xl border border-line bg-card p-4";

/** "Asha draws first", before the first turn. */
export function WhoStarts({ player, seat }: { player: Player; seat: number }) {
  return (
    <Enter key="first" className="mx-auto grid max-w-md justify-items-center gap-4 py-8 text-center">
      <PlayerAvatar index={seat} size={112} />
      <p className="font-display text-3xl font-extrabold" role="status">{player.me ? "You draw first" : `${player.name} draws first`}</p>
      <p className="text-muted">Then everyone takes a turn, in the order you joined.</p>
    </Enter>
  );
}

/** The drawer picks one of five words. */
export function Choose({ words, onPick }: { words: Word[]; onPick: (i: number) => void }) {
  const [picked, setPicked] = useState(false);
  return (
    <Enter key="choose" className={`${card} grid gap-3`}>
      <p className="text-center font-display text-xl font-extrabold">Pick a word to draw</p>
      <div className="grid gap-2.5">
        {words.map((w, i) => (
          <button key={w.word} type="button" disabled={picked} className={button("ghost", "md", "w-full !justify-between text-left")} onClick={() => { sfx.select(); setPicked(true); onPick(i); }}>
            <span className="font-display text-lg font-extrabold">{w.word}</span>
            <span className="text-sm font-semibold text-muted">{w.category}</span>
          </button>
        ))}
      </div>
    </Enter>
  );
}

export function Waiting({ player, seat }: { player: Player; seat: number }) {
  return (
    <div className="grid aspect-[4/3] place-content-center justify-items-center gap-3 rounded-3xl border-2 border-dashed border-line p-4 text-center">
      <PlayerAvatar index={seat} size={72} />
      <p className="font-display text-xl font-extrabold" role="status">{player.name} is choosing a word</p>
      <p className="text-muted">Get ready to guess.</p>
    </div>
  );
}

const REASONS = { guessed: "Everyone guessed it.", time: "Time's up.", left: "The drawer dropped off.", stopped: "The host ended this turn." };

/** The word and who earned what. */
export function TurnResult({ v, players, secs }: { v: ScribbleView; players: Player[]; secs: number | null }) {
  const rows = v.gained.map((points, seat) => ({ points, seat })).filter((r) => r.points > 0).sort((a, b) => b.points - a.points);
  return (
    <Enter key={`result-${v.turn}`} className={`${card} grid gap-3 text-center`}>
      <div role="status">
        <p className="text-sm font-bold text-muted">{v.reason && REASONS[v.reason]} The word was</p>
        <p className="font-display text-3xl font-extrabold text-lav-text">{v.word}</p>
      </div>
      {rows.length ? (
        <ul className="grid gap-1.5">
          {rows.map((r) => (
            <li key={r.seat} className="flex items-center gap-3 rounded-2xl bg-mint-soft px-3 py-1.5 text-left font-bold">
              <PlayerAvatar index={r.seat} size={28} />
              <span className="min-w-0 flex-1 truncate">{players[r.seat].me ? "You" : players[r.seat].name}{r.seat === v.drawer && <span className="font-semibold text-muted"> (drew)</span>}</span>
              <span className="tabular-nums">+{r.points}</span>
            </li>
          ))}
        </ul>
      ) : <p className="font-semibold text-muted">Nobody guessed it. No points this turn.</p>}
      {secs !== null && v.aloneAt === null && <p className="text-sm font-semibold text-muted">Moving on in {secs}s</p>}
    </Enter>
  );
}

/** Shown to the host when someone reports the drawing. */
export function Report({ who, onStop, onKeep }: { who: string; onStop: () => void; onKeep: () => void }) {
  return (
    <div role="alert" className="grid gap-3 rounded-3xl bg-pink-soft p-4 text-center">
      <p className="font-bold">{who} reported this drawing. Is the word or a letter written on it?</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={button("pink", "md")} onClick={onStop}>End turn</button>
        <button type="button" className={button("ghost", "md")} onClick={onKeep}>Keep going</button>
      </div>
    </div>
  );
}

const VERDICTS: Record<Verdict, { text: string; cls: string }> = {
  correct: { text: "Correct!", cls: "bg-mint-soft" },
  close: { text: "Close! One letter off", cls: "bg-sun-soft" },
  wrong: { text: "Wrong, try again", cls: "bg-pink-soft" },
};

/** The guess box and everyone's guesses, newest first so they stay next to the box. */
export function Chat({ v, players, me, close, word, onGuess, onReport }: {
  v: ScribbleView; players: Player[]; me: number; close: number[]; /** The word, once this player knows it. */ word: string | null;
  onGuess: (text: string) => void; onReport: () => void;
}) {
  const [text, setText] = useState("");
  const [warn, setWarn] = useState("");
  const inGame = me >= 0 && v.playing[me];
  const guessing = inGame && v.phase === "draw" && me !== v.drawer && !v.guessed[me];
  const lastMine = v.chat.findLast?.((c) => c.seat === me) ?? [...v.chat].reverse().find((c) => c.seat === me);
  const verdict: Verdict | null = !lastMine || me === v.drawer ? null : lastMine.text === null ? "correct" : close.includes(lastMine.id) ? "close" : "wrong";

  function submit(e: FormEvent) {
    e.preventDefault();
    const guess = cleanGuess(text);
    if (!guess || !guessing) return;
    if (hasBadWord(guess)) { sfx.wrong(); setWarn("Please keep it friendly."); return; }
    setWarn("");
    setText("");
    onGuess(guess);
  }

  const status = warn ? { text: warn, cls: "bg-pink-soft" }
    : verdict && v.phase === "draw" ? { ...VERDICTS[verdict], text: verdict === "correct" ? `Correct! +${v.gained[me]}${word ? `, it's ${word}` : ""}` : `${lastMine!.text}: ${VERDICTS[verdict].text}` } : null;

  return (
    <section aria-label="Guesses" className={`${card} grid content-start gap-3 lg:h-full`}>
      {guessing && (
        <form onSubmit={submit} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 lg:grid-cols-1">
          <input
            className={input} value={text} maxLength={MAX_GUESS} placeholder="Type your guess" aria-label="Your guess" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send"
            onChange={(e) => { setText(e.target.value); setWarn(""); }}
          />
          <button type="submit" className={button("primary", "md", "!px-4")} data-sfx="off">Guess</button>
        </form>
      )}
      <div aria-live="polite">
        {status ? <p className={`break-words rounded-2xl px-3 py-2 text-center font-bold ${status.cls}`}>{status.text}</p>
          : !inGame ? <p className="text-center text-sm font-semibold text-muted">You&apos;re watching this game.</p>
          : me === v.drawer && v.phase === "draw" ? <p className="text-center text-sm font-semibold text-muted">You can read the guesses, but not type.</p> : null}
      </div>
      <ul className="grid max-h-44 content-start gap-1.5 overflow-y-auto lg:max-h-80">
        {[...v.chat].reverse().map((c) => (
          <li key={c.id} className={`flex items-center gap-2 rounded-2xl px-3 py-1.5 text-sm ${c.text === null ? "bg-mint-soft font-bold" : "bg-cream"}`}>
            {c.text === null
              ? <><Check size={16} className="shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{players[c.seat].me ? "You" : players[c.seat].name} guessed it</span></>
              : <span className="min-w-0 break-words"><span className="font-bold">{players[c.seat].me ? "You" : players[c.seat].name}:</span> {c.text}</span>}
            {c.seat === me && close.includes(c.id) && <span className="ml-auto shrink-0 rounded-full bg-sun-soft px-2 py-0.5 text-xs font-bold">Close</span>}
          </li>
        ))}
        {!v.chat.length && <li className="py-2 text-center text-sm text-muted">Guesses show up here.</li>}
      </ul>
      {inGame && me !== v.drawer && v.phase === "draw" && (
        <button type="button" disabled={v.reported[me]} className={button("ghost", "sm", "w-full !min-h-11")} onClick={() => { sfx.tap(); onReport(); }}>
          <Flag size={16} aria-hidden="true" /> {v.reported[me] ? "Reported to the host" : "Report drawing"}
        </button>
      )}
    </section>
  );
}

/** Everyone's score, best first. The host can remove a player here. */
export function Scores({ v, players, onRemove }: { v: ScribbleView; players: Player[]; onRemove: ((seat: number) => void) | null }) {
  const [asking, setAsking] = useState<number | null>(null);
  return (
    <section aria-label="Scores" className={`${card} !p-3`}>
      <p className="px-1 font-display text-lg font-bold">Scores</p>
      <ol className="mt-1.5 grid gap-1.5">
        {standings(v).map(({ seat, score, place }) => {
          const p = players[seat];
          return (
            <li key={seat} className={`grid gap-2 rounded-2xl px-2 py-1.5 ${v.guessed[seat] ? "bg-mint-soft" : "bg-cream"}`}>
              <div className="flex min-h-9 items-center gap-2">
                <span className="w-4 shrink-0 text-center text-sm font-bold text-muted">{place}</span>
                <PlayerAvatar index={seat} size={28} className="shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm font-bold ${p.away ? "text-muted" : ""}`}>{p.name}{p.me ? " (you)" : ""}</span>
                  <span className="block text-sm font-semibold tabular-nums text-muted">{score}</span>
                </span>
                {seat === v.drawer && v.phase !== "over" && <Pencil size={16} className="shrink-0 text-lav-text" aria-label="Drawing" />}
                {v.guessed[seat] && <Check size={16} className="shrink-0" aria-label="Guessed it" />}
                {p.away && <WifiOff size={16} className="shrink-0 text-muted" aria-label="Offline" />}
                {onRemove && !p.me && asking !== seat && (
                  <button type="button" aria-label={`Remove ${p.name}`} className="grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:text-ink md:-mr-2" onClick={() => setAsking(seat)}><X size={16} aria-hidden="true" /></button>
                )}
              </div>
              {asking === seat && onRemove && (
                <div className="grid gap-2">
                  <p className="text-sm font-semibold">Remove {p.name}? They can&apos;t come back to this room.</p>
                  <div className="flex flex-wrap gap-2 pb-1">
                    <button type="button" className={button("pink", "sm", "flex-1")} onClick={() => { sfx.tap(); setAsking(null); onRemove(seat); }}>Remove</button>
                    <button type="button" className={button("ghost", "sm", "flex-1")} onClick={() => setAsking(null)}>Cancel</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** The final ranking, for the results card. */
export function Ranking({ v, players }: { v: ScribbleView; players: Player[] }) {
  return (
    <ol className="grid gap-2 text-left">
      {standings(v).map(({ seat, score, place }) => (
        <li key={seat} className={`flex min-h-12 items-center gap-3 rounded-2xl px-3 py-1.5 font-bold ${place === 1 ? "bg-sun-soft" : "bg-cream"}`}>
          <span className="grid w-6 shrink-0 place-items-center">{place === 1 ? <Trophy size={18} aria-label="1st" /> : place}</span>
          <PlayerAvatar index={seat} size={32} />
          <span className="min-w-0 flex-1 truncate">{players[seat].name}{players[seat].me ? " (you)" : ""}</span>
          <span className="tabular-nums">{score}</span>
        </li>
      ))}
    </ol>
  );
}
