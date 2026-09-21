"use client";
import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Faq } from "@/data/seo";
import { sfx } from "@/lib/feedback";

/**
 * Questions and answers as a smooth accordion (one open at a time). Every answer stays in the
 * server-rendered HTML, only hidden visually, so search engines read all of it. The same text is
 * sent as FAQPage structured data.
 */
export default function FaqList({ faq }: { faq: Faq[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();
  return (
    <dl className="mt-4 grid gap-3">
      {faq.map((f, i) => {
        const isOpen = open === i;
        return (
          <div key={f.q} className={`rounded-2xl border-2 bg-card transition-colors duration-300 ${isOpen ? "border-lav-strong" : "border-line"}`}>
            <dt>
              <button
                type="button" aria-expanded={isOpen} aria-controls={`${id}-${i}`} data-sfx="off"
                onClick={() => { sfx.tap(); setOpen(isOpen ? null : i); }}
                className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left font-display text-lg font-bold"
              >
                <span>{f.q}</span>
                <span className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-300 ${isOpen ? "bg-lav-strong text-white" : "bg-lav-soft text-lav-text"}`}>
                  <ChevronDown size={18} strokeWidth={3} aria-hidden="true" className={`transition-transform duration-300 motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`} />
                </span>
              </button>
            </dt>
            <dd
              id={`${id}-${i}`}
              className={`grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-out motion-reduce:transition-none ${isOpen ? "visible grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0"}`}
            >
              <div className="overflow-hidden"><p className="px-4 pb-4 text-muted">{f.a}</p></div>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
