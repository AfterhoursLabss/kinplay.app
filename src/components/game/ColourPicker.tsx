"use client";
import { Check } from "lucide-react";
import { COLOURS, COLOUR_NAMES, PAINT, type Colour } from "@/lib/colours";

/** Colour swatches, the usual six or all eight (`colours={COLOURS_8}`); colours taken by someone else can't be picked. */
export function ColourPicker({ value, taken, onChange, label, colours = COLOURS }: { value: Colour | null; taken: readonly (Colour | null)[]; onChange: (c: Colour) => void; label: string; colours?: readonly Colour[] }) {
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className={`grid gap-2 ${colours.length > 6 ? "max-w-56 grid-cols-4" : "max-w-80 grid-cols-6"}`} role="radiogroup" aria-label={label}>
        {colours.map((c) => {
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
