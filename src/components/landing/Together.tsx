"use client";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { Gamepad2 } from "lucide-react";
import Avatar from "@/components/art/Avatar";
import { Float, Reveal } from "@/components/motion/Reveal";
import { Parallax, RevealHeading, Scribble } from "@/components/motion/Scroll";

const people = [
  { pos: "left-[4%] top-[8%]", bg: "#FFB7C5", variant: 1, skin: 1, bubble: "Rematch??", bpos: "left-[18%] top-[0%]", from: [-220, -160] },
  { pos: "right-[4%] top-[12%]", bg: "#A8D8C8", variant: 0, skin: 2, bubble: "I’m in!", bpos: "right-[20%] top-[2%]", from: [220, -180] },
  { pos: "left-[2%] bottom-[10%]", bg: "#FFD98E", variant: 2, skin: 0, bubble: "Send the link!", bpos: "left-[16%] bottom-[0%]", from: [-240, 170] },
  { pos: "right-[6%] bottom-[8%]", bg: "#8B7CF6", variant: 3, skin: 3, bubble: "One more round", bpos: "right-[18%] bottom-[0%]", from: [230, 190] },
];

/** Each person flies in from far away and settles around the game as the section scrolls into view. */
function Arrive({ progress, from, children }: { progress: MotionValue<number>; from: readonly number[]; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const x = useTransform(progress, [0, 1], [reduced ? 0 : from[0], 0]);
  const y = useTransform(progress, [0, 1], [reduced ? 0 : from[1], 0]);
  const opacity = useTransform(progress, [0, 0.5], [reduced ? 1 : 0, 1]);
  return <motion.div className="absolute inset-0" style={{ x, y, opacity }}>{children}</motion.div>;
}

export default function Together() {
  const art = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: art, offset: ["start end", "center center"] });
  return (
    <section id="about" aria-labelledby="together-h" className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-6 lg:grid-cols-2">
      <Reveal>
        <RevealHeading id="together-h" className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
          Made for the people you <Scribble key="s">actually</Scribble> want to play with.
        </RevealHeading>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
          Whether it’s your cousins in the same room or friends in another city, pick a game and get everyone playing: on one phone, or each on their own with a room code.
        </p>
      </Reveal>
      <div ref={art} className="relative mx-auto aspect-square w-full max-w-md" aria-hidden="true">
        <Parallax className="absolute inset-[8%]" speed={0.25}><div className="size-full rounded-[46%_54%_48%_52%/52%_46%_54%_48%] bg-pink-soft" /></Parallax>
        <svg className="absolute inset-0 size-full text-ink" viewBox="0 0 100 100" fill="none">
          {[[22, 24], [78, 28], [20, 76], [80, 74]].map(([x, y]) => (
            <line key={`${x}${y}`} x1="50" y1="50" x2={x} y2={y} stroke="currentColor" strokeOpacity=".25" strokeWidth=".6" strokeDasharray="1.5 2.5" strokeLinecap="round" />
          ))}
        </svg>
        <Float className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" dur={6}>
          <div className="grid size-28 place-items-center rounded-[2rem] border border-line bg-card shadow-[0_8px_24px_rgba(41,38,56,0.08)]" style={{ transform: "rotate(-6deg)" }}>
            <Gamepad2 size={56} strokeWidth={1.75} className="text-lav-strong" aria-hidden="true" />
          </div>
        </Float>
        {people.map((p, i) => (
          <Arrive key={p.bubble} progress={scrollYProgress} from={p.from}>
            <Float className={`absolute ${p.pos}`} dur={4 + i * 0.5} delay={i * 0.4}>
              <Avatar bg={p.bg} variant={p.variant} skin={p.skin} size={72} className="ring-4 ring-white" />
            </Float>
            <span className={`absolute ${p.bpos} rounded-full border border-line bg-card px-3 py-1.5 text-xs font-bold shadow-sm sm:text-sm`}>{p.bubble}</span>
          </Arrive>
        ))}
      </div>
    </section>
  );
}
