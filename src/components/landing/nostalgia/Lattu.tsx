"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { RotateCw } from "lucide-react";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";

/** The lattu's outline as radius by height (viewBox units): a rounded shoulder narrowing to the tip. */
const PROFILE: [number, number][] = [[34, 30], [38, 36], [44, 40], [54, 41], [64, 38], [76, 31], [88, 22], [100, 13], [110, 6], [118, 2]];
const CX = 50;
const STRIPES = 10;
const COLORS = ["#FFB7C5", "#A8D8C8", "#FFD98E", "#C9C1FB", "#FFCBA4"];
const WIND_MAX_MS = 1400;

/** One stripe between two angles, drawn only on the half facing us, so it wraps around the body. */
function band(a1: number, a2: number) {
  const width = a2 - a1;
  const rel = ((((a1 + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI; // -PI..PI, 0 = facing us
  const b1 = Math.max(rel, -Math.PI / 2);
  const b2 = Math.min(rel + width, Math.PI / 2);
  if (b2 <= b1) return "";
  const left = PROFILE.map(([y, r]) => `${(CX + r * Math.sin(b1)).toFixed(2)},${y}`);
  const right = PROFILE.map(([y, r]) => `${(CX + r * Math.sin(b2)).toFixed(2)},${y}`).reverse();
  return `M${left.join(" L")} L${right.join(" L")} Z`;
}

/**
 * A lattu (spinning top), drawn in 3D. Press and hold to wind the string, then let go to throw
 * it: a longer wind spins longer (no two throws are the same). It slows down, wobbles,
 * precesses and finally topples over. The longest spin is remembered for the visit.
 */
export default function Lattu() {
  const reduced = useReducedMotion();
  const speed = useRef(0); // radians per second
  const angle = useRef(0);
  const started = useRef(0);
  const windStart = useRef<number | null>(null);
  const flickX = useRef(0);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const wobble = useMotionValue(0);
  const fallen = useMotionValue(0);
  const wind = useMotionValue(0);
  const blur = useMotionValue(0);
  const [state, setState] = useState<"idle" | "winding" | "spinning" | "down">("idle");
  const [best, setBest] = useState(0);
  const [last, setLast] = useState<number | null>(null);

  const draw = () => paths.current.forEach((p, i) => {
    if (!p) return;
    const step = (2 * Math.PI) / STRIPES;
    p.setAttribute("d", band(angle.current + i * step, angle.current + (i + 1) * step));
  });
  useEffect(draw, []);

  // The frame loop runs only while winding or spinning; an idle lattu costs nothing.
  const step = useRef<(t: number, dt: number) => void>(() => {});
  useEffect(() => {
    if (state !== "winding" && state !== "spinning") return;
    let raf = 0, last = performance.now();
    const loop = (t: number) => { step.current(t, Math.min(64, t - last)); last = t; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [state]);
  useEffect(() => { step.current = (t, dt) => {
    if (state === "winding" && windStart.current !== null) wind.set(Math.min(1, (performance.now() - windStart.current) / WIND_MAX_MS));
    if (state !== "spinning") return;
    const s = speed.current;
    angle.current += (s * dt) / 1000;
    draw();
    // Friction: a fast top barely slows; a slow one dies quickly (rolling friction plus air drag).
    speed.current = Math.max(0, s - (2 + s * 0.035) * (dt / 1000) * 3.2);
    // Very fast, the stripes blur into one colour, like a real top; they sharpen as it slows.
    blur.set(Math.min(0.75, Math.max(0, (s - 18) / 70)));
    // Below a certain speed it starts to wobble and precess, more and more as it slows.
    const lean = s > 22 ? 0.6 : (22 - s) * 1.25;
    wobble.set(reduced ? 0 : Math.sin(t / Math.max(90, 420 - s * 14)) * lean);
    if (speed.current < 3) {
      const secs = (performance.now() - started.current) / 1000;
      setState("down");
      setLast(secs);
      setBest((b) => Math.max(b, secs));
      fallen.set(1);
      sfx.tap();
    }
  }; });

  function startWind(x: number) {
    if (state === "spinning") return;
    windStart.current = performance.now();
    flickX.current = x;
    wind.set(0);
    fallen.set(0);
    wobble.set(0);
    setState("winding");
  }
  function release(x: number) {
    if (state !== "winding" || windStart.current === null) return;
    const held = Math.min(1, (performance.now() - windStart.current) / WIND_MAX_MS);
    const flick = Math.min(1, Math.abs(x - flickX.current) / 160);
    windStart.current = null;
    // Power from the wind and any flick, with a human variation of +-18%. Roughly 4 to 10 seconds.
    const power = (0.25 + held * 0.75 + flick * 0.35) * (0.82 + Math.random() * 0.36);
    speed.current = 30 + power * 60;
    started.current = performance.now();
    wind.set(0);
    setState("spinning");
    setLast(null);
    sfx.flip();
    track("toy_play", { toy: "lattu" });
  }

  const lean = useTransform([wobble, fallen], ([w, f]) => (f as number) * 72 + (w as number));
  const drop = useTransform(fallen, (f) => f * 18);
  const windWidth = useTransform(wind, (w) => `${w * 100}%`);
  const shadowScale = useTransform(fallen, [0, 1], [1, 1.5]);

  const status = state === "winding" ? "Winding the string… let go to throw"
    : state === "spinning" ? "Spinning…"
    : last !== null ? `Spun for ${last.toFixed(1)} s${best > last ? `. Best ${best.toFixed(1)} s` : ". Your best!"}`
    : "Press and hold to wind, let go to spin";

  return (
    <div className="grid justify-items-center gap-3">
      <button
        type="button" data-sfx="off"
        aria-label="Spin the lattu. Press and hold to wind the string, then let go. Hold longer for a longer spin."
        onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); startWind(e.clientX); }}
        onPointerUp={(e) => release(e.clientX)}
        onPointerCancel={(e) => release(e.clientX)}
        onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); startWind(0); } }}
        onKeyUp={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); release(0); } }}
        className="relative grid h-60 w-full max-w-xs touch-none select-none place-items-end justify-center rounded-3xl outline-offset-4"
      >
        {/* The floor shadow: wide and soft when standing, stretched when it's lying down. */}
        <motion.span
          className="absolute bottom-6 left-1/2 h-3.5 w-24 -translate-x-1/2 rounded-full bg-night/20 blur-[3px] dark:bg-night/80"
          style={{ scaleX: shadowScale }} aria-hidden="true"
        />
        <motion.span className="relative mb-7 block" style={{ rotate: lean, y: drop, originX: 0.5, originY: 1 }} aria-hidden="true">
          <svg viewBox="0 0 100 130" className="w-32 overflow-visible">
            <defs>
              <clipPath id="lattu-shape"><path d={`M${PROFILE.map(([y, r]) => `${CX - r},${y}`).join(" L")} L${[...PROFILE].reverse().map(([y, r]) => `${CX + r},${y}`).join(" L")} Z`} /></clipPath>
              {/* Light from the upper left: bright on that side, shadowed on the right. */}
              <linearGradient id="lattu-shade" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.45" />
                <stop offset="0.35" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="0.7" stopColor="#292638" stopOpacity="0.15" />
                <stop offset="1" stopColor="#292638" stopOpacity="0.5" />
              </linearGradient>
              <radialGradient id="lattu-cap" cx="0.38" cy="0.3" r="0.8">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="1" stopColor="#C9C1FB" />
              </radialGradient>
            </defs>
            {/* Handle knob. */}
            <rect x="44" y="6" width="12" height="26" rx="6" fill="url(#lattu-cap)" stroke="#292638" strokeWidth="2.5" />
            <g clipPath="url(#lattu-shape)">
              <rect x="0" y="0" width="100" height="130" fill="#FFF1D2" />
              {Array.from({ length: STRIPES }, (_, i) => (
                <path key={i} ref={(el) => { paths.current[i] = el; }} fill={COLORS[i % COLORS.length]} />
              ))}
              <motion.rect x="0" y="0" width="100" height="130" fill="#FFD1C8" style={{ opacity: blur }} />
              <rect x="0" y="0" width="100" height="130" fill="url(#lattu-shade)" />
              {/* The groove where the string winds, and a glossy highlight. */}
              <path d="M8 42 Q50 52 92 42" stroke="#292638" strokeOpacity="0.55" strokeWidth="2.2" fill="none" />
              <ellipse cx="32" cy="58" rx="5" ry="16" fill="#ffffff" opacity="0.4" />
            </g>
            {/* The top seen from slightly above. */}
            <ellipse cx="50" cy="33" rx="30" ry="6" fill="url(#lattu-cap)" stroke="#292638" strokeWidth="2" />
            <path d={`M${PROFILE.map(([y, r]) => `${CX - r},${y}`).join(" L")} L${[...PROFILE].reverse().map(([y, r]) => `${CX + r},${y}`).join(" L")} Z`} fill="none" stroke="#292638" strokeWidth="3" strokeLinejoin="round" />
            {/* Metal tip. */}
            <path d="M46 114 L50 128 L54 114 Z" fill="#B3AFC8" stroke="#292638" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        </motion.span>
      </button>
      <div className="h-2 w-40 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <motion.div className="h-full rounded-full bg-lav-strong" style={{ width: windWidth }} />
      </div>
      <p className="flex items-center gap-1.5 text-center text-sm font-semibold text-muted" aria-live="polite">
        <RotateCw size={15} aria-hidden="true" /> {status}
      </p>
    </div>
  );
}
