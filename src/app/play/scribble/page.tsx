import type { Metadata } from "next";
import { Brush } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import Scribble from "@/games/scribble";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("scribble");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("scribble")} />
      <GameShell gameId="scribble" title="Scribble" icon={Brush} wide="xl">
        <Scribble />
      </GameShell>
      <GameInfo id="scribble" />
    </GamePhaseProvider>
  );
}
