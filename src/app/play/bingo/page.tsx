import type { Metadata } from "next";
import { Grid3x3 } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import Bingo from "@/games/bingo";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("bingo");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("bingo")} />
      <GameShell gameId="bingo" title="Bingo" icon={Grid3x3} wide="xl">
        <Bingo />
      </GameShell>
      <GameInfo id="bingo" />
    </GamePhaseProvider>
  );
}
