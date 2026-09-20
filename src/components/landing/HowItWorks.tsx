import { Reveal } from "@/components/motion/Reveal";

const steps = [
  { n: "01", title: "Pick a game", body: "Find something everyone wants to play.", bg: "bg-lav-soft", art: (
    <svg viewBox="0 0 80 60" aria-hidden="true" className="h-16 text-ink"><rect x="6" y="8" width="34" height="44" rx="8" fill="#fff" stroke="currentColor" strokeWidth="2.5" transform="rotate(-8 23 30)" /><rect x="34" y="8" width="34" height="44" rx="8" fill="#8B7CF6" stroke="currentColor" strokeWidth="2.5" transform="rotate(8 51 30)" /></svg>) },
  { n: "02", title: "Share it", body: "Send the game to your friends or cousins.", bg: "bg-pink-soft", art: (
    <svg viewBox="0 0 80 60" aria-hidden="true" className="h-16 text-ink"><path d="M8 30 L72 8 L52 52 L38 36z" fill="#fff" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" /><path d="M38 36 L72 8" stroke="currentColor" strokeWidth="2.5" /><circle cx="14" cy="50" r="5" fill="#FFB7C5" /></svg>) },
  { n: "03", title: "Start playing", body: "Jump in and have fun.", bg: "bg-mint-soft", art: (
    <svg viewBox="0 0 80 60" aria-hidden="true" className="h-16 text-ink"><circle cx="40" cy="30" r="22" fill="#A8D8C8" stroke="currentColor" strokeWidth="2.5" /><path d="M34 21 L52 30 L34 39z" fill="#fff" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" /></svg>) },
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
                {s.art}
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
