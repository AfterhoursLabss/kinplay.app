import type { Faq } from "@/data/seo";

/** Questions and answers as visible HTML (the same text is sent as FAQPage structured data). */
export default function FaqList({ faq }: { faq: Faq[] }) {
  return (
    <dl className="mt-4 grid gap-3">
      {faq.map((f) => (
        <div key={f.q} className="rounded-2xl border border-line bg-card px-4 py-3.5">
          <dt className="font-display text-lg font-bold">{f.q}</dt>
          <dd className="mt-1 text-muted">{f.a}</dd>
        </div>
      ))}
    </dl>
  );
}
