import { Gamepad2, Users, Zap } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";

const items = [
  { Icon: Gamepad2, title: "Pick a game", body: "Browse games everyone can enjoy.", bg: "bg-lav-soft" },
  { Icon: Users, title: "Bring your people", body: "Play with friends, cousins and family.", bg: "bg-pink-soft" },
  { Icon: Zap, title: "Start instantly", body: "Click a game and jump right in.", bg: "bg-sun-soft" },
];

export default function ValueStrip() {
  return (
    <section aria-labelledby="value-h" className="border-y border-line bg-card/60">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-6">
        <Reveal>
          <h2 id="value-h" className="text-center font-display text-3xl font-extrabold tracking-tight sm:text-4xl">One place. All your games.</h2>
        </Reveal>
        <ul className="mt-10 grid gap-8 sm:grid-cols-3">
          {items.map((it, i) => (
            <li key={it.title}>
              <Reveal delay={i * 0.08} className="flex items-start gap-4">
                <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${it.bg}`} aria-hidden="true"><it.Icon size={24} strokeWidth={1.75} /></span>
                <div>
                  <h3 className="font-display text-lg font-bold">{it.title}</h3>
                  <p className="mt-1 text-muted">{it.body}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
