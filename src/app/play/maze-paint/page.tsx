import type { Metadata } from "next";
import { PaintRoller } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import MazePaint from "@/games/maze-paint";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("maze-paint");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("maze-paint")} />
      <GameShell gameId="maze-paint" title="Maze Paint" icon={PaintRoller} wide="xl">
        <MazePaint />
      </GameShell>
      <GameInfo id="maze-paint" />
    </GamePhaseProvider>
  );
}
