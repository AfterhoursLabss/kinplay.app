import type { Metadata } from "next";
import { Citrus } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import { GamePhaseProvider } from "@/lib/gamePhase";
import GameInfo from "@/components/seo/GameInfo";
import JsonLd from "@/components/seo/JsonLd";
import SliceTheFruit from "@/games/slice-the-fruit";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("slice-the-fruit");

export default function Page() {
  return (
    <GamePhaseProvider>
      <JsonLd data={gameJsonLd("slice-the-fruit")} />
      <GameShell gameId="slice-the-fruit" title="Slice the Fruit" icon={Citrus} wide="xl" stretch>
        <SliceTheFruit />
      </GameShell>
      <GameInfo id="slice-the-fruit" />
    </GamePhaseProvider>
  );
}
