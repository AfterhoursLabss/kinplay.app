"use client";
import { Plus, X } from "lucide-react";
import { button, input } from "@/lib/ui";
import { CUSTOM_CATEGORY, type WordEntry } from "./words";

export interface CustomPair { word: string; related: string; hint: string; relatedHint: string }

export const emptyPair = (): CustomPair => ({ word: "", related: "", hint: "", relatedHint: "" });
const MAX_PAIRS = 10;

/** Pairs where both words are filled in and differ. Duplicates are dropped. */
export function customEntries(pairs: CustomPair[]): WordEntry[] {
  const seen = new Set<string>();
  const out: WordEntry[] = [];
  for (const p of pairs) {
    const word = p.word.trim();
    const related = p.related.trim();
    if (!word || !related || word.toLowerCase() === related.toLowerCase()) continue;
    const key = `${CUSTOM_CATEGORY}|${word.toLowerCase()}|${related.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ key, word, related, hint: p.hint.trim() || undefined, relatedHint: p.relatedHint.trim() || undefined });
  }
  return out;
}

const label = "grid gap-1.5 text-sm font-semibold";

/** Editor for the "Custom words" category: the crew word and the imposter word, plus optional hints. */
export default function CustomPairs({ pairs, onChange }: { pairs: CustomPair[]; onChange: (p: CustomPair[]) => void }) {
  const set = (i: number, patch: Partial<CustomPair>) => onChange(pairs.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  return (
    <fieldset className="grid gap-3">
      <legend className="font-display text-lg font-bold">Your word pairs</legend>
      <p className="text-sm text-muted">Enter the word the crew gets and a similar word for the imposter. Add more pairs to play several rounds without repeats.</p>
      <ul className="grid gap-3">
        {pairs.map((p, i) => {
          const same = p.word.trim() !== "" && p.word.trim().toLowerCase() === p.related.trim().toLowerCase();
          return (
            <li key={i} className="grid gap-3 rounded-2xl border-2 border-line bg-cream p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-muted">Pair {i + 1}</span>
                <button
                  type="button" aria-label={`Remove pair ${i + 1}`} disabled={pairs.length <= 1}
                  onClick={() => onChange(pairs.filter((_, j) => j !== i))}
                  className="btn-3d grid size-9 place-items-center rounded-xl border-2 border-line bg-card text-ink [--depth:2px] [--edge:var(--line)] disabled:opacity-40"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={label}>
                  Crew word
                  <input className={input} value={p.word} maxLength={30} placeholder="e.g. Tea" onChange={(e) => set(i, { word: e.target.value })} />
                </label>
                <label className={label}>
                  Imposter word
                  <input className={input} value={p.related} maxLength={30} placeholder="e.g. Coffee" onChange={(e) => set(i, { related: e.target.value })} />
                </label>
              </div>
              {same && <p role="alert" className="w-fit rounded-xl bg-pink-soft px-3 py-1.5 text-sm font-semibold">The two words need to be different.</p>}
              <details>
                <summary className="text-sm font-semibold text-lav-text">Add hints (optional)</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className={label}>
                    Crew hint
                    <input className={input} value={p.hint} maxLength={60} onChange={(e) => set(i, { hint: e.target.value })} />
                  </label>
                  <label className={label}>
                    Imposter hint
                    <input className={input} value={p.relatedHint} maxLength={60} onChange={(e) => set(i, { relatedHint: e.target.value })} />
                  </label>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      <button
        type="button" disabled={pairs.length >= MAX_PAIRS} onClick={() => onChange([...pairs, emptyPair()])}
        className={button("ghost", "md", "w-full")}
      >
        <Plus size={18} aria-hidden="true" /> Add another pair
      </button>
    </fieldset>
  );
}
