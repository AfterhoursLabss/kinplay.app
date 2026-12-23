import type { ReactNode } from "react";
import { RevealHeading, Scribble, SlideIn, PinIn } from "@/components/motion/Scroll";
import { Reveal } from "@/components/motion/Reveal";
import Lattu from "./Lattu";
import OldTv from "./OldTv";
import Slate from "./Slate";

/** A taped scrapbook card holding one toy, with a handwritten-style caption. */
function Toy({ title, note, tape, children }: { title: string; note: string; tape: string; children: ReactNode }) {
  return (
    <div className="paper relative h-full rounded-[1.5rem] border border-line p-5">
      <span className="tape -top-3 left-1/2 -ml-11 -rotate-2" style={{ "--tape": tape } as React.CSSProperties} aria-hidden="true" />
      <h3 className="font-display text-xl font-extrabold">{title}</h3>
      <p className="mb-4 mt-1 text-sm text-muted">{note}</p>
      {children}
    </div>
  );
}

/**
 * Bachpan corner: toys from summer holidays at Nani's, on a checked tablecloth.
 * A chalk slate to doodle on, a lattu to spin, and the old TV whose channels are our games.
 */
export default function BachpanCorner() {
  return (
    <section id="bachpan" aria-labelledby="bachpan-h" className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-20">
      <RevealHeading id="bachpan-h" className="text-center font-display text-2xl font-extrabold tracking-tight sm:text-5xl">
        Bachpan <Scribble key="s" color="var(--color-sun)">corner</Scribble>
      </RevealHeading>
      <Reveal delay={0.1}>
        <p className="mx-auto mt-3 max-w-xl text-center text-base sm:mt-4 sm:text-lg text-muted">
          Remember summer holidays at Nani&apos;s? Scribble on the slate, spin the lattu, and flip through the old TV. Kinplay is for that same feeling.
        </p>
      </Reveal>
      <ul className="mt-14 grid gap-10 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        <SlideIn as="li" from="left" tilt={-1.5} className="h-full">
          <Toy title="Pati" note="Your school slate. Draw with a finger, wipe with the duster." tape="var(--color-mint)"><Slate /></Toy>
        </SlideIn>
        <PinIn as="li" tilt={1} delay={0.1} className="h-full md:order-3 md:col-span-2 md:mx-auto md:w-full md:max-w-md lg:order-none lg:col-span-1 lg:max-w-none">
          <Toy title="Purana TV" note="Turn the knob. Every channel is a game." tape="var(--color-sun)"><OldTv /></Toy>
        </PinIn>
        <SlideIn as="li" from="right" tilt={1.8} delay={0.15} className="h-full md:order-2 lg:order-none">
          <Toy title="Lattu" note="Press and hold to wind the string, then let go. Wind longer for a longer spin." tape="var(--color-pink)"><Lattu /></Toy>
        </SlideIn>
      </ul>
    </section>
  );
}
