import type { Metadata } from "next";
import GameShell from "@/components/layout/GameShell";
import TileTumble from "@/games/tile-tumble";

export const metadata: Metadata = { title: "Tile Tumble — Kinplay" };

export default function Page() {
  return (
    <GameShell title="Tile Tumble" blurb="Flip, remember, match. Solo or take turns with up to four.">
      <TileTumble />
    </GameShell>
  );
}
