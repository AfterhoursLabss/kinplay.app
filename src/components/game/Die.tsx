"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Dice1, Dice2, Dice3, Dice4, Dice5, Dice6 } from "lucide-react";

const FACES = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];
const TUMBLE = [3, 5, 1, 6, 2, 4]; // faces flashed while the die is rolling

/** A die. While `rolling` it tumbles through faces; otherwise it shows `value` (1-6). */
export default function Die({ value, rolling = false, size = 96 }: { value: number | null; rolling?: boolean; size?: number }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!rolling) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 85);
    return () => window.clearInterval(id);
  }, [rolling]);

  const face = rolling ? TUMBLE[tick % TUMBLE.length] : value;
  const Icon = face ? FACES[face - 1] : Dice5;
  return (
    <motion.div
      role="img" aria-label={rolling ? "Rolling the die" : value ? `The die shows ${value}` : "A die"}
      animate={rolling ? { rotate: [0, -14, 14, -10, 10, 0], y: [0, -8, 0] } : { rotate: 0, y: 0 }}
      transition={rolling ? { duration: 0.5, repeat: Infinity } : { duration: 0.2 }}
      className={`grid shrink-0 place-items-center rounded-3xl border-2 border-line bg-card shadow-[0_6px_0_0_var(--line)] ${value || rolling ? "text-ink" : "text-muted"}`}
      style={{ width: size, height: size }}
    >
      <Icon size={size * 0.66} strokeWidth={1.6} aria-hidden="true" />
    </motion.div>
  );
}
