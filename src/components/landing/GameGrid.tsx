"use client";
import { useState } from "react";
import { categories, games as allGames, type Game } from "@/data/games";
import CategoryFilter, { type Filter } from "@/components/landing/CategoryFilter";
import GameCard from "@/components/landing/GameCard";
import { track } from "@/lib/analytics";
import { Reveal } from "@/components/motion/Reveal";

/** Pass `games` from an API later; defaults to the hardcoded list. */
export default function GameGrid({ games = allGames }: { games?: Game[] }) {
  const [active, setActive] = useState<Filter>("All");
  const shown = active === "All" ? games : games.filter((g) => g.category === active);

  return (
    <section id="games" aria-labelledby="games-h" className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
      <Reveal className="text-center">
        <h2 id="games-h" className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Pick your game</h2>
        <p className="mt-3 text-lg text-muted">Something for every kind of game night.</p>
      </Reveal>
      <div className="mt-8"><CategoryFilter categories={categories} active={active} onChange={(c) => { setActive(c); track("filter_games", { category: c }); }} /></div>
      <p className="sr-only" aria-live="polite">{shown.length} games shown</p>
      <ul key={active} className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.map((g, i) => <GameCard key={g.id} game={g} index={i} />)}
      </ul>
    </section>
  );
}
