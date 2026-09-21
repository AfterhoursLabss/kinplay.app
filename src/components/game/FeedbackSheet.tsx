"use client";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { button } from "@/lib/ui";

/** Duolingo-style bottom sheet shown after an answer. It slides up over the bottom of the screen. */
export default function FeedbackSheet({ tone, title, detail, actionLabel, onAction }: {
  tone: "correct" | "wrong"; title: string; detail?: string; actionLabel: string; onAction: () => void;
}) {
  const ok = tone === "correct";
  return (
    <motion.div
      role="status" initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}
      className={`fixed inset-x-0 bottom-0 z-50 border-t-2 ${ok ? "border-mint bg-mint-soft" : "border-pink bg-pink-soft"}`}
    >
      <div className="mx-auto max-w-lg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <div className="flex items-center gap-3">
          <span className={`grid size-11 shrink-0 place-items-center rounded-full text-night ${ok ? "bg-mint" : "bg-pink"}`}>
            {ok ? <Check size={24} strokeWidth={3} aria-hidden="true" /> : <X size={24} strokeWidth={3} aria-hidden="true" />}
          </span>
          <div className="min-w-0">
            <p className="font-display text-xl font-extrabold leading-tight">{title}</p>
            {detail && <p className="text-[15px] text-ink/80">{detail}</p>}
          </div>
        </div>
        <button type="button" onClick={onAction} autoFocus className={`${button(ok ? "mint" : "pink", "lg")} mt-4 w-full`}>
          {actionLabel}
        </button>
      </div>
    </motion.div>
  );
}
