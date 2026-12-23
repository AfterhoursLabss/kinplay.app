"use client";
import { useMemo, useState } from "react";
import { SearchX, WifiOff } from "lucide-react";
import { categories, games as allGames, playModes, type Game } from "@/data/games";
import CategoryFilter, { type Filter } from "@/components/landing/CategoryFilter";
import ModeFilter, { type ModeChoice } from "@/components/landing/ModeFilter";
import JoinRoom from "@/components/landing/JoinRoom";
import GameCard from "@/components/landing/GameCard";
import { track } from "@/lib/analytics";
import Select from "@/components/game/Select";
import { Scribble } from "@/components/motion/Scroll";
import { button } from "@/lib/ui";
import { useOnline } from "@/lib/useOnline";

/** Pass `games` from an API later; defaults to the hardcoded list. */
export default function GameGrid({ games = allGames }: { games?: Game[] }) {
  const [category, setCategory] = useState<Filter>("All");
  const online = useOnline();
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

  function pickCategory(c: Filter) {
    setCategory(c);
    track("filter_games", { mode, category: c });
  }

  return (
    <section id="games" aria-labelledby="games-h" className="mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-6 sm:pb-20 sm:pt-12">
      {/* Phones: heading and category menu share one row, so games start near the top. */}
      <div className="flex items-center justify-between gap-3 sm:block sm:text-center">
        <h1 id="games-h" className="whitespace-nowrap font-display text-2xl font-extrabold tracking-tight max-[380px]:text-xl sm:text-5xl">Pick your <Scribble>game</Scribble></h1>
        <p className="mt-3 hidden text-lg text-muted sm:block">Play a bot or pass one device around, no internet needed. Go online to play friends anywhere.</p>
        <div className="w-40 min-w-0 sm:hidden">
          <Select label="Type of game" hideLabel value={category} onChange={(v) => pickCategory(v as Filter)}>
            {categories.map((c) => <option key={c} value={c}>{c === "All" ? "All types" : c}</option>)}
          </Select>
        </div>
      </div>
      {!online && (
        <p role="status" className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-sun-soft px-3 py-2 text-sm font-semibold sm:mx-auto sm:mt-6 sm:w-fit sm:px-4">
          <WifiOff size={16} className="shrink-0" aria-hidden="true" /> You&apos;re offline. Every game still works on this device.
        </p>
      )}
      <div className="mt-3 grid gap-3 sm:mt-8">
        <ModeFilter active={mode} counts={counts} onChange={(m) => { setMode(m); track("filter_games", { mode: m, category }); }} />
        <div className="hidden sm:block"><CategoryFilter categories={categories} active={category} onChange={pickCategory} /></div>
      </div>
      {mode === "online" && online && <div className="mt-4 sm:mt-6"><JoinRoom /></div>}
      <p className="sr-only" aria-live="polite">{shown.length} games shown</p>
      {shown.length ? (
        <ul key={`${mode}-${category}`} className="mt-4 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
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
