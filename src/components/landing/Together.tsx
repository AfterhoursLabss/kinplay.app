"use client";
import Avatar from "@/components/art/Avatar";
import { Float, Reveal } from "@/components/motion/Reveal";

const people = [
  { pos: "left-[4%] top-[8%]", bg: "#FFB7C5", variant: 1, skin: 1, bubble: "Rematch??", bpos: "left-[18%] top-[0%]" },
  { pos: "right-[4%] top-[12%]", bg: "#A8D8C8", variant: 0, skin: 2, bubble: "I’m in 🙌", bpos: "right-[20%] top-[2%]" },
  { pos: "left-[2%] bottom-[10%]", bg: "#FFD98E", variant: 2, skin: 0, bubble: "Send the link!", bpos: "left-[16%] bottom-[0%]" },
  { pos: "right-[6%] bottom-[8%]", bg: "#8B7CF6", variant: 3, skin: 3, bubble: "One more round", bpos: "right-[18%] bottom-[0%]" },
];

export default function Together() {
  return (
    <section id="about" aria-labelledby="together-h" className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-6 lg:grid-cols-2">
      <Reveal>
        <h2 id="together-h" className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
          Made for the people you actually want to play with.
        </h2>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
          Whether it’s your cousins in another room, friends on a weekend call, or your group chat looking for something to do — find a game and get everyone playing.
        </p>
      </Reveal>
      <div className="relative mx-auto aspect-square w-full max-w-md" aria-hidden="true">
        <div className="absolute inset-[8%] rounded-[46%_54%_48%_52%/52%_46%_54%_48%] bg-pink-soft" />
        <svg className="absolute inset-0 size-full text-ink" viewBox="0 0 100 100" fill="none">
          {[[22, 24], [78, 28], [20, 76], [80, 74]].map(([x, y]) => (
            <line key={`${x}${y}`} x1="50" y1="50" x2={x} y2={y} stroke="currentColor" strokeOpacity=".25" strokeWidth=".6" strokeDasharray="1.5 2.5" strokeLinecap="round" />
          ))}
        </svg>
        <Float className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" dur={6}>
          <div className="grid size-28 place-items-center rounded-[2rem] border border-line bg-card shadow-[0_8px_24px_rgba(41,38,56,0.08)]" style={{ transform: "rotate(-6deg)" }}>
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
              <rect x="6" y="18" width="52" height="30" rx="15" fill="#8B7CF6" />
              <path d="M20 26v14M13 33h14" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
              <circle cx="42" cy="30" r="3.5" fill="#FFD98E" /><circle cx="49" cy="37" r="3.5" fill="#FFB7C5" />
            </svg>
          </div>
        </Float>
        {people.map((p, i) => (
          <div key={p.bubble}>
            <Float className={`absolute ${p.pos}`} dur={4 + i * 0.5} delay={i * 0.4}>
              <Avatar bg={p.bg} variant={p.variant} skin={p.skin} size={72} className="ring-4 ring-white" />
            </Float>
            <span className={`absolute ${p.bpos} rounded-full border border-line bg-card px-3 py-1.5 text-xs font-bold shadow-sm sm:text-sm`}>{p.bubble}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
