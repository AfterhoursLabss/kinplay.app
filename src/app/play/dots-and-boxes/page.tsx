import type { Metadata } from "next";
import { Grip } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import DotsAndBoxes from "@/games/dots-and-boxes";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("dots-and-boxes");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("dots-and-boxes")} />
      <GameShell gameId="dots-and-boxes" title="Dots and Boxes" icon={Grip} wide="xl">
        <DotsAndBoxes />
      </GameShell>
      <GameInfo id="dots-and-boxes" />
    </GamePhaseProvider>
  );
}
