"use client";
import { useEffect, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";

/** Pip positions (percent of a face) for each number. */
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[27, 27], [73, 73]],
  3: [[27, 27], [50, 50], [73, 73]],
  4: [[27, 27], [73, 27], [27, 73], [73, 73]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
  6: [[27, 24], [73, 24], [27, 50], [73, 50], [27, 76], [73, 76]],
};

/** Where each number sits on the cube. Opposite faces add up to 7 (1/6 front/back, 2/5 right/left, 3/4 top/bottom). */
const FACE_TRANSFORM: Record<number, string> = {
  1: "rotateY(0deg)",
  2: "rotateY(90deg)",
  3: "rotateX(90deg)",
  4: "rotateX(-90deg)",
  5: "rotateY(-90deg)",
  6: "rotateY(180deg)",
};
/** How far to turn the cube ([x, y] degrees) so that a number faces the player. */
const ORIENT: Record<number, [number, number]> = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
/** Slight shading per face so the cube reads as solid. */
const SHADE: Record<number, number> = { 1: 1, 2: 0.93, 3: 1.04, 4: 0.86, 5: 0.9, 6: 0.96 };

function Face({ n, size }: { n: number; size: number }) {
  const pips = PIPS[n];
  return (
    <div
      className="absolute inset-0 rounded-[20%] border-2"
      style={{
        transform: `${FACE_TRANSFORM[n]} translateZ(${size / 2}px)`, backfaceVisibility: "hidden",
        background: "linear-gradient(145deg, #ffffff, #f2ebdf)", borderColor: "#e4dccf", filter: `brightness(${SHADE[n]})`,
      }}
    >
      {pips.map(([x, y], i) => {
        const big = n === 1;
        const d = big ? 32 : 22; // thick pips: 22% of the face (32% for the single pip on a one)
        return (
          <span
            key={i} className="absolute rounded-full"
            style={{
              left: `${x}%`, top: `${y}%`, width: `${d}%`, height: `${d}%`, transform: "translate(-50%, -50%)",
              background: big ? "#E56A86" : "#292638", boxShadow: "inset 0 -3px 0 rgba(255,255,255,0.22), 0 1px 0 rgba(255,255,255,0.9)",
            }}
          />
        );
      })}
    </div>
  );
}

/**
 * A real 3D die. When `rollKey` changes the cube tumbles several turns on both axes, hops,
 * and lands showing `value`. Set `value` and bump `rollKey` together. `durationMs` is how long the roll takes.
 */
export default function Die({ value, rollKey, size = 96, durationMs = 700 }: { value: number | null; rollKey: number; size?: number; durationMs?: number }) {
  const [x0, y0] = ORIENT[value ?? 5];
  const rx = useMotionValue(x0);
  const ry = useMotionValue(y0);
  const hop = useMotionValue(0);
  const seen = useRef(rollKey);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (rollKey === seen.current || !value) return;
    seen.current = rollKey;
    const [tx, ty] = ORIENT[value];
    const dur = reduced ? 0.01 : durationMs / 1000;
    // Always spin forward: round up to a whole turn, add extra turns, then settle on the wanted face.
    const nx = Math.ceil(rx.get() / 360) * 360 + 720 + tx;
    const ny = Math.ceil(ry.get() / 360) * 360 + 1080 + ty;
    const ease = [0.2, 0.75, 0.25, 1] as const;
    const a = animate(rx, nx, { duration: dur, ease });
    const b = animate(ry, ny, { duration: dur, ease });
    const c = animate(hop, reduced ? 0 : [0, -size * 0.55, 0, -size * 0.18, 0, -size * 0.05, 0], { duration: dur, ease: "easeOut" });
    return () => { a.stop(); b.stop(); c.stop(); };
  }, [rollKey, value, durationMs, reduced, size, rx, ry, hop]);

  const box = Math.round(size * 1.5);
  return (
    <div
      role="img" aria-label={value ? `The die shows ${value}` : "A die"}
      className="grid shrink-0 place-items-center" style={{ width: box, height: box, perspective: size * 6 }}
    >
      {/* ground shadow */}
      <motion.div
        aria-hidden="true" className="absolute rounded-full bg-night/15 blur-[3px]"
        style={{ width: size * 0.8, height: size * 0.16, bottom: box * 0.08, scale: 1 }}
      />
      <motion.div style={{ y: hop, width: size, height: size, transformStyle: "preserve-3d", rotateX: -14, rotateY: -20 }}>
        <motion.div className="relative size-full" style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}>
          {[1, 2, 3, 4, 5, 6].map((n) => <Face key={n} n={n} size={size} />)}
        </motion.div>
      </motion.div>
    </div>
  );
}
