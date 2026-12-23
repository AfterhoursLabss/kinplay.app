"use client";
import { useMemo, useState } from "react";
import { SearchX } from "lucide-react";
import { categories, games as allGames, playModes, type Game } from "@/data/games";
import CategoryFilter, { type Filter } from "@/components/landing/CategoryFilter";
import ModeFilter, { type ModeChoice } from "@/components/landing/ModeFilter";
import JoinRoom from "@/components/landing/JoinRoom";
import GameCard from "@/components/landing/GameCard";
import { track } from "@/lib/analytics";
import { Reveal } from "@/components/motion/Reveal";
import { RevealHeading, Scribble } from "@/components/motion/Scroll";
import { button } from "@/lib/ui";

/** Pass `games` from an API later; defaults to the hardcoded list. */
export default function GameGrid({ games = allGames }: { games?: Game[] }) {
  const [category, setCategory] = useState<Filter>("All");
  const [mode, setMode] = useState<ModeChoice>("all");
  const live = games.filter((g) => g.status === "live");
  const matchesMode = (g: Game, m: ModeChoice) => m === "all" || g.modes.includes(m);
  const matchesCategory = (g: Game) => category === "All" || g.category === category;
  // "Coming soon" teasers only show when no play-mode filter is set.
  const shown = games.filter((g) => matchesCategory(g) && (mode === "all" || (g.status === "live" && matchesMode(g, mode))));
  const counts = useMemo(() => {
    const c = { all: live.length } as Record<ModeChoice, number>;
    for (const m of playModes) c[m.id] = live.filter((g) => g.modes.includes(m.id)).length;
    return c;
  }, [live]);

  return (
    <section id="games" aria-labelledby="games-h" className="mx-auto max-w-6xl px-5 pb-20 pt-12 sm:px-6">
      <Reveal className="text-center">
        <RevealHeading id="games-h" className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Pick your <Scribble key="s">game</Scribble></RevealHeading>
        <p className="mt-3 text-lg text-muted">Play a bot or pass one device around, no internet needed. Go online to play friends anywhere.</p>
      </Reveal>
      <div className="mt-6"><JoinRoom /></div>
      <div className="mt-8 grid gap-3">
        <p className="text-center text-sm font-bold uppercase tracking-wider text-muted">How do you want to play?</p>
        <ModeFilter active={mode} counts={counts} onChange={(m) => { setMode(m); track("filter_games", { mode: m, category }); }} />
        <CategoryFilter categories={categories} active={category} onChange={(c) => { setCategory(c); track("filter_games", { mode, category: c }); }} />
      </div>
      <p className="sr-only" aria-live="polite">{shown.length} games shown</p>
      {shown.length ? (
        <ul key={`${mode}-${category}`} className="mt-10 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((g, i) => <GameCard key={g.id} game={g} index={i} />)}
        </ul>
      ) : (
        <div className="mx-auto mt-10 grid max-w-sm justify-items-center gap-3 text-center">
          <SearchX size={40} className="text-muted" aria-hidden="true" />
          <p className="font-bold">No games match both filters yet.</p>
          <button type="button" className={button("ghost", "md")} onClick={() => { setMode("all"); setCategory("All"); }}>Show every game</button>
        </div>
      )}
    </section>
  );
}
