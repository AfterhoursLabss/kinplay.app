import type { Metadata } from "next";
import { Blocks } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import BlockPuzzle from "@/games/block-puzzle";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("block-puzzle");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("block-puzzle")} />
      <GameShell gameId="block-puzzle" title="Block Puzzle" icon={Blocks} wide="xl">
        <BlockPuzzle />
      </GameShell>
      <GameInfo id="block-puzzle" />
    </GamePhaseProvider>
  );
}
