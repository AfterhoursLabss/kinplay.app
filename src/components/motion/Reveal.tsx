"use client";
import { motion, MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/** Wraps the app so every animation respects prefers-reduced-motion. */
export function MotionRoot({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Fade-and-rise when scrolled into view. */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Gentle endless bob for decorative elements. Pure CSS (kp-float in globals.css), so it costs nothing per frame. */
export function Float({ children, className, amp = 10, dur = 5, delay = 0, rotate = 0 }: {
  children: ReactNode; className?: string; amp?: number; dur?: number; delay?: number; rotate?: number;
}) {
  return (
    <div
      className={className}
      style={{ "--amp": `${amp}px`, "--rot": `${rotate}deg`, animation: `kp-float ${dur}s ease-in-out ${delay}s infinite` } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
