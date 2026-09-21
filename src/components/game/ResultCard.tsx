"use client";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import Enter from "./Enter";
import { button, panel } from "@/lib/ui";

export interface ResultAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "ghost";
  icon?: ReactNode;
}

/**
 * The card shown when a game ends. Games render it INSTEAD of their board, so the result is
 * the only thing on screen, in the same place the board was.
 */
export default function ResultCard({ icon, title, subtitle, children, actions }: {
  icon?: ReactNode; title: string; subtitle?: string; children?: ReactNode; actions: ResultAction[];
}) {
  return (
    <Enter className={`${panel} mx-auto grid w-full max-w-md gap-5 text-center`}>
      <div role="status" className="grid gap-3">
        {icon && (
          <motion.div className="mx-auto" initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
            {icon}
          </motion.div>
        )}
        <p className="font-display text-3xl font-extrabold sm:text-4xl">{title}</p>
        {subtitle && <p className="text-lg text-muted">{subtitle}</p>}
      </div>
      {children}
      <div className="grid gap-3">
        {actions.map((a, i) => (
          <button key={a.label} type="button" onClick={a.onClick} className={button(a.variant ?? (i === 0 ? "primary" : "ghost"), i === 0 ? "xl" : "md", "w-full")}>
            {a.icon} {a.label}
          </button>
        ))}
      </div>
    </Enter>
  );
}
