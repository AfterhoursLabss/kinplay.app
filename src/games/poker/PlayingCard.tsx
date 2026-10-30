"use client";
import { motion } from "framer-motion";
import { Club, Diamond, Heart, Spade } from "lucide-react";
import { cardName, isRed, rankLabel, rankOf, suitOf, type Card } from "./cards";

const SUIT_ICON = [Spade, Heart, Diamond, Club];

const SIZES = {
  sm: { box: "w-8 rounded-md", rank: "text-[13px]", corner: 10, center: 0 },
  md: { box: "w-full rounded-xl", rank: "text-sm sm:text-base", corner: 11, center: 22 },
  lg: { box: "w-16 rounded-xl sm:w-[4.5rem]", rank: "text-lg", corner: 13, center: 28 },
} as const;

/**
 * One playing card. Pass `card={null}` for a face-down card. Suits are Lucide icons, so the
 * colour is never the only thing telling hearts from spades.
 */
export default function PlayingCard({ card, size = "md", highlight = false, dim = false, delay = 0 }: {
  card: Card | null; size?: keyof typeof SIZES; highlight?: boolean; dim?: boolean; delay?: number;
}) {
  const z = SIZES[size];
  const motionProps = {
    initial: { opacity: 0, y: -10, rotate: -6, scale: 0.9 },
    animate: { opacity: dim ? 0.45 : 1, y: highlight ? -4 : 0, rotate: 0, scale: 1 },
    transition: { duration: 0.22, delay, ease: [0.22, 1, 0.36, 1] as const },
  };

  if (card === null) {
    return (
      <motion.div {...motionProps} role="img" aria-label="Face-down card" className={`${z.box} aspect-[5/7] border-2 border-lav bg-lav-strong p-[3px]`}>
        <div className="size-full rounded-[inherit] border-2 border-lav-soft/60 bg-[repeating-linear-gradient(45deg,transparent_0_4px,var(--color-lav)_4px_8px)]" aria-hidden="true" />
      </motion.div>
    );
  }

  const Icon = SUIT_ICON[suitOf(card)];
  const tone = isRed(card) ? "text-suit-red" : "text-ink";
  return (
    <motion.div
      {...motionProps}
      role="img" aria-label={cardName(card)}
      className={`${z.box} relative aspect-[5/7] border-2 bg-card ${highlight ? "border-sun shadow-[0_0_0_3px_var(--color-sun)]" : "border-line"} ${tone}`}
    >
      <div className="absolute left-1 top-0.5 flex flex-col items-center leading-none" aria-hidden="true">
        <span className={`font-display font-extrabold ${z.rank}`}>{rankLabel(rankOf(card))}</span>
        <Icon size={z.corner} fill="currentColor" strokeWidth={1.5} className="mt-0.5" />
      </div>
      {z.center > 0 && (
        <Icon size={z.center} fill="currentColor" strokeWidth={1.5} className="absolute bottom-1.5 right-1.5" aria-hidden="true" />
      )}
    </motion.div>
  );
}
