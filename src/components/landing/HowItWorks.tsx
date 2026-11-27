import { LayoutGrid, Play, Send } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { PinIn, Scribble, ScrollPath } from "@/components/motion/Scroll";

const steps = [
  { n: "01", title: "Pick a game", body: "Find something everyone wants to play.", bg: "bg-lav-soft", Icon: LayoutGrid, tilt: -2, tape: "var(--color-sun)" },
  { n: "02", title: "Share it", body: "Pass the phone, or send a room code so everyone joins on their own.", bg: "bg-pink-soft", Icon: Send, tilt: 1.5, tape: "var(--color-mint)" },
  { n: "03", title: "Start playing", body: "Jump in and have fun.", bg: "bg-mint-soft", Icon: Play, tilt: -1, tape: "var(--color-pink)" },
];

export default function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-h" className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
      <Reveal><h2 id="how-h" className="text-center font-display text-4xl font-extrabold tracking-tight sm:text-5xl">How it <Scribble color="var(--color-mint)">works</Scribble></h2></Reveal>
      <div className="relative mt-14">
        <ScrollPath className="pointer-events-none absolute inset-y-0 left-1/2 w-12 -translate-x-1/2 md:inset-x-0 md:inset-y-auto md:left-0 md:top-1/2 md:h-28 md:w-full md:translate-x-0 md:-translate-y-1/2" />
      <ol className="relative grid gap-12 md:grid-cols-3 md:gap-8">
        {steps.map((s, i) => (
          <PinIn as="li" key={s.n} tilt={s.tilt} delay={i * 0.12} className="relative">
            <span className="tape -top-3 left-1/2 -ml-11 rotate-2" style={{ "--tape": s.tape } as React.CSSProperties} aria-hidden="true" />
            <div className={`relative h-full overflow-hidden rounded-md p-7 shadow-[0_16px_26px_-18px_rgba(41,38,56,0.5)] ${s.bg}`}>
              <div className="flex items-start justify-between">
                <span className="font-display text-7xl font-extrabold leading-none text-ink sm:text-8xl">{s.n}</span>
                <s.Icon className="size-10 text-ink/70" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h3 className="mt-6 font-display text-2xl font-bold">{s.title}</h3>
              <p className="mt-2 text-[17px] text-ink/70">{s.body}</p>
            </div>
          </PinIn>
        ))}
      </ol>
      </div>
    </section>
  );
}
