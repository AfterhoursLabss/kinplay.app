"use client";
import { useId } from "react";
import { motion } from "framer-motion";
import { CREW } from "./crew";
import type { Stage } from "./engine";

/** Hand-drawn parts of a character, in the order they get drawn. Slightly wobbly on purpose. */
const HEAD = "M50 14 C60 13.5 67 21 66.4 31 C66 41 58 47 49.4 46.2 C40 46 33.2 39 34 30 C34.6 21 41 14.4 50.6 14.2";
const FACE = ["M44 27.5 q0.6 1.6 0.2 3", "M56 27.5 q0.4 1.6 0 3", "M50.4 31 q-2 2.4 0.6 2.8", "M43 36.4 Q50 42.6 57.4 35.4"];
const DEAD_FACE = ["M41 26 l6 5.4 M47 26 l-6 5.6", "M53 26 l6 5.4 M59 26 l-6 5.6", "M44 39.6 q6 -1.6 12 0.4"];
const BODY = "M44.6 46.6 C40.4 60 38.6 72 39.4 84.4 L61 84 C61.8 72 60 60 55.6 46.4";
const HANDS = ["M44 53 C36.6 58.4 30.6 64 26.4 70.2", "M56.4 52.6 C64 58.2 70 63 74.2 68.4", "M26.4 70.2 m-3.4 0.2 a3.4 3.2 0 1 0 6.8 0 a3.4 3.2 0 1 0 -6.8 0", "M74.2 68.4 m-3.4 0 a3.4 3.4 0 1 0 6.8 0 a3.4 3.4 0 1 0 -6.8 0"];
const LEGS = ["M44.4 84.4 C43.6 96 42.4 106 40.2 116.4", "M55.8 84.2 C57 96 58.4 106 60.2 116.2", "M40.2 116.4 h-8.4", "M60.2 116.2 h8.6"];
const GUN = ["M70.6 64.4 h17 v5.4 h-9.4 l-2 6.2 h-5.6 l1.2 -6.2 h-1.2 z", "M87.6 65.4 h3"];
const SCRIBBLE = "M28 22 L72 30 L26 40 L74 50 L24 62 L76 72 L26 84 L74 94 L30 106 L70 116 M30 18 L70 112";

const LOOKS: string[][] = [
  ["M39 29 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0", "M51 29 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0", "M49 29 h2"],
  ["M37 20 l2.4 -8.6 l4 6.4 l3 -9.4 l4 8.4 l4 -8.6 l3.2 9.2 l4 -6.2 l2 8.4"],
  ["M35.6 25 c-8.6 -2.4 -10.6 8 -6.4 12.4", "M64.6 25 c8.4 -2.6 10.8 8.2 6.2 12.6", "M29 37 l-3 4 m3 -4 l3 4", "M71 37.4 l-3 4 m3 -4 l3 4"],
  ["M34.4 22.6 C37.6 9.6 62.4 9.4 65.8 22.4 Z", "M60.4 21.6 h14.4"],
  ["M34 23.4 C42 19.6 58 19.4 66.4 23.8", "M66.4 23.8 l4 -3 m-4 3 l4.6 2"],
  ["M43.6 15.4 l3 -9.6 l3.2 9.4 l3 -9.6 l3 9.6"],
  ["M36 22 c-3 -6 4 -8.4 5 -3 c-1 -6.4 7 -7.4 7.4 -1 c0 -6.4 8 -6.2 7 0.2 c1.4 -6.2 8.4 -4 6 2 c3 -4 7.4 0.4 4 4.4"],
  ["M37 18.6 l3 -10.4 l5 7 l5 -9.2 l5 9.2 l5 -7 l3 10.4 Z"],
  ["M35.4 22.4 C36 8.6 64 8.4 65 22.2 Z", "M50 6.8 m-3.4 0 a3.4 3.4 0 1 0 6.8 0 a3.4 3.4 0 1 0 -6.8 0", "M36 18.4 h28"],
  ["M58.6 15.4 l8.4 -6.4 l-0.6 12.6 z", "M58.6 15.4 l-8.2 -5.8 l0.2 12.2 z"],
];

const ease = [0.45, 0, 0.3, 1] as const;

/** One stroke that draws itself in (or is already there when `instant`). */
function Stroke({ d, delay = 0, instant, width = 2.4, dash }: { d: string; delay?: number; instant: boolean; width?: number; dash?: string }) {
  return (
    <motion.path
      d={d} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash}
      initial={instant ? false : { pathLength: 0, opacity: 0.2 }} animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 0.55, delay, ease }}
    />
  );
}

/**
 * A notebook character at `stage` (0 = blank, 6 = holding its doodle gun). Each new part draws
 * itself in pencil when it appears; a taken-down character is scribbled out with X_X eyes.
 * Odd's characters are in "blue pen", Even's in "red pen".
 */
export default function Doodle({ digit, stage, alive = true, instant = false, className = "" }: {
  digit: number; stage: Stage; alive?: boolean; instant?: boolean; className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const pen = digit % 2 ? "text-lav-text" : "text-suit-red";
  const look = LOOKS[digit];
  const faceLook = digit === 0; // specs go on with the face
  return (
    <svg viewBox="0 0 100 130" className={`${pen} ${className}`} role="img" aria-label={`${CREW[digit].name}, character ${digit}: ${stage === 0 ? "not drawn yet" : alive ? `drawn up to the ${["", "head", "face", "body", "hands", "legs", "gun"][stage]}` : "taken down"}`}>
      <defs>
        {/* A tiny wobble so the lines look hand-drawn rather than perfect. */}
        <filter id={`wobble-${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={digit + 3} />
          <feDisplacementMap in="SourceGraphic" scale="1.6" />
        </filter>
      </defs>
      {stage === 0 && (
        <text x="50" y="76" textAnchor="middle" fontSize="44" fill="currentColor" opacity="0.18" fontFamily="var(--font-kalam), cursive">{digit}</text>
      )}
      <g filter={`url(#wobble-${id})`}>
        {stage >= 1 && <g key="head"><Stroke d={HEAD} instant={instant} width={2.6} />{!faceLook && look.map((d, i) => <Stroke key={i} d={d} delay={0.35 + i * 0.12} instant={instant} width={2} />)}</g>}
        {stage >= 2 && (alive
          ? <g key="face">{FACE.map((d, i) => <Stroke key={i} d={d} delay={i * 0.12} instant={instant} width={2.2} />)}{faceLook && look.map((d, i) => <Stroke key={`s${i}`} d={d} delay={0.5 + i * 0.12} instant={instant} width={1.8} />)}</g>
          : <g key="dead">{DEAD_FACE.map((d, i) => <Stroke key={i} d={d} delay={0.5 + i * 0.1} instant={false} width={2.2} />)}{faceLook && look.map((d, i) => <Stroke key={`s${i}`} d={d} instant width={1.8} />)}</g>)}
        {stage >= 3 && <g key="body"><Stroke d={BODY} instant={instant} /></g>}
        {stage >= 4 && <g key="hands">{HANDS.map((d, i) => <Stroke key={i} d={d} delay={i * 0.14} instant={instant} width={2.2} />)}</g>}
        {stage >= 5 && <g key="legs">{LEGS.map((d, i) => <Stroke key={i} d={d} delay={i * 0.14} instant={instant} width={2.2} />)}</g>}
        {stage >= 6 && <g key="gun">{GUN.map((d, i) => <Stroke key={i} d={d} delay={i * 0.25} instant={instant} width={2.2} />)}</g>}
      </g>
      {!alive && stage > 0 && (
        <motion.path
          d={SCRIBBLE} fill="none" stroke="var(--color-ink)" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.85}
          initial={instant ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: "easeInOut" }}
        />
      )}
      {!alive && stage === 0 && (
        <motion.path d="M30 40 L70 90 M70 40 L30 90" fill="none" stroke="var(--color-ink)" strokeWidth={3.2} strokeLinecap="round" initial={instant ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} />
      )}
    </svg>
  );
}
