import Link from "next/link";
import { collections, homeFaq } from "@/data/collections";
import FaqList from "@/components/seo/FaqList";

/** Plain-language answers plus links to the topic pages; the same text is sent as FAQPage structured data. */
export default function HomeFaq() {
  return (
    <section id="faq" aria-labelledby="faq-h" className="mx-auto max-w-3xl px-5 py-16 sm:px-6">
      <h2 id="faq-h" className="text-center font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Questions, answered</h2>
      <FaqList faq={homeFaq} />
      <p className="mt-8 text-center text-muted">Looking for something specific?</p>
      <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2 font-semibold text-lav-text">
        {collections.map((c) => <li key={c.slug}><Link href={`/games/${c.slug}`} className="hover:underline">{c.heading}</Link></li>)}
      </ul>
    </section>
  );
}
