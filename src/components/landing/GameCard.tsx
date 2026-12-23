"use client";
import Link from "next/link";
import { Globe, Play } from "lucide-react";
import type { Accent, Game } from "@/data/games";
import GameArt from "@/components/art/GameArt";
import ShareButton from "./ShareButton";
import { track } from "@/lib/analytics";

const tone: Record<Accent, { tag: string; hover: string; arrow: string; tape: string }> = {
  lavender: { tag: "bg-lav-soft", hover: "hover:bg-lav-soft/60", arrow: "group-hover:bg-lav", tape: "var(--color-lav)" },
  pink: { tag: "bg-pink-soft", hover: "hover:bg-pink-soft/60", arrow: "group-hover:bg-pink", tape: "var(--color-pink)" },
  mint: { tag: "bg-mint-soft", hover: "hover:bg-mint-soft/60", arrow: "group-hover:bg-mint", tape: "var(--color-mint)" },
  sun: { tag: "bg-sun-soft", hover: "hover:bg-sun-soft/60", arrow: "group-hover:bg-sun", tape: "var(--color-sun)" },
  peach: { tag: "bg-peach-soft", hover: "hover:bg-peach-soft/60", arrow: "group-hover:bg-peach", tape: "var(--color-peach)" },
};
/** From tablets up, each card rests at a slightly different angle, like photos pinned to a board. Phones get small, straight cards two to a row. */
const TILTS = ["sm:-rotate-[1.6deg]", "sm:rotate-[1.2deg]", "sm:-rotate-[0.8deg]", "sm:rotate-[1.7deg]", "sm:-rotate-[1.2deg]", "sm:rotate-[0.9deg]"];
const TAPE = ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3"];

export default function GameCard({ game, index }: { game: Game; index: number }) {
  const t = tone[game.accent];
  if (game.status === "soon") {
    return (
      <li className={TILTS[index % TILTS.length]}>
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
      </li>
    );
  }
  return (
    <li className={`relative ${TILTS[index % TILTS.length]}`}>
      <span className={`tape hidden sm:block -top-3 left-1/2 -ml-11 ${TAPE[index % TAPE.length]}`} style={{ "--tape": t.tape } as React.CSSProperties} aria-hidden="true" />
      <Link
        href={game.href} prefetch={false}
        onClick={() => track("game_card_click", { game_id: game.id, game_title: game.title, category: game.category, position: index + 1, list: "grid" })}
        className={`paper group flex h-full flex-col rounded-3xl border border-line p-2 transition sm:rounded-[1.75rem] sm:p-3 duration-300 motion-safe:hover:-translate-y-1.5 motion-safe:hover:rotate-[0.6deg] hover:shadow-[0_22px_34px_-18px_rgba(41,38,56,0.45)] ${t.hover}`}
      >
        <div className="overflow-hidden rounded-2xl sm:rounded-3xl">
          <GameArt art={game.art} accent={game.accent} className="aspect-[8/5] w-full transition-transform duration-500 motion-safe:group-hover:scale-105" />
        </div>
        <div className="flex flex-1 flex-col px-1 pb-0.5 pt-2 sm:px-2.5 sm:pb-2 sm:pt-4">
          <div className="order-2 mt-0.5 flex items-center justify-between gap-2 text-xs font-semibold sm:order-none sm:mt-0 sm:flex-wrap sm:justify-start">
            <span data-og="category" className={`hidden rounded-full px-2.5 py-1 sm:inline ${t.tag}`}>{game.category}</span>
            {game.modes.includes("online") && (
              <span className="order-last inline-flex items-center gap-1 text-lav-text sm:order-none sm:rounded-full sm:bg-ink sm:px-2.5 sm:py-1 sm:text-cream"><Globe size={13} aria-hidden="true" /><span className="sr-only sm:not-sr-only">Online</span></span>
            )}
            <span data-og="players" className="text-muted">{game.players}</span>
          </div>
          <h3 className="truncate font-display text-base font-bold leading-tight max-[380px]:text-sm max-[340px]:text-[13px] sm:mt-3 sm:whitespace-normal sm:text-xl">{game.title}</h3>
          <p className="mt-1.5 hidden flex-1 text-[15px] sm:block leading-relaxed text-muted">{game.description}</p>
          <span className="mt-4 hidden items-center justify-between text-sm sm:flex font-semibold">
            Play
            <span aria-hidden="true" className={`grid size-10 place-items-center rounded-full bg-ink text-cream transition duration-300 motion-safe:group-hover:translate-x-1 group-hover:text-night ${t.arrow}`}><Play size={16} fill="currentColor" aria-hidden="true" /></span>
          </span>
        </div>
      </Link>
      <ShareButton gameId={game.id} title={game.title} path={game.href} className="absolute right-6 top-6 z-10 hidden sm:block" />
    </li>
  );
}
