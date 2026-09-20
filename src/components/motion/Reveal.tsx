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

/** Gentle endless bob for decorative elements. */
export function Float({ children, className, amp = 10, dur = 5, delay = 0, rotate = 0 }: {
  children: ReactNode; className?: string; amp?: number; dur?: number; delay?: number; rotate?: number;
}) {
  return (
    <motion.div
      className={className}
      animate={{ y: [0, -amp, 0], rotate: [rotate, rotate + 2, rotate] }}
      transition={{ duration: dur, delay, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
}
