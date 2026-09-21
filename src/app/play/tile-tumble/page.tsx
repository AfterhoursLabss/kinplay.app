import type { Metadata } from "next";
import { Puzzle } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import TileTumble from "@/games/tile-tumble";

export const metadata: Metadata = {
  title: "Tile Tumble",
  description: "Flip, remember, match. Solo or take turns with up to four.",
};

export default function Page() {
  return (
    <GameShell title="Tile Tumble" icon={Puzzle}>
      <TileTumble />
    </GameShell>
  );
}
