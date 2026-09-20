import Navbar from "@/components/layout/Navbar";
import Hero from "@/components/landing/Hero";
import ValueStrip from "@/components/landing/ValueStrip";
import GameGrid from "@/components/landing/GameGrid";
import Together from "@/components/landing/Together";
import HowItWorks from "@/components/landing/HowItWorks";
import FinalCTA from "@/components/landing/FinalCTA";
import Footer from "@/components/layout/Footer";
import { MotionRoot } from "@/components/motion/Reveal";

export default function Home() {
  return (
    <MotionRoot>
      <Navbar />
      <main>
        <Hero />
        <ValueStrip />
        <GameGrid />
        <Together />
        <HowItWorks />
        <FinalCTA />
      </main>
      <Footer />
    </MotionRoot>
  );
}
