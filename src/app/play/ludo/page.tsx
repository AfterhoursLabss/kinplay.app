import type { Metadata } from "next";
import { ChessPawn } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import Ludo from "@/games/ludo";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("ludo");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("ludo")} />
      <GameShell gameId="ludo" title="Ludo" icon={ChessPawn} wide="xl">
        <Ludo />
      </GameShell>
      <GameInfo id="ludo" />
    </GamePhaseProvider>
  );
}
