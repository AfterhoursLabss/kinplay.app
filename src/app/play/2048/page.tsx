import type { Metadata } from "next";
import { Grid2x2 } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import Game2048 from "@/games/2048";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("2048");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("2048")} />
      <GameShell gameId="2048" title="2048" icon={Grid2x2} wide>
        <Game2048 />
      </GameShell>
      <GameInfo id="2048" />
    </GamePhaseProvider>
  );
}
