"use client";
import type { ReactNode } from "react";
import { motion } from "framer-motion";

export type BackdropKind = "paper" | "graph" | "pinboard" | "gingham" | "confetti" | "ruled" | "index";

/**
 * A full-width paper pattern behind one landing section. It fades in as the section scrolls
 * into view (the hero's crumpled paper is static and there from the start),
 * and its top and bottom edges fade out so neighbouring sections blend. Styles in globals.css.
 */
export default function Backdrop({ kind, children }: { kind: BackdropKind; children: ReactNode }) {
  const fade = "[mask-image:linear-gradient(to_bottom,transparent,#000_14%,#000_86%,transparent)]";

  return (
    <div className="relative isolate overflow-x-clip">
      {kind === "paper" ? (
        <div className="backdrop-paper pointer-events-none absolute inset-x-0 -top-24 bottom-0 -z-10 [mask-image:linear-gradient(to_bottom,#000_75%,transparent)]" aria-hidden="true" />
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
