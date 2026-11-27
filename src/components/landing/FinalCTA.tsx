"use client";
import { Sparkles } from "lucide-react";
import { Float, Reveal } from "@/components/motion/Reveal";
import { GrowIn } from "@/components/motion/Scroll";
import { button } from "@/lib/ui";
import { track } from "@/lib/analytics";

export default function FinalCTA() {
  return (
    <section aria-labelledby="cta-h" className="px-3 pb-20 sm:px-6">
      <GrowIn>
      <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-lav px-6 py-20 text-center sm:py-28">
        <div className="pointer-events-none absolute -left-16 -top-16 size-64 rounded-full bg-pink" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-20 -right-10 size-72 rounded-[45%_55%_50%_50%] bg-pink" aria-hidden="true" />
        <Float className="pointer-events-none absolute left-[8%] bottom-[14%]" dur={5} rotate={-12}><div className="size-14 rounded-2xl bg-sun sm:size-20" aria-hidden="true" /></Float>
        <Float className="pointer-events-none absolute right-[10%] top-[14%]" dur={6} delay={0.6}><div className="size-12 rounded-full bg-mint sm:size-16" aria-hidden="true" /></Float>
        <Float className="pointer-events-none absolute right-[24%] bottom-[10%] hidden sm:block" dur={4.5} delay={1} rotate={10}>
          <Sparkles size={48} strokeWidth={1.5} className="text-white" aria-hidden="true" />
        </Float>
        <div className="relative">
          <h2 id="cta-h" className="font-display text-5xl font-extrabold tracking-tight text-night sm:text-7xl">Got your people?</h2>
          <p className="mt-4 text-xl font-medium text-night sm:text-2xl">Now you just need a game.</p>
          <a href="#games" onClick={() => track("cta_click", { cta_id: "explore_games", location: "final_cta" })} className={button("ink", "lg", "mt-9")}>
            Explore Games
          </a>
        </div>
      </Reveal>
      </GrowIn>
    </section>
  );
}
