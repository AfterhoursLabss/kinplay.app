"use client";
import { CREW } from "./crew";
import { MAGAZINE, STAGES, type FlipResult, type Side } from "./engine";
import { kalam } from "./font";

/** Tailwind class for the notebook handwriting font. */
export const hand = "font-[family-name:var(--font-kalam)]";

/** What a flip did, in words (for the callout and screen readers). */
export function describe(r: FlipResult, names: Record<Side, string>) {
  // Names can be "You" when playing online: "your turn", "That's your digit".
  const poss = (n: string) => (n === "You" ? "your" : `${n}'s`);
  const ch = (d: number) => `${CREW[d].name} (${d})`;
  const head = `Page ${r.page} ends in ${r.digit}.`;
  const them = names[r.side === "odd" ? "even" : "odd"];
  switch (r.kind) {
    case "wasted": return r.reason === "unused"
      ? `Page ${r.page} ends in ${r.digit}. In a quick game only 0 to 5 are used, so ${poss(names[r.side])} turn is wasted.`
      : `Page ${r.page} ends in ${r.digit}. That's ${poss(them)} number (${r.digit % 2 ? "odd" : "even"}), so ${poss(names[r.side])} turn is wasted.`;
    case "dead-character": return `Page ${r.page} ends in ${r.digit}, but ${ch(r.digit)} is already down. Turn wasted.`;
    case "build": return `${head} ${ch(r.digit)} gets a ${STAGES[r.newStage].toLowerCase()}!`;
    case "armed": return `${head} ${ch(r.digit)} gets a gun. Now load ${MAGAZINE} bullets!`;
    case "load": return r.ammo >= MAGAZINE
      ? `${head} ${ch(r.digit)} loads the last bullet. Ready to fire!`
      : `${head} ${ch(r.digit)} loads a bullet (${r.ammo} of ${MAGAZINE}).`;
    case "shoot": {
      const left = r.left ? `${r.left} bullet${r.left === 1 ? "" : "s"} left.` : "Out of bullets, load again.";
      return r.target === undefined
        ? `${head} ${ch(r.digit)} fires! ${names[r.side] === "You" ? "Choose" : `${names[r.side]}, choose`} a target.`
        : `${head} ${ch(r.digit)} took down ${ch(r.target)}. Pew! ${left}`;
    }
  }
}

export function Switch({ label, help, on, onChange }: { label: string; help: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div><p className="font-semibold">{label}</p><p className="text-sm text-muted">{help}</p></div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? "bg-lav-strong" : "bg-line"}`}>
        <span className={`absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform ${on ? "translate-x-6" : ""}`} />
      </button>
    </div>
  );
}

/** The closed handbook on the desk, with a handwritten title. */
export function ClosedBook() {
  return (
    <div className="mx-auto w-56 [perspective:900px] sm:w-64" aria-hidden="true">
      <div className="relative aspect-[3/4] [transform:rotateX(28deg)_rotateZ(-6deg)] [transform-style:preserve-3d]">
        <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-md bg-[repeating-linear-gradient(0deg,var(--color-card)_0_2px,var(--color-line)_2px_3px)]" />
        <div className="absolute inset-0 rounded-md bg-lav-strong shadow-[0_24px_36px_-14px_rgba(41,38,56,0.6)]">
          <div className="absolute inset-y-0 left-0 w-4 rounded-l-md bg-[color-mix(in_srgb,var(--color-lav-strong)_70%,var(--color-night))]" />
          <div className={`absolute inset-x-6 top-8 rotate-[-3deg] rounded-sm bg-sun px-3 py-3 text-center text-night shadow ${hand}`}>
            <p className="text-3xl font-bold leading-none">Page Wars</p>
            <p className="mt-1 text-xs">The Official Handbook</p>
            <p className="mt-2 border-t border-dashed border-night/30 pt-1 text-left text-xs">Name: last bench</p>
          </div>
          <div className="absolute -bottom-6 left-[60%] h-10 w-2.5 bg-pink [clip-path:polygon(0_0,100%_0,100%_100%,50%_80%,0_100%)]" />
        </div>
      </div>
    </div>
  );
}

/** Wooden school desk around the game, with an eraser and a sharpener lying about. */
export function Desk({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${kalam.variable} relative -mx-4 overflow-x-clip rounded-none px-3 py-5 sm:mx-0 sm:rounded-[2rem] sm:px-6`}
      style={{
        background: "repeating-linear-gradient(92deg, color-mix(in srgb, var(--color-peach) 55%, var(--color-cream)) 0 18px, color-mix(in srgb, var(--color-peach) 70%, var(--color-cream)) 18px 22px, color-mix(in srgb, var(--color-peach) 50%, var(--color-cream)) 22px 47px)",
      }}
    >
      <svg className="pointer-events-none absolute bottom-3 left-3 hidden w-14 sm:block" viewBox="0 0 60 30" aria-hidden="true">
        <rect x="2" y="6" width="56" height="20" rx="4" fill="#FFB7C5" stroke="#292638" strokeWidth="2" />
        <rect x="2" y="6" width="22" height="20" rx="4" fill="#A8D8C8" stroke="#292638" strokeWidth="2" />
      </svg>
      <svg className="pointer-events-none absolute right-4 top-3 hidden w-8 sm:block" viewBox="0 0 30 30" aria-hidden="true">
        <rect x="4" y="6" width="22" height="18" rx="3" fill="#C9C1FB" stroke="#292638" strokeWidth="2" />
        <circle cx="15" cy="15" r="4" fill="#FFF9F3" stroke="#292638" strokeWidth="2" />
      </svg>
      {children}
    </div>
  );
}

