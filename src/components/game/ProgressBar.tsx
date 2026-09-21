"use client";
import { motion } from "framer-motion";

/** Chunky progress bar. `value` is 0 to 1. */
export default function ProgressBar({ value, label, className = "" }: { value: number; label: string; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className={`h-4 w-full overflow-hidden rounded-full bg-line ${className}`}>
      <motion.div
        className="relative h-full rounded-full bg-mint"
        initial={false} animate={{ width: `${Math.max(pct, 6)}%` }} transition={{ type: "spring", stiffness: 260, damping: 26 }}
      >
        <span className="absolute inset-x-2 top-1 h-1 rounded-full bg-white/40" aria-hidden="true" />
      </motion.div>
    </div>
  );
}
