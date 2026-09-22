import type { Metadata } from "next";
import { CircleDot } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import FourInARow from "@/games/four-in-a-row";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("four-in-a-row");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("four-in-a-row")} />
      <GameShell gameId="four-in-a-row" title="Four in a Row" icon={CircleDot} wide>
        <FourInARow />
      </GameShell>
      <GameInfo id="four-in-a-row" />
    </GamePhaseProvider>
  );
}
