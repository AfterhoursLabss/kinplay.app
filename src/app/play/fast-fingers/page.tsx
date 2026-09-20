import type { Metadata } from "next";
import GameShell from "@/components/layout/GameShell";
import FastFingers from "@/games/fast-fingers";

export const metadata: Metadata = { title: "Fast Fingers — Kinplay" };

export default function Page() {
  return (
    <GameShell title="Fast Fingers" blurb="A two-player reflex duel. Lay the phone flat and face each other.">
      <FastFingers />
    </GameShell>
  );
}
