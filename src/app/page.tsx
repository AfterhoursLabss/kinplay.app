import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import ValueStrip from "@/components/ValueStrip";
import GameGrid from "@/components/GameGrid";
import Together from "@/components/Together";
import HowItWorks from "@/components/HowItWorks";
import FinalCTA from "@/components/FinalCTA";
import Footer from "@/components/Footer";
import { MotionRoot } from "@/components/Reveal";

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
