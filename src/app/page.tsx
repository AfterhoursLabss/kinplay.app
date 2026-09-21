import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import Hero from "@/components/landing/Hero";
import ValueStrip from "@/components/landing/ValueStrip";
import GameGrid from "@/components/landing/GameGrid";
import Together from "@/components/landing/Together";
import HowItWorks from "@/components/landing/HowItWorks";
import HomeFaq from "@/components/landing/HomeFaq";
import FinalCTA from "@/components/landing/FinalCTA";
import Footer from "@/components/layout/Footer";
import { MotionRoot } from "@/components/motion/Reveal";
import JsonLd from "@/components/seo/JsonLd";
import { homeJsonLd } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <MotionRoot>
      <JsonLd data={homeJsonLd()} />
      <Navbar />
      <main>
        <Hero />
        <ValueStrip />
        <GameGrid />
        <Together />
        <HowItWorks />
        <HomeFaq />
        <FinalCTA />
      </main>
      <Footer />
    </MotionRoot>
  );
}
