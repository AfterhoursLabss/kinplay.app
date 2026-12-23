"use client";
import Link from "next/link";
import { Globe, Play } from "lucide-react";
import type { Accent, Game } from "@/data/games";
import GameArt from "@/components/art/GameArt";
import ShareButton from "./ShareButton";
import { track } from "@/lib/analytics";
import { PinIn } from "@/components/motion/Scroll";

const tone: Record<Accent, { tag: string; hover: string; arrow: string; tape: string }> = {
  lavender: { tag: "bg-lav-soft", hover: "hover:bg-lav-soft/60", arrow: "group-hover:bg-lav", tape: "var(--color-lav)" },
  pink: { tag: "bg-pink-soft", hover: "hover:bg-pink-soft/60", arrow: "group-hover:bg-pink", tape: "var(--color-pink)" },
  mint: { tag: "bg-mint-soft", hover: "hover:bg-mint-soft/60", arrow: "group-hover:bg-mint", tape: "var(--color-mint)" },
  sun: { tag: "bg-sun-soft", hover: "hover:bg-sun-soft/60", arrow: "group-hover:bg-sun", tape: "var(--color-sun)" },
  peach: { tag: "bg-peach-soft", hover: "hover:bg-peach-soft/60", arrow: "group-hover:bg-peach", tape: "var(--color-peach)" },
};
/** Each card rests at a slightly different angle, like photos pinned to a board. */
const TILTS = [-1.6, 1.2, -0.8, 1.7, -1.2, 0.9];
const TAPE = ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3"];

export default function GameCard({ game, index }: { game: Game; index: number }) {
  const t = tone[game.accent];
  if (game.status === "soon") {
    return (
      <PinIn as="li" tilt={TILTS[index % TILTS.length]} delay={(index % 4) * 0.06}>
        <div aria-disabled="true" className="flex h-full flex-col rounded-[2rem] border border-dashed border-line bg-card/60 p-3">
          <div className="overflow-hidden rounded-3xl"><GameArt art={game.art} accent={game.accent} className="aspect-[8/5] w-full" /></div>
          <div className="flex flex-1 flex-col px-2.5 pb-2 pt-4">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span data-og="category" className={`rounded-full px-2.5 py-1 ${t.tag}`}>{game.category}</span>
              <span data-og="players" className="text-muted">{game.players}</span>
            </div>
            <h3 className="mt-3 font-display text-xl font-bold leading-tight">{game.title}</h3>
            <p className="mt-1.5 flex-1 text-[15px] leading-relaxed text-muted">{game.description}</p>
            <span className="mt-4 inline-flex w-fit rounded-full border border-line px-3 py-1.5 text-sm font-semibold text-muted">Coming soon</span>
          </div>
        </div>
      </PinIn>
    );
  }
  return (
    <PinIn as="li" className="relative" tilt={TILTS[index % TILTS.length]} delay={(index % 4) * 0.06}>
      <span className={`tape -top-3 left-1/2 -ml-11 ${TAPE[index % TAPE.length]}`} style={{ "--tape": t.tape } as React.CSSProperties} aria-hidden="true" />
      <Link
        href={game.href} prefetch={false}
        onClick={() => track("game_card_click", { game_id: game.id, game_title: game.title, category: game.category, position: index + 1, list: "grid" })}
        className={`paper group flex h-full flex-col rounded-[1.75rem] border border-line p-3 transition duration-300 motion-safe:hover:-translate-y-1.5 motion-safe:hover:rotate-[0.6deg] hover:shadow-[0_22px_34px_-18px_rgba(41,38,56,0.45)] ${t.hover}`}
      >
        <div className="overflow-hidden rounded-3xl">
          <GameArt art={game.art} accent={game.accent} className="aspect-[8/5] w-full transition-transform duration-500 motion-safe:group-hover:scale-105" />
        </div>
        <div className="flex flex-1 flex-col px-2.5 pb-2 pt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span data-og="category" className={`rounded-full px-2.5 py-1 ${t.tag}`}>{game.category}</span>
            {game.modes.includes("online") && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-cream"><Globe size={12} aria-hidden="true" />Online</span>
            )}
            <span data-og="players" className="text-muted">{game.players}</span>
          </div>
          <h3 className="mt-3 font-display text-xl font-bold leading-tight">{game.title}</h3>
          <p className="mt-1.5 flex-1 text-[15px] leading-relaxed text-muted">{game.description}</p>
          <span className="mt-4 flex items-center justify-between text-sm font-semibold">
            Play
            <span aria-hidden="true" className={`grid size-10 place-items-center rounded-full bg-ink text-cream transition duration-300 motion-safe:group-hover:translate-x-1 group-hover:text-night ${t.arrow}`}><Play size={16} fill="currentColor" aria-hidden="true" /></span>
          </span>
        </div>
      </Link>
      <ShareButton gameId={game.id} title={game.title} path={game.href} className="absolute right-6 top-6 z-10" />
    </PinIn>
  );
}
