"use client";
import { X } from "lucide-react";
import { button, input } from "@/lib/ui";

/** Editable list of player names, shared by the pass-and-play games. */
export default function PlayerSetup({ names, onChange, min, max }: {
  names: string[]; onChange: (n: string[]) => void; min: number; max: number;
}) {
  const set = (i: number, v: string) => onChange(names.map((n, j) => (j === i ? v : n)));
  return (
    <fieldset>
      <legend className="font-display text-lg font-bold">Players ({names.length})</legend>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {names.map((n, i) => (
          <li key={i} className="flex gap-2">
            <input
              className={input} value={n} maxLength={16} aria-label={`Player ${i + 1} name`}
              onChange={(e) => set(i, e.target.value)}
            />
            <button
              type="button" aria-label={`Remove player ${i + 1}`} disabled={names.length <= min}
              onClick={() => onChange(names.filter((_, j) => j !== i))}
              className="btn-3d grid size-12 shrink-0 place-items-center rounded-2xl border-2 border-line bg-card text-ink [--depth:3px] [--edge:var(--line)] disabled:opacity-40"
            ><X size={16} aria-hidden="true" /></button>
          </li>
        ))}
      </ul>
      <button
        type="button" disabled={names.length >= max} className={`${button("ghost", "md")} mt-4 w-full`}
        onClick={() => onChange([...names, `Player ${names.length + 1}`])}
      >+ Add player</button>
    </fieldset>
  );
}

/** Falls back to "Player N" for blank names. */
export const cleanNames = (names: string[]) => names.map((n, i) => n.trim() || `Player ${i + 1}`);
