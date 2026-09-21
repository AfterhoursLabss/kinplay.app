"use client";

/** Chunky single-choice chips, used for small option sets. */
export default function Segmented<T extends string | number>({ label, options, value, onChange, format = String }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; format?: (v: T) => string;
}) {
  return (
    <fieldset>
      <legend className="font-display text-lg font-bold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2.5 pb-1">
        {options.map((o) => {
          const on = o === value;
          return (
            <button
              key={String(o)} type="button" aria-pressed={on} onClick={() => onChange(o)}
              className={`btn-3d min-h-12 min-w-14 flex-1 rounded-2xl border-2 px-4 font-bold [--depth:3px] ${
                on ? "border-lav-strong bg-lav-strong text-white [--edge:var(--lav-edge)]" : "border-line bg-card text-ink [--edge:var(--line)]"
              }`}
            >
              {format(o)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
