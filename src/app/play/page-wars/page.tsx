import type { Metadata } from "next";
import { NotebookPen } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import PageWars from "@/games/page-wars";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("page-wars");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("page-wars")} />
      <GameShell gameId="page-wars" title="Page Wars" icon={NotebookPen} wide>
        <PageWars />
      </GameShell>
      <GameInfo id="page-wars" />
    </GamePhaseProvider>
  );
}
