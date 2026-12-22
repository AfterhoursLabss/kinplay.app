"use client";
import { Check } from "lucide-react";
import { COLOURS, COLOUR_NAMES, PAINT, type Colour } from "@/lib/colours";

/** Six colour swatches; colours taken by someone else can't be picked. */
export function ColourPicker({ value, taken, onChange, label }: { value: Colour | null; taken: readonly (Colour | null)[]; onChange: (c: Colour) => void; label: string }) {
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="grid max-w-80 grid-cols-6 gap-2" role="radiogroup" aria-label={label}>
        {COLOURS.map((c) => {
          const on = c === value;
          const off = !on && taken.includes(c);
          return (
            <button
              key={c} type="button" role="radio" aria-checked={on} disabled={off} aria-label={`${COLOUR_NAMES[c]}${off ? " (taken)" : ""}`}
              onClick={() => onChange(c)}
              className={`btn-3d grid aspect-square w-full max-w-12 place-items-center rounded-full border-2 border-night text-night [--depth:3px] disabled:opacity-25 ${on ? "ring-4 ring-lav-text ring-offset-2 ring-offset-card" : ""}`}
              style={{ background: PAINT[c].base, ["--edge" as string]: PAINT[c].edge }}
            >
              {on && <Check size={20} strokeWidth={3} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** A small pawn in a player's colour, for panels and lists. */
export function Chip({ colour, size = 14 }: { colour: Colour; size?: number }) {
  return <span className="inline-block shrink-0 rounded-full border-2 border-night" style={{ width: size, height: size, background: PAINT[colour].base }} aria-hidden="true" />;
}
