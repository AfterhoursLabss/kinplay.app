import type { Metadata } from "next";
import { Worm } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import Snake from "@/games/snake";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("snake");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("snake")} />
      <GameShell gameId="snake" title="Snake" icon={Worm} wide>
        <Snake />
      </GameShell>
      <GameInfo id="snake" />
    </GamePhaseProvider>
  );
}
