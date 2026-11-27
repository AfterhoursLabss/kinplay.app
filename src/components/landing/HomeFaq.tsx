import { homeFaq } from "@/data/collections";
import FaqList from "@/components/seo/FaqList";
import TopicMarquee from "./TopicMarquee";
import { RevealHeading, Scribble } from "@/components/motion/Scroll";
import { Reveal } from "@/components/motion/Reveal";

/** Plain-language answers in an accordion, then a marquee of topic and game links. Same text is sent as FAQPage structured data. */
export default function HomeFaq() {
  return (
    <section id="faq" aria-labelledby="faq-h" className="py-16">
      <div className="mx-auto max-w-3xl px-5 sm:px-6">
        <RevealHeading id="faq-h" className="text-center font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Questions, <Scribble key="s" color="var(--color-sun)">answered</Scribble></RevealHeading>
        <Reveal delay={0.15}><FaqList faq={homeFaq} /></Reveal>
      </div>
      <TopicMarquee />
    </section>
  );
}
