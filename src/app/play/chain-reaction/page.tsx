import type { Metadata } from "next";
import { Atom } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import ChainReaction from "@/games/chain-reaction";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("chain-reaction");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("chain-reaction")} />
      <GameShell gameId="chain-reaction" title="Chain Reaction" icon={Atom} wide="xl">
        <ChainReaction />
      </GameShell>
      <GameInfo id="chain-reaction" />
    </GamePhaseProvider>
  );
}
