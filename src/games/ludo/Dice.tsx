"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { PAINT } from "./Board";
import type { Colour } from "./engine";

/** Pip positions (percent of the face) for each number. */
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
};
const INK = "#292638";
const FACE = "#FFFDF8";

/** One face of the die, seen straight on. */
function Face({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 100 100" className="size-full" aria-hidden="true">
      {PIPS[n].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={n === 1 ? 15 : 10.5} fill={n === 1 ? "#E5484D" : INK} />
      ))}
    </svg>
  );
}

/**
 * The Ludo die. It always shows its top face, flat, so the number is never in doubt. Tap it to
 * roll: it spins, flicks through faces and lands on `value`. Set `value` and bump `rollKey` together.
 * When `canRoll` it glows in the colour of the player whose turn it is.
 */
export default function Dice({ value, rollKey, canRoll, colour, onRoll }: {
  value: number | null; rollKey: number; canRoll: boolean; colour: Colour; onRoll: () => void;
}) {
  const reduced = useReducedMotion();
  const [flick, setFlick] = useState<number | null>(null);
  useEffect(() => {
    if (!rollKey || reduced) return;
    let i = 0;
    const id = window.setInterval(() => { i++; setFlick(((value ?? 1) + i * 5) % 6 + 1); }, 70);
    const stop = window.setTimeout(() => { window.clearInterval(id); setFlick(null); }, 520);
    return () => { window.clearInterval(id); window.clearTimeout(stop); };
  }, [rollKey]); // eslint-disable-line react-hooks/exhaustive-deps -- once per roll
  const face = flick ?? value ?? 6;
  const p = PAINT[colour];

  return (
    <div className="relative grid place-items-center p-2.5">
      {/* The glow pulses on its own, so the die face stays crisp. */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 rounded-[30px] border-2 transition-opacity duration-300 ${canRoll ? "opacity-100 motion-safe:animate-pulse" : "opacity-0"}`}
        style={{ borderColor: p.edge, background: p.soft }}
      />
      <button
        type="button" onClick={onRoll} disabled={!canRoll} data-sfx="off"
        aria-label={canRoll ? "Roll the die" : value ? `The die shows ${value}` : "The die"}
        className="btn-3d relative grid size-[84px] place-items-center rounded-[22px] border-[3px] border-night [--depth:6px] disabled:cursor-default"
        style={{ background: FACE, ["--edge" as string]: canRoll ? p.edge : "#C9C2B6" }}
      >
        <motion.span
          key={rollKey} className="block size-[70px]"
          initial={false}
          animate={rollKey ? { rotate: [0, -30, 200, 330, 360], scale: [1, 0.8, 1.12, 0.96, 1], y: [0, -16, 0, -5, 0] } : undefined}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <Face n={face} />
        </motion.span>
      </button>
    </div>
  );
}
