import type { Metadata } from "next";
import { Layers } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import Uno from "@/games/uno";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("uno");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("uno")} />
      <GameShell gameId="uno" title="UNO" icon={Layers} wide="xl">
        <Uno />
      </GameShell>
      <GameInfo id="uno" />
    </GamePhaseProvider>
  );
}
