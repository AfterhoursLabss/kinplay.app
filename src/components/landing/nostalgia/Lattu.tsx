"use client";
import { useRef, useState } from "react";
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { RotateCw } from "lucide-react";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";

/**
 * A lattu (spinning top). Tap or flick it to spin; a faster flick spins longer. It slows down,
 * starts to wobble and finally topples over. The longest spin is remembered for the visit.
 */
export default function Lattu() {
  const reduced = useReducedMotion();
  const speed = useRef(0); // stripes per second
  const started = useRef(0);
  const flick = useRef<{ x: number; t: number } | null>(null);
  const phase = useMotionValue(0); // stripe offset, 0..1
  const wobble = useMotionValue(0); // degrees of lean
  const fallen = useMotionValue(0); // 0 standing, 1 lying on its side
  const [spinning, setSpinning] = useState(false);
  const [best, setBest] = useState(0);
  const [last, setLast] = useState<number | null>(null);

  useAnimationFrame((t, dt) => {
    if (!spinning) return;
    const s = speed.current;
    phase.set((phase.get() + (s * dt) / 1000) % 1);
    // Friction: fast spins lose speed slowly, slow ones die quickly.
    speed.current = Math.max(0, s - (0.9 + s * 0.06) * (dt / 1000) * 6);
    const lean = s > 9 ? 1.5 : (9 - s) * 3.2;
    wobble.set(reduced ? 0 : Math.sin(t / Math.max(70, 260 - s * 14)) * lean);
    if (speed.current <= 0.4) {
      setSpinning(false);
      const secs = (performance.now() - started.current) / 1000;
      setLast(secs);
      setBest((b) => Math.max(b, secs));
      fallen.set(1);
      sfx.tap();
    }
  });

  function spin(power: number) {
    speed.current = Math.min(60, Math.max(14, power));
    started.current = performance.now();
    fallen.set(0);
    setSpinning(true);
    setLast(null);
    sfx.flip();
    track("toy_play", { toy: "lattu" });
  }

  // The stripes slide sideways to look like the body spinning; the top leans as it wobbles and falls.
  const stripeX = useTransform(phase, (p) => `${-p * 50}%`);
  const lean = useTransform([wobble, fallen], ([w, f]) => (f as number) * 74 + (w as number));
  const drop = useTransform(fallen, (f) => f * 20);

  return (
    <div className="grid justify-items-center gap-3">
      <button
        type="button" data-sfx="off"
        aria-label={spinning ? "The lattu is spinning" : "Spin the lattu. Tap it, or flick it sideways for a longer spin."}
        onPointerDown={(e) => { flick.current = { x: e.clientX, t: performance.now() }; }}
        onPointerUp={(e) => {
          const f = flick.current;
          flick.current = null;
          if (!f) return;
          const v = Math.abs(e.clientX - f.x) / Math.max(16, performance.now() - f.t); // px per ms
          spin(18 + v * 22);
        }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); spin(28); } }}
        className="relative grid h-56 w-full max-w-xs touch-none place-items-end justify-center rounded-3xl outline-offset-4"
      >
        {/* The floor and its shadow. */}
        <span className="absolute bottom-6 left-1/2 h-3 w-28 -translate-x-1/2 rounded-full bg-night/15 blur-[2px] dark:bg-night/70" aria-hidden="true" />
        <motion.span className="relative mb-7 block" style={{ rotate: lean, y: drop, originX: 0.5, originY: 1 }} aria-hidden="true">
          <svg viewBox="0 0 100 130" className="w-28 overflow-visible">
            <defs>
              <clipPath id="lattu-body"><path d="M50 128 L12 62 Q8 36 50 30 Q92 36 88 62 Z" /></clipPath>
            </defs>
            {/* The handle knob on top. */}
            <rect x="44" y="8" width="12" height="24" rx="5" fill="#C9C1FB" stroke="#292638" strokeWidth="3" />
            <g clipPath="url(#lattu-body)">
              <rect x="0" y="0" width="100" height="130" fill="#FFD98E" />
              <motion.g style={{ x: stripeX }}>
                {Array.from({ length: 8 }, (_, i) => (
                  <rect key={i} x={i * 25} y="0" width="12.5" height="130" fill={["#FFB7C5", "#A8D8C8"][i % 2]} />
                ))}
              </motion.g>
              <path d="M10 58 Q50 72 90 58" stroke="#292638" strokeWidth="3" fill="none" />
            </g>
            <path d="M50 128 L12 62 Q8 36 50 30 Q92 36 88 62 Z" fill="none" stroke="#292638" strokeWidth="3.5" strokeLinejoin="round" />
            {/* The metal tip. */}
            <path d="M44 118 L50 132 L56 118" fill="#B3AFC8" stroke="#292638" strokeWidth="2.5" />
          </svg>
        </motion.span>
      </button>
      <p className="flex items-center gap-1.5 text-sm font-semibold text-muted" aria-live="polite">
        <RotateCw size={15} aria-hidden="true" />
        {spinning ? "Spinning…" : last !== null ? `Spun for ${last.toFixed(1)} s${best > last ? `. Best ${best.toFixed(1)} s` : ". Your best!"}` : "Tap or flick it to spin"}
      </p>
    </div>
  );
}
