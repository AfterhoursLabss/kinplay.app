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
import { ScrollProgress } from "@/components/motion/Scroll";
import Backdrop from "@/components/landing/Backdrop";
import Kite from "@/components/landing/nostalgia/Kite";
import BachpanCorner from "@/components/landing/nostalgia/BachpanCorner";
import JsonLd from "@/components/seo/JsonLd";
import { homeJsonLd } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <MotionRoot>
      <JsonLd data={homeJsonLd()} />
      <ScrollProgress />
      <Navbar />
      <main>
        <Backdrop kind="paper"><Kite /><Hero /></Backdrop>
        <Backdrop kind="graph"><ValueStrip /></Backdrop>
        <Backdrop kind="pinboard"><GameGrid /></Backdrop>
        <Backdrop kind="gingham"><BachpanCorner /></Backdrop>
        <Backdrop kind="confetti"><Together /></Backdrop>
        <Backdrop kind="ruled"><HowItWorks /></Backdrop>
        <Backdrop kind="index"><HomeFaq /></Backdrop>
        <FinalCTA />
      </main>
      <Footer />
    </MotionRoot>
  );
}
