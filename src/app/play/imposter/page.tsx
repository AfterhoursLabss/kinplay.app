import type { Metadata } from "next";
import { VenetianMask } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import Imposter from "@/games/imposter";

export const metadata: Metadata = {
  title: "Imposter",
  description: "Everyone gets a word. One of you got a different one. Find them.",
};

export default function Page() {
  return (
    <GameShell title="Imposter" icon={VenetianMask}>
      <Imposter />
    </GameShell>
  );
}
