"use client";
import { useRef } from "react";
import { motion } from "framer-motion";
import { Crosshair } from "lucide-react";
import { CREW } from "./crew";
import Doodle from "./Doodle";
import { ARMED, MAGAZINE, STAGES, type Character, type Side } from "./engine";

const hand = "font-[family-name:var(--font-kalam)]";

/**
 * One player's notebook page: ruled paper with a red margin, spiral holes and tape, holding a
 * slot per digit. When `targeting`, the living characters are buttons with a crosshair (arrow
 * keys move between them). `shot` is the digit that was just taken down, for the PEW.
 */
export default function Sheet({ side, name, characters, active, targeting = false, onTarget, shot = null, winner = false, instant = false, changed = null }: {
  side: Side; name: string; characters: Character[]; active: boolean; targeting?: boolean;
  onTarget?: (digit: number) => void; shot?: number | null; winner?: boolean; instant?: boolean;
  /** The character the last flip just drew on, which glows for a moment. */
  changed?: number | null;
}) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const alive = characters.filter((c) => c.alive).length;
  const label = side === "odd" ? "Odd" : "Even";

  function onKey(e: React.KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    for (let k = 1; k <= characters.length; k++) {
      const j = (i + dir * k + characters.length * 2) % characters.length;
      if (characters[j].alive) { buttons.current[j]?.focus(); break; }
    }
  }

  return (
    <section
      aria-label={`${name}'s sheet (${label})`}
      className={`relative rounded-md border-2 bg-card px-2 pb-2 pl-8 pt-5 transition-shadow sm:px-3 sm:pb-3 sm:pl-9 sm:pt-6 ${active ? "border-lav-strong shadow-[0_0_0_4px_var(--color-lav-soft)]" : "border-line"} ${hand}`}
      style={{
        backgroundImage: "linear-gradient(90deg, transparent 1.75rem, var(--color-pink) 1.75rem, var(--color-pink) calc(1.75rem + 2px), transparent calc(1.75rem + 2px)), linear-gradient(transparent 23px, color-mix(in srgb, var(--color-lav) 30%, transparent) 23px, color-mix(in srgb, var(--color-lav) 30%, transparent) 24px)",
        backgroundSize: "100% 100%, 100% 24px",
      }}
    >
      {/* Spiral holes and a strip of tape. */}
      <div className="absolute inset-y-3 left-2 flex flex-col justify-around" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => <span key={i} className="size-2.5 rounded-full bg-cream shadow-[inset_0_1px_2px_rgba(41,38,56,0.35)]" />)}
      </div>
      <span className="tape -top-3 right-6 rotate-3" style={{ "--tape": side === "odd" ? "var(--color-lav)" : "var(--color-pink)" } as React.CSSProperties} aria-hidden="true" />

      <header className="flex items-baseline justify-between gap-2">
        <p className="min-w-0 truncate text-lg font-bold leading-tight sm:text-xl">
          {name} <span className={side === "odd" ? "text-lav-text" : "text-suit-red"}>({label})</span>
        </p>
        <p className="shrink-0 text-sm text-muted">{winner ? "Winner!" : active ? (targeting ? "Pick a target" : "Your turn") : `${alive} left`}</p>
      </header>

      <ul className={`mt-1 grid gap-1 ${characters.length > 3 ? "grid-cols-5" : "grid-cols-3"}`}>
        {characters.map((c, i) => {
          const pickable = targeting && c.alive;
          const slot = (
            <>
              <Doodle digit={c.digit} stage={c.stage} alive={c.alive} instant={instant} className="w-full" />
              <span className="block text-center text-base font-bold leading-none">{c.digit}</span>
              {c.alive && c.stage === ARMED ? <Bullets c={c} /> : (
                <span className="block h-4 text-center text-xs leading-4 text-muted">{c.alive ? (c.stage ? STAGES[c.stage].toLowerCase() : "") : "out"}</span>
              )}
            </>
          );
          return (
            <li key={c.digit} className={`relative rounded-lg transition-colors ${changed === c.digit ? "bg-sun-soft" : ""}`}>
              {changed === c.digit && (
                <motion.span key={`new-${c.digit}-${c.stage}-${c.ammo ?? 0}`} className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -rotate-6 rounded-full bg-sun px-1.5 text-xs font-bold text-night"
                  initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ duration: 0.4 }}>new!</motion.span>
              )}
              {pickable ? (
                <button
                  ref={(el) => { buttons.current[i] = el; }} type="button" onClick={() => onTarget?.(c.digit)} onKeyDown={(e) => onKey(e, i)}
                  aria-label={`Shoot ${CREW[c.digit].name}, character ${c.digit}`}
                  className="group relative block w-full cursor-crosshair rounded-lg outline-offset-2 hover:bg-pink-soft focus-visible:bg-pink-soft"
                >
                  {slot}
                  <Crosshair className="absolute left-1/2 top-[38%] size-7 -translate-x-1/2 -translate-y-1/2 text-suit-red opacity-60 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true" />
                </button>
              ) : <div className={targeting && !c.alive ? "opacity-50" : ""}>{slot}</div>}
              {shot === c.digit && (
                <motion.span
                  key={`pew-${c.digit}`} className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -rotate-12 text-lg font-bold text-suit-red"
                  initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.4, 1], opacity: [0, 1, 0] }} transition={{ duration: 1.4, times: [0, 0.3, 1] }}
                  aria-hidden="true"
                >
                  PEW!
                </motion.span>
              )}
              {shot === c.digit && (
                <svg className="pointer-events-none absolute -inset-x-6 top-[30%] h-6 w-[calc(100%+3rem)] overflow-visible" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                  <motion.path d={side === "odd" ? "M100 5 L50 5" : "M0 5 L50 5"} stroke="var(--color-ink)" strokeWidth="1.4" strokeDasharray="4 4" fill="none"
                    initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: 1, opacity: [1, 1, 0] }} transition={{ duration: 0.8 }} />
                </svg>
              )}
            </li>
          );
        })}
      </ul>
      {winner && (
        <motion.div
          className="absolute -right-3 -top-12 grid size-20 rotate-12 place-items-center rounded-full border-4 border-double border-suit-red bg-card/80 text-center text-sm font-bold leading-tight text-suit-red"
          initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}
          aria-hidden="true"
        >
          Excellent!
        </motion.div>
      )}
    </section>
  );
}

/**
 * An armed character's gun: three bullet dots, hollow while loading and filled red once the gun
 * is full and firing, plus a tally mark per takedown.
 */
function Bullets({ c }: { c: Character }) {
  const ammo = c.ammo ?? 0;
  const label = c.ready ? `${ammo} of ${MAGAZINE} bullets left` : `${ammo} of ${MAGAZINE} bullets loaded`;
  return (
    <span className="flex h-4 items-center justify-center gap-1" role="img" aria-label={`${label}${c.kills ? `, ${c.kills} takedowns` : ""}`}>
      {Array.from({ length: MAGAZINE }, (_, i) => (
        <span key={i} className={`size-2 rounded-full border-[1.5px] ${i < ammo ? (c.ready ? "border-suit-red bg-suit-red" : "border-ink bg-ink") : "border-muted"}`} />
      ))}
      {c.kills > 0 && <span className="ml-0.5 text-xs leading-none text-muted">{"|".repeat(c.kills)}</span>}
    </span>
  );
}
