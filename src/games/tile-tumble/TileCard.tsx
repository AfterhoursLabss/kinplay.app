"use client";
import { motion } from "framer-motion";
import { CircleHelp } from "lucide-react";
import { faces } from "./tiles";

/**
 * One tile. `face` is an index into `faces`, or null when this phone doesn't know it (online,
 * face down). `shown` turns it face up.
 */
export default function TileCard({ index, face, shown, matched, onFlip, disabled = false }: {
  index: number; face: number | null; shown: boolean; matched: boolean; onFlip: () => void; disabled?: boolean;
}) {
  const f = face === null ? null : faces[face];
  return (
    <motion.button
      type="button" onClick={onFlip} disabled={disabled && !shown}
      animate={matched ? { scale: [1, 1.12, 1] } : {}} transition={{ duration: 0.3 }}
      aria-label={f && shown ? `${f.label}${matched ? ", matched" : ""}` : `Tile ${index + 1}, face down`}
      aria-disabled={matched}
      className={`btn-3d aspect-square rounded-2xl [--depth:4px] [perspective:600px] disabled:!opacity-100 disabled:!filter-none ${shown ? "[--edge:rgba(41,38,56,0.28)]" : "[--edge:var(--lav-edge)]"} ${matched ? "opacity-60" : ""}`}
    >
      <span className={`relative block size-full transition-transform duration-300 [transform-style:preserve-3d] motion-reduce:transition-none ${shown ? "[transform:rotateY(180deg)]" : ""}`}>
        <span className="absolute inset-0 grid place-items-center rounded-2xl bg-lav-strong text-white [backface-visibility:hidden]" aria-hidden="true">
          <CircleHelp size={30} strokeWidth={2} />
        </span>
        {f && (
          <span
            data-face={f.label} style={{ background: f.bg }} aria-hidden="true"
            className="absolute inset-0 grid place-items-center rounded-2xl text-night [backface-visibility:hidden] [transform:rotateY(180deg)]"
          >
            <f.Icon size={34} strokeWidth={2} fill="currentColor" fillOpacity={0.15} />
          </span>
        )}
      </span>
    </motion.button>
  );
}
