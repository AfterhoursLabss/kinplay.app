import type { Metadata } from "next";
import { Grid3x3 } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import Sudoku from "@/games/sudoku";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("sudoku");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("sudoku")} />
      <GameShell gameId="sudoku" title="Sudoku" icon={Grid3x3} wide="xl">
        <Sudoku />
      </GameShell>
      <GameInfo id="sudoku" />
    </GamePhaseProvider>
  );
}
