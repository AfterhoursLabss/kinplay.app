"use client";
import { useId, useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Drops in from above with a little spin and lands tilted, like a card being pinned to a board.
 * `tilt` is the resting angle in degrees.
 */
export function PinIn({ children, className, tilt = 0, delay = 0, as = "div" }: {
  children: ReactNode; className?: string; tilt?: number; delay?: number; as?: "div" | "li";
}) {
  const M = as === "li" ? motion.li : motion.div;
  return (
    <M
      className={className}
      style={{ rotate: tilt }}
      initial={{ opacity: 0, y: -36, rotate: tilt * 4 + (tilt >= 0 ? 6 : -6), scale: 1.04 }}
      whileInView={{ opacity: 1, y: 0, rotate: tilt, scale: 1 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ type: "spring", stiffness: 210, damping: 17, mass: 0.9, delay }}
    >
      {children}
    </M>
  );
}

/** A hand-drawn marker underline that draws itself when scrolled into view. Wrap the words to underline. */
export function Scribble({ children, color = "var(--color-pink)", delay = 0.15 }: { children: ReactNode; color?: string; delay?: number }) {
  return (
    <span className="relative inline-block">
      <span className="relative z-10">{children}</span>
      <svg className="absolute -bottom-1.5 left-[-3%] z-0 h-3.5 w-[106%] sm:h-4" viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden="true">
        <motion.path
          d="M3 10 C 40 3, 70 14, 104 8 S 170 3, 197 9"
          stroke={color} strokeWidth="9" strokeLinecap="round" fill="none"
          initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.7, delay, ease }}
        />
      </svg>
    </span>
  );
}

/** Moves its children slower or faster than the page as it scrolls past (decoration only). */
export function Parallax({ children, className, speed = 0.2 }: { children: ReactNode; className?: string; speed?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [120 * speed, -120 * speed]);
  return <motion.div ref={ref} className={className} style={{ y }} aria-hidden="true">{children}</motion.div>;
}

/** A crayon-coloured line across the top of the page that fills as you scroll. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.4 });
  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[60] h-1.5 origin-left bg-[linear-gradient(90deg,var(--color-pink),var(--color-sun),var(--color-mint),var(--color-lav))]"
      style={{ scaleX }}
    />
  );
}

/**
 * A dotted path that draws itself as its container scrolls through the screen, used to join
 * the "How it works" steps. Horizontal on wide screens, vertical on phones.
 */
export function ScrollPath({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId().replace(/:/g, "");
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const length = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  // The dotted line is revealed through a solid line that grows with scroll (pathLength would erase the dots).
  const line = (d: string, view: string, cls: string, key: string) => (
    <svg className={cls} viewBox={view} preserveAspectRatio="none" fill="none">
      <mask id={`${id}${key}`} maskUnits="userSpaceOnUse">
        <motion.path d={d} stroke="#fff" strokeWidth="14" strokeLinecap="round" style={{ pathLength: length }} />
      </mask>
      <path d={d} mask={`url(#${id}${key})`} stroke="var(--color-ink)" strokeOpacity="0.4" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />
    </svg>
  );
  return (
    <div ref={ref} className={className} aria-hidden="true">
      {line("M20 70 C 180 10, 300 120, 500 60 S 820 0, 980 60", "0 0 1000 120", "hidden size-full md:block", "h")}
      {line("M30 10 C 0 180, 60 320, 30 500 S 0 820, 30 990", "0 0 60 1000", "size-full md:hidden", "v")}
    </div>
  );
}
