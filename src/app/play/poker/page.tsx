import { Suspense } from "react";
import type { Metadata } from "next";
import { Spade } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import Poker from "@/games/poker";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("poker");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("poker")} />
      <GameShell gameId="poker" title="Poker" icon={Spade} wide>
        <Suspense>
          <Poker />
        </Suspense>
      </GameShell>
      <GameInfo id="poker" />
    </GamePhaseProvider>
  );
}
