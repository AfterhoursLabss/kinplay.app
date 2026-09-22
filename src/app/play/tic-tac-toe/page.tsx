import type { Metadata } from "next";
import { Hash } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import TicTacToe from "@/games/tic-tac-toe";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("tic-tac-toe");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("tic-tac-toe")} />
      <GameShell gameId="tic-tac-toe" title="Tic-Tac-Toe" icon={Hash}>
        <TicTacToe />
      </GameShell>
      <GameInfo id="tic-tac-toe" />
    </GamePhaseProvider>
  );
}
