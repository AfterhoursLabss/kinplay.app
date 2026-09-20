import { LayoutGrid, Play, Send } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";

const steps = [
  { n: "01", title: "Pick a game", body: "Find something everyone wants to play.", bg: "bg-lav-soft", Icon: LayoutGrid },
  { n: "02", title: "Share it", body: "Send the game to your friends or cousins.", bg: "bg-pink-soft", Icon: Send },
  { n: "03", title: "Start playing", body: "Jump in and have fun.", bg: "bg-mint-soft", Icon: Play },
];

export default function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-h" className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
      <Reveal><h2 id="how-h" className="text-center font-display text-4xl font-extrabold tracking-tight sm:text-5xl">How it works</h2></Reveal>
      <ol className="mt-12 grid gap-5 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.n}>
            <Reveal delay={i * 0.1} className={`relative h-full overflow-hidden rounded-[2rem] p-7 ${s.bg}`}>
              <div className="flex items-start justify-between">
                <span className="font-display text-7xl font-extrabold leading-none text-ink sm:text-8xl">{s.n}</span>
                <s.Icon className="size-10 text-ink/70" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <h3 className="mt-6 font-display text-2xl font-bold">{s.title}</h3>
              <p className="mt-2 text-[17px] text-ink/70">{s.body}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
