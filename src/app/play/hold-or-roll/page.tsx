import type { Metadata } from "next";
import { Hand } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import HoldOrRoll from "@/games/hold-or-roll";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("hold-or-roll");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("hold-or-roll")} />
      <GameShell gameId="hold-or-roll" title="Hold or Roll" icon={Hand}>
        <HoldOrRoll />
      </GameShell>
      <GameInfo id="hold-or-roll" />
    </GamePhaseProvider>
  );
}
