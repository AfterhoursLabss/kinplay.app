import type { Metadata } from "next";
import GameShell from "@/components/layout/GameShell";
import Imposter from "@/games/imposter";

export const metadata: Metadata = { title: "Imposter — Kinplay" };

export default function Page() {
  return (
    <GameShell title="Imposter" blurb="Everyone gets a word. One of you got a different one. Find them.">
      <Imposter />
    </GameShell>
  );
}
