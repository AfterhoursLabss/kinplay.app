"use client";
import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { PAINT } from "@/lib/colours";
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
/** Where each number sits on the cube (opposite faces add up to 7). */
const FACE_TRANSFORM: Record<number, string> = {
  1: "rotateY(0deg)", 2: "rotateY(90deg)", 3: "rotateX(90deg)", 4: "rotateX(-90deg)", 5: "rotateY(-90deg)", 6: "rotateY(180deg)",
};
/** How far to turn the cube ([x, y] degrees) so a number faces the player squarely. */
const ORIENT: Record<number, [number, number]> = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const INK = "#292638";
const FACE = "#FFFDF8";
const SIZE = 66;
const ROLL_S = 0.68;

function Pips({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 100 100" className="size-full" aria-hidden="true">
      {PIPS[n].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={n === 1 ? 15 : 10.5} fill={n === 1 ? "#E5484D" : INK} />
      ))}
    </svg>
  );
}

const faceClass = "absolute inset-0 rounded-[20%] border-[3px] border-night p-[6%]";

/**
 * The Ludo die, the roll button itself. At rest it shows its top face straight on, so the number
 * is never in doubt. Tapped, it tumbles over several times, hops and lands flat on `value`.
 * Set `value` and bump `rollKey` together. When `canRoll` it glows in the current player's colour.
 */
export default function Dice({ value, rollKey, canRoll, colour, onRoll }: {
  value: number | null; rollKey: number; canRoll: boolean; colour: Colour; onRoll: () => void;
}) {
  const reduced = useReducedMotion();
  const start = ORIENT[value ?? 6];
  const rx = useMotionValue(start[0]);
  const ry = useMotionValue(start[1]);
  const hop = useMotionValue(0);
  const shadow = useTransform(hop, [-SIZE, 0], [0.45, 1]);
  const seen = useRef(rollKey);
  const [flick, setFlick] = useState<number | null>(null);

  useEffect(() => {
    if (rollKey === seen.current || !value) return;
    seen.current = rollKey;
    const [tx, ty] = ORIENT[value];
    if (reduced) {
      // No tumbling: flick through faces in place, then show the number.
      rx.set(tx); ry.set(ty);
      let i = 0;
      const id = window.setInterval(() => { i++; setFlick((value + i * 5) % 6 + 1); }, 70);
      const stop = window.setTimeout(() => { window.clearInterval(id); setFlick(null); }, 500);
      return () => { window.clearInterval(id); window.clearTimeout(stop); };
    }
    // Always roll forward: whole extra turns on both axes, then settle squarely on the face.
    const nx = Math.ceil(rx.get() / 360) * 360 + 720 + tx;
    const ny = Math.ceil(ry.get() / 360) * 360 + 1080 + ty;
    const ease = [0.15, 0.7, 0.25, 1] as const;
    const a = animate(rx, nx, { duration: ROLL_S, ease });
    const b = animate(ry, ny, { duration: ROLL_S, ease });
    const c = animate(hop, [0, -SIZE * 0.75, 0, -SIZE * 0.22, 0, -SIZE * 0.06, 0], { duration: ROLL_S, ease: "easeOut" });
    return () => { a.stop(); b.stop(); c.stop(); };
  }, [rollKey, value, reduced, rx, ry, hop]);

  // A value that arrives without a roll (joining a game) just shows.
  useEffect(() => {
    if (!value || rollKey !== seen.current || rx.isAnimating()) return;
    const [tx, ty] = ORIENT[value];
    rx.set(Math.round(rx.get() / 360) * 360 + tx);
    ry.set(Math.round(ry.get() / 360) * 360 + ty);
  }, [value, rollKey, rx, ry]);

  const p = PAINT[colour];
  return (
    <div className="relative grid place-items-center p-2">
      {/* The glow pulses on its own, so the die stays crisp. */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 rounded-[30px] border-2 transition-opacity duration-300 ${canRoll ? "opacity-100 motion-safe:animate-pulse" : "opacity-0"}`}
        style={{ borderColor: p.edge, background: p.soft }}
      />
      <button
        type="button" onClick={onRoll} disabled={!canRoll} data-sfx="off"
        aria-label={canRoll ? "Roll the die" : value ? `The die shows ${value}` : "The die"}
        className="relative grid size-[92px] place-items-center rounded-[24px] transition-transform active:scale-95 disabled:cursor-default"
        style={{ perspective: SIZE * 7 }}
      >
        <motion.span aria-hidden="true" className="absolute bottom-1 h-2.5 w-14 rounded-full bg-night/25 blur-[2px]" style={{ scale: shadow }} />
        {reduced || flick !== null ? (
          <span className={faceClass} style={{ width: SIZE, height: SIZE, inset: "auto", position: "relative", background: FACE, boxShadow: `0 5px 0 0 ${canRoll ? p.edge : "#C9C2B6"}` }}>
            <Pips n={flick ?? value ?? 6} />
          </span>
        ) : (
          <motion.span className="relative block" style={{ width: SIZE, height: SIZE, y: hop, transformStyle: "preserve-3d" }}>
            <motion.span className="relative block size-full" style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <span
                  key={n} className={faceClass}
                  style={{
                    transform: `${FACE_TRANSFORM[n]} translateZ(${SIZE / 2}px)`, backfaceVisibility: "hidden",
                    background: FACE,
                  }}
                >
                  <Pips n={n} />
                </span>
              ))}
            </motion.span>
          </motion.span>
        )}
      </button>
    </div>
  );
}
