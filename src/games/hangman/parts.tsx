"use client";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { LETTERS, lettersOf, type Round } from "./engine";

/** The word as tiles. Words never break in the middle: long ones shrink, and phrases wrap between words. */
export function WordTiles({ round, reveal = false }: { round: Round; reveal?: boolean }) {
  const open = (c: string) => reveal || round.used.includes(c);
  const parts = round.word.toUpperCase().match(/[A-Z]+-?/g) ?? [];
  const spoken = parts.map((p) => [...p].map((c) => (c === "-" ? "hyphen" : open(c) ? c : "blank")).join(" ")).join(", space, ");
  return (
    <div className="flex w-full flex-wrap justify-center gap-x-5 gap-y-2" role="img" aria-label={reveal ? round.word : `Word: ${spoken}`}>
      {parts.map((p, i) => {
        const size = p.length > 9 ? "text-xl sm:text-3xl" : "text-2xl sm:text-3xl";
        return (
          <span key={i} className="grid min-w-0 gap-1 sm:gap-1.5" style={{ gridTemplateColumns: `repeat(${p.length}, minmax(0, 2.5rem))` }}>
            {[...p].map((c, j) => c === "-" ? (
              <span key={j} className={`grid h-11 place-items-center font-display font-extrabold ${size}`}>-</span>
            ) : (
              <span key={j} className={`grid h-11 place-items-center border-b-4 font-display font-extrabold ${size} ${open(c) ? "border-(--mint-edge)" : "border-muted"}`}>
                {open(c) && (
                  <motion.span
                    initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 18 }}
                    className={reveal && !round.used.includes(c) ? "text-suit-red" : ""}
                  >
                    {c}
                  </motion.span>
                )}
              </span>
            ))}
          </span>
        );
      })}
    </div>
  );
}

/** A to Z. Used letters keep their place and show a tick or a cross. */
export function Keyboard({ round, onLetter }: { round: Round; onLetter: (letter: string) => void }) {
  const inWord = lettersOf(round.word);
  return (
    <div className="grid grid-cols-6 gap-1.5 min-[360px]:grid-cols-7 sm:grid-cols-9 sm:gap-2" role="group" aria-label="Letters">
      {LETTERS.map((l) => {
        const used = round.used.includes(l), right = used && inWord.includes(l);
        const look = !used ? "border-line bg-card text-ink [--edge:var(--line)]"
          : right ? "border-(--mint-edge) bg-mint text-night [--edge:var(--mint-edge)]"
          : "border-(--pink-edge) bg-pink text-night opacity-60 [--edge:var(--pink-edge)]";
        const Mark = right ? Check : X;
        return (
          <button
            key={l} type="button" aria-disabled={used} aria-label={used ? `${l}, ${right ? "correct" : "wrong"}` : l} onClick={() => onLetter(l)}
            className={`btn-3d relative grid h-11 place-items-center rounded-xl border-2 font-display text-xl font-extrabold [--depth:3px] sm:h-14 sm:text-2xl ${look}`}
          >
            {l}
            {used && <Mark size={12} strokeWidth={4} className="absolute right-0.5 top-0.5" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

export function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className={`min-w-0 rounded-2xl px-2 py-1.5 text-center ${tone}`}>
      <dt className="text-xs font-bold text-muted">{label}</dt>
      <dd className="font-display text-xl font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}
