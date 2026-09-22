import type { Metadata } from "next";
import { Puzzle } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import TileTumble from "@/games/tile-tumble";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("tile-tumble");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("tile-tumble")} />
      <GameShell gameId="tile-tumble" title="Tile Tumble" icon={Puzzle}>
        <TileTumble />
      </GameShell>
      <GameInfo id="tile-tumble" />
    </GamePhaseProvider>
  );
}
