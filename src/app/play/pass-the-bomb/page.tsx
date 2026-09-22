import type { Metadata } from "next";
import { Bomb } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import PassTheBomb from "@/games/pass-the-bomb";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("pass-the-bomb");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("pass-the-bomb")} />
      <GameShell gameId="pass-the-bomb" title="Pass the Bomb" icon={Bomb}>
        <PassTheBomb />
      </GameShell>
      <GameInfo id="pass-the-bomb" />
    </GamePhaseProvider>
  );
}
