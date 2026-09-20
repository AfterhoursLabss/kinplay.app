import type { Metadata } from "next";
import GameShell from "@/components/layout/GameShell";
import PassTheBomb from "@/games/pass-the-bomb";

export const metadata: Metadata = { title: "Pass the Bomb — Kinplay" };

export default function Page() {
  return (
    <GameShell title="Pass the Bomb" blurb="Answer fast and pass it on. Don’t be holding it when it pops.">
      <PassTheBomb />
    </GameShell>
  );
}
