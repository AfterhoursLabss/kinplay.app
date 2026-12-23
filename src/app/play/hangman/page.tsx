import type { Metadata } from "next";
import { PersonStanding } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import Hangman from "@/games/hangman";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("hangman");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("hangman")} />
      <GameShell gameId="hangman" title="Hangman" icon={PersonStanding} wide="xl">
        <Hangman />
      </GameShell>
      <GameInfo id="hangman" />
    </GamePhaseProvider>
  );
}
