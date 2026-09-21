import type { Metadata } from "next";
import { Dices } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import JsonLd from "@/components/seo/JsonLd";
import SnakesAndLadders from "@/games/snakes-and-ladders";
import { gameJsonLd, gameMetadata } from "@/lib/seo";

export const metadata: Metadata = gameMetadata("snakes-and-ladders");

export default function Page() {
  return (
    <>
      <JsonLd data={gameJsonLd("snakes-and-ladders")} />
      <GameShell gameId="snakes-and-ladders" title="Snakes & Ladders" icon={Dices} wide>
        <SnakesAndLadders />
      </GameShell>
    </>
  );
}
