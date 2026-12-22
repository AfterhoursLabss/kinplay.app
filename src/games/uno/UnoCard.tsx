import { Ban, Palette, RefreshCcw } from "lucide-react";
import { PAINT } from "@/lib/colours";
import { SUITS, cardName, faceOf, suitOf, type Card, type Face } from "./cards";

/** The four colours as a pinwheel, for Wild cards. */
const WHEEL = `conic-gradient(${SUITS.map((s, i) => `${PAINT[s].base} ${i * 25}% ${(i + 1) * 25}%`).join(", ")})`;

function Mark({ face, size }: { face: Face; size: number }) {
  if (face === "skip") return <Ban size={size} strokeWidth={3} />;
  if (face === "reverse") return <RefreshCcw size={size} strokeWidth={3} />;
  if (face === "wild") return <Palette size={size} strokeWidth={2.5} />;
  // 6 and 9 are underlined, so they can't be mixed up.
  return <span className={face === 6 || face === 9 ? "underline decoration-[0.09em] underline-offset-[0.08em]" : ""} style={{ fontSize: size * 1.05 }}>{face}</span>;
}

/**
 * One card, `width` pixels wide. Cards keep their colours in both themes, like the other boards.
 * The colour's first letter sits in the bottom corner, so colour is never the only clue.
 */
export function UnoCard({ card, width = 72, label = true }: { card: Card; width?: number; label?: boolean }) {
  const suit = suitOf(card), face = faceOf(card);
  const paint = suit ? PAINT[suit] : null;
  return (
    <span
      role={label ? "img" : undefined} aria-label={label ? cardName(card) : undefined} aria-hidden={label ? undefined : true}
      className="relative block shrink-0 border-2 font-display font-extrabold leading-none text-night"
      style={{ width, height: width * 1.45, borderRadius: width * 0.17, background: paint?.base ?? "var(--color-night)", borderColor: paint?.edge ?? "var(--color-lav)" }}
    >
      <span
        className="absolute inset-x-[11%] inset-y-[19%] grid place-items-center"
        style={{ borderRadius: width * 0.14, background: paint?.soft ?? WHEEL }}
      >
        <Mark face={face} size={width * 0.44} />
      </span>
      <span className={`absolute left-[9%] top-[4%] ${suit ? "" : "text-white"}`}><Mark face={face} size={width * 0.19} /></span>
      <span className="absolute bottom-[4%] right-[10%]" style={{ fontSize: width * 0.19 }}>{suit?.[0].toUpperCase()}</span>
    </span>
  );
}

export function CardBack({ width = 72 }: { width?: number }) {
  return (
    <span className="block shrink-0 border-2 border-lav bg-lav-strong p-[4%]" style={{ width, height: width * 1.45, borderRadius: width * 0.17 }} aria-hidden="true">
      <span className="block size-full border-2 border-lav-soft/60 bg-[repeating-linear-gradient(45deg,transparent_0_5px,var(--color-lav)_5px_10px)]" style={{ borderRadius: width * 0.12 }} />
    </span>
  );
}
