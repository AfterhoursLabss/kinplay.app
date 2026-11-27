"use client";
import { motion } from "framer-motion";
import type { Mark } from "./engine";

/** A hand-drawn style X or O that draws itself in. */
export default function MarkIcon({ kind, draw = false, className = "" }: { kind: Mark; draw?: boolean; className?: string }) {
  const stroke = kind === "X" ? "stroke-lav-text" : "stroke-[#E56A86]";
  const anim = (delay: number) => (draw ? { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 0.22, delay, ease: "easeOut" as const } } : {});
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" fill="none" strokeWidth="13" strokeLinecap="round">
      {kind === "X" ? (
        <>
          <motion.path d="M26 26 L74 74" className={stroke} {...anim(0)} />
          <motion.path d="M74 26 L26 74" className={stroke} {...anim(0.18)} />
        </>
      ) : (
        <motion.circle cx="50" cy="50" r="27" className={stroke} {...anim(0)} />
      )}
    </svg>
  );
}
