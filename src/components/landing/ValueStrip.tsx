import { Gamepad2, LockOpen, Smartphone, Users, Zap, type LucideIcon } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { RevealHeading, Scribble, SlideIn } from "@/components/motion/Scroll";
import { liveGames, livePlayerRange } from "@/lib/catalogue";

const features: { Icon: LucideIcon; title: string; body: string; bg: string; edge: string }[] = [
  { Icon: Gamepad2, title: "Pick a game", body: "Browse games everyone can enjoy, from quick reflex duels to word bluffing.", bg: "bg-lav-soft", edge: "var(--lav-soft)" },
  { Icon: Users, title: "Bring your people", body: "Play with friends, cousins and family. Pass one phone around, or join online from anywhere.", bg: "bg-pink-soft", edge: "var(--pink-soft)" },
  { Icon: Zap, title: "Start instantly", body: "Click a game and jump right in. Nothing to install, nobody to sign up.", bg: "bg-sun-soft", edge: "var(--sun-soft)" },
];

export default function ValueStrip() {
  const { max } = livePlayerRange();
  const facts: { Icon: LucideIcon; text: string }[] = [
    { Icon: Gamepad2, text: `${liveGames.length} games live` },
    { Icon: Users, text: `Up to ${max} players` },
    { Icon: Smartphone, text: "One phone or online" },
    { Icon: LockOpen, text: "Free, no sign-up" },
  ];
  return (
    <section aria-labelledby="value-h" className="px-3 py-14 sm:px-6 sm:py-20">
      <div className="paper relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] border border-line px-5 py-12 sm:px-10 sm:py-16">
        <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-lav-soft" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full bg-pink-soft" aria-hidden="true" />
        <div className="pointer-events-none absolute right-[12%] bottom-10 hidden size-10 rounded-full bg-sun sm:block" aria-hidden="true" />

        <Reveal className="relative mx-auto max-w-2xl text-center">
          <p className="mx-auto w-fit rounded-full bg-lav-soft px-4 py-1.5 text-sm font-bold text-lav-text">Why Kinplay</p>
          <RevealHeading id="value-h" className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            One place. All your <Scribble key="s" color="var(--color-sun)">games.</Scribble>
          </RevealHeading>
          <p className="mt-4 text-lg text-muted">Everything for game night in a single tab, ready in a couple of taps.</p>
        </Reveal>

        <ul className="relative mt-10 grid gap-4 sm:mt-12 sm:grid-cols-3 sm:gap-5">
          {features.map(({ Icon, title, body, bg, edge }, i) => (
            <SlideIn as="li" key={title} from={i % 2 ? "right" : "left"} tilt={[-1.5, 1, -0.7][i]} delay={i * 0.12} className="relative h-full">
                <span className="tape -top-3 left-6 -rotate-3" style={{ "--tape": ["var(--color-pink)", "var(--color-mint)", "var(--color-lav)"][i] } as React.CSSProperties} aria-hidden="true" />
                <div className={`group flex h-full items-start gap-4 rounded-[1.5rem] border border-line p-5 shadow-[0_12px_22px_-16px_rgba(41,38,56,0.4)] transition duration-300 motion-safe:hover:-translate-y-1 sm:block sm:p-6 ${bg}`}>
                  <div className="flex shrink-0 items-start justify-between">
                    <span
                      className="grid size-12 place-items-center rounded-2xl border-2 border-line bg-card text-lav-text sm:size-14"
                      style={{ boxShadow: `0 4px 0 0 ${edge}, 0 4px 0 1px var(--line)` }}
                      aria-hidden="true"
                    >
                      <Icon size={26} strokeWidth={1.75} />
                    </span>
                    <span className="hidden font-display text-5xl font-extrabold leading-none text-ink/10 sm:block" aria-hidden="true">0{i + 1}</span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-extrabold sm:mt-5 sm:text-2xl">{title}</h3>
                    <p className="mt-1.5 text-base leading-relaxed text-ink/70 sm:mt-2 sm:text-[17px]">{body}</p>
                  </div>
                </div>
            </SlideIn>
          ))}
        </ul>

        <Reveal delay={0.1} className="relative mt-8 sm:mt-10">
          <ul className="mx-auto grid max-w-md grid-cols-2 gap-2.5 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center">
            {facts.map(({ Icon, text }) => (
              <li key={text} className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-cream px-3 py-2 text-sm font-semibold sm:px-4 sm:text-[15px]">
                <Icon size={16} strokeWidth={2} className="text-lav-text" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
