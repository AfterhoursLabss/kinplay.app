import type { Metadata } from "next";
import { Zap } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import FastFingers from "@/games/fast-fingers";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("fast-fingers");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("fast-fingers")} />
      <GameShell gameId="fast-fingers" title="Fast Fingers" icon={Zap} stretch>
        <FastFingers />
      </GameShell>
      <GameInfo id="fast-fingers" />
    </GamePhaseProvider>
  );
}
