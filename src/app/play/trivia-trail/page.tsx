import type { Metadata } from "next";
import { Trophy } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import TriviaTrail from "@/games/trivia-trail";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("trivia-trail");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("trivia-trail")} />
      <GameShell gameId="trivia-trail" title="Trivia Trail" icon={Trophy}>
        <TriviaTrail />
      </GameShell>
      <GameInfo id="trivia-trail" />
    </GamePhaseProvider>
  );
}
