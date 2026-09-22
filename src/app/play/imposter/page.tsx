import type { Metadata } from "next";
import { VenetianMask } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import Imposter from "@/games/imposter";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("imposter");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("imposter")} />
      <GameShell gameId="imposter" title="Imposter" icon={VenetianMask}>
        <Imposter />
      </GameShell>
      <GameInfo id="imposter" />
    </GamePhaseProvider>
  );
}
