import Navbar from "@/components/layout/Navbar";
import GameGrid from "@/components/landing/GameGrid";
import Footer from "@/components/layout/Footer";
import { MotionRoot } from "@/components/motion/Reveal";
import Backdrop from "@/components/landing/Backdrop";
import BachpanCorner from "@/components/landing/nostalgia/BachpanCorner";
import { liveGames } from "@/lib/catalogue";

/** The app opens straight on the games. */
export default function Home() {
  return (
    <MotionRoot>
      <Navbar />
      {/* The bar floats this far below its place in the page, so the page starts lower too. */}
      <main className="pt-[calc(0.75rem+var(--safe-top))]">
        <Backdrop kind="pinboard"><GameGrid games={liveGames} /></Backdrop>
        <Backdrop kind="gingham"><BachpanCorner /></Backdrop>
      </main>
      <Footer />
    </MotionRoot>
  );
}
