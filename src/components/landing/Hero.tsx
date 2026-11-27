"use client";
import { useEffect, useRef, useState } from "react";
import { Dice5 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import type { Game } from "@/data/games";
import { liveGames } from "@/lib/catalogue";
import GameArt from "@/components/art/GameArt";
import Avatar from "@/components/art/Avatar";
import { Float } from "@/components/motion/Reveal";
import { button } from "@/lib/ui";
import { track } from "@/lib/analytics";

const ease = [0.22, 1, 0.36, 1] as const;
const rise = (i: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay: 0.08 * i, ease },
});

const SLOTS = [
  { className: "left-0 top-4", rotate: -6, delay: 0, fan: [-90, -60, -16] },
  { className: "right-0 top-[8.5rem] sm:top-40", rotate: 5, delay: 0.8, fan: [100, -20, 18] },
  { className: "bottom-2 left-[14%]", rotate: -3, delay: 1.6, fan: [-40, 90, -10] },
] as const;
const ROTATE_MS = 3600;

/**
 * Which live games the hero cards show. Starts with the first few and then swaps
 * one card at a time so the shelf keeps changing. Adding a live game to the
 * catalogue makes it appear here automatically.
 */
function useShelf(count: number) {
  const size = Math.min(count, liveGames.length);
  const [slots, setSlots] = useState(() => Array.from({ length: size }, (_, i) => i));
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || liveGames.length <= size) return;
    let turn = 0;
    const id = setInterval(() => {
      setSlots((prev) => {
        const slot = turn++ % prev.length;
        let next = (prev[slot] + 1) % liveGames.length;
        while (prev.includes(next)) next = (next + 1) % liveGames.length;
        return prev.map((v, i) => (i === slot ? next : v));
      });
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [reduced, size]);

  return slots.map((i) => liveGames[i]);
}

/** As you scroll past the hero, each card slides and turns away from the others, like a hand of photos fanning out. */
function MiniCard({ game, className, rotate, delay, fan, progress }: { game: Game; className: string; rotate: number; delay: number; fan: readonly number[]; progress: MotionValue<number> }) {
  const reduced = useReducedMotion();
  const x = useTransform(progress, [0, 1], [0, reduced ? 0 : fan[0]]);
  const y = useTransform(progress, [0, 1], [0, reduced ? 0 : fan[1]]);
  const turn = useTransform(progress, [0, 1], [0, reduced ? 0 : fan[2]]);
  return (
    <motion.div className={`absolute ${className}`} style={{ x, y, rotate: turn }}>
    <Float rotate={rotate} delay={delay} amp={12} dur={5 + delay}>
      <div className="paper w-[9.5rem] rounded-lg border border-line p-2 pb-3 sm:w-48" style={{ transform: `rotate(${rotate}deg)` }}>
        <span className="tape -top-3 left-1/2 -ml-8 !w-16 -rotate-6" style={{ "--tape": "var(--color-sun)" } as React.CSSProperties} aria-hidden="true" />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={game.id}
            initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.25 }}
          >
            <GameArt art={game.art} accent={game.accent} className="aspect-[8/5] w-full rounded-sm" />
            <div className="flex items-center justify-between px-1.5 pb-1 pt-2.5">
              <span className="font-display text-sm font-bold sm:text-base">{game.title}</span>
              <span className="text-xs text-muted">{game.players.split(" ")[0]}</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </Float>
    </motion.div>
  );
}

function Shelf({ progress }: { progress: MotionValue<number> }) {
  const shown = useShelf(SLOTS.length);
  return shown.map((game, i) => <MiniCard key={i} game={game} {...SLOTS[i]} progress={progress} />);
}

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : -140]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.85], [1, reduced ? 1 : 0.15]);
  const shelfScale = useTransform(scrollYProgress, [0, 1], [1, reduced ? 1 : 0.9]);
  return (
    <section ref={ref} id="top" className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 sm:px-6 md:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pb-24">
      <motion.div className="relative z-10" style={{ y: textY, opacity: textOpacity }}>
        <motion.p {...rise(0)} className="inline-flex items-center gap-2 rounded-full bg-mint-soft px-3.5 py-1.5 text-sm font-semibold">
          <span className="size-2 rounded-full bg-mint" aria-hidden="true" /> Game night, sorted
        </motion.p>
        <motion.h1 {...rise(1)} className="mt-5 font-display text-[3.2rem] font-extrabold leading-[0.98] tracking-tight sm:text-7xl lg:text-[5.5rem]">
          Games are better{" "}
          <span className="relative inline-block">
            <span className="relative z-10">together.</span>
            <svg className="absolute -bottom-1 left-0 -z-0 h-3 w-full sm:h-4" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 9 Q50 1 100 8 T198 6" stroke="#FFB7C5" strokeWidth="10" strokeLinecap="round" fill="none" />
            </svg>
          </span>
        </motion.h1>
        <motion.p {...rise(2)} className="mt-6 max-w-lg text-lg leading-relaxed text-muted sm:text-xl">
          Discover fun games to play with your cousins, friends, and everyone in between. Pick a game and start playing.
        </motion.p>
        <motion.div {...rise(3)} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a href="#games" onClick={() => track("cta_click", { cta_id: "explore_games", location: "hero" })} className={button("primary", "lg")}>
            Explore Games
          </a>
          <a href="#how" onClick={() => track("cta_click", { cta_id: "how_it_works", location: "hero" })} className={button("ghost", "lg")}>
            How It Works
          </a>
        </motion.div>
        <motion.div {...rise(4)} className="mt-8 flex items-center gap-3">
          <div className="flex -space-x-2.5">
            <Avatar bg="#FFB7C5" variant={1} skin={1} className="ring-2 ring-cream" size={36} />
            <Avatar bg="#A8D8C8" variant={0} skin={2} className="ring-2 ring-cream" size={36} />
            <Avatar bg="#FFD98E" variant={2} skin={0} className="ring-2 ring-cream" size={36} />
            <Avatar bg="#8B7CF6" variant={3} skin={3} className="ring-2 ring-cream" size={36} />
          </div>
          <p className="text-sm text-muted">Made for 2–12 players, one link away.</p>
        </motion.div>
      </motion.div>

      {/* Game shelf floating in space */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.2, ease }}
        className="relative mx-auto h-[26rem] w-full max-w-md sm:h-[30rem] sm:max-w-lg" aria-hidden="true"
        style={{ scale: shelfScale }}
      >
        <div className="absolute inset-x-4 inset-y-6 rounded-[45%_55%_50%_50%/55%_45%_55%_45%] bg-lav-soft" />
        <div className="absolute -right-2 top-2 size-24 rounded-full bg-sun" />
        <div className="absolute -left-1 bottom-10 size-16 rounded-full bg-pink" />
        <Float className="absolute left-1/2 top-1/2 size-14 -translate-x-1/2 -translate-y-1/2" dur={6}>
          <div className="grid size-14 place-items-center rounded-2xl bg-ink text-2xl text-cream" style={{ transform: "rotate(12deg)" }}>
            <Dice5 size={30} aria-hidden="true" />
          </div>
        </Float>
        <Shelf progress={scrollYProgress} />
        <Float className="absolute right-[10%] top-2" dur={4} delay={0.4}><Avatar bg="#FFB7C5" variant={1} size={52} className="ring-4 ring-white" /></Float>
        <Float className="absolute bottom-24 right-2" dur={4.5} delay={1}><Avatar bg="#A8D8C8" variant={0} skin={2} size={48} className="ring-4 ring-white" /></Float>
        <Float className="absolute left-2 top-[46%]" dur={5} delay={0.2}><Avatar bg="#FFD98E" variant={2} size={44} className="ring-4 ring-white" /></Float>
        <Float className="absolute bottom-1 right-[22%]" dur={3.6}><span className="grid h-8 place-items-center rounded-full border border-line bg-card px-3 text-sm font-bold shadow-sm">I’m in!</span></Float>
      </motion.div>
    </section>
  );
}
