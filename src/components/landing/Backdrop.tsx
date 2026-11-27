"use client";
import type { ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

export type BackdropKind = "paper" | "graph" | "pinboard" | "confetti" | "ruled" | "index";

/**
 * A full-width paper pattern behind one landing section. It fades in as the section scrolls
 * into view (the hero's crumpled paper is there from the start and drifts gently with scroll),
 * and its top and bottom edges fade out so neighbouring sections blend. Styles in globals.css.
 */
export default function Backdrop({ kind, children }: { kind: BackdropKind; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const drift = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, 120]);
  const fade = "[mask-image:linear-gradient(to_bottom,transparent,#000_14%,#000_86%,transparent)]";

  return (
    <div ref={ref} className="relative isolate overflow-x-clip">
      {kind === "paper" ? (
        <motion.div className={`backdrop-paper pointer-events-none absolute inset-x-0 -top-24 bottom-0 -z-10 [mask-image:linear-gradient(to_bottom,#000_75%,transparent)]`} style={{ y: drift }} aria-hidden="true" />
      ) : (
        <motion.div
          className={`backdrop-${kind} pointer-events-none absolute inset-0 -z-10 ${fade}`}
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ margin: "-25% 0px -25% 0px" }}
          transition={{ duration: 0.8, ease: "easeOut" }} aria-hidden="true"
        />
      )}
      {children}
    </div>
  );
}
