import type { Metadata } from "next";
import { Bomb } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import PassTheBomb from "@/games/pass-the-bomb";

export const metadata: Metadata = {
  title: "Pass the Bomb",
  description: "Answer fast and pass it on. Don’t be holding it when it pops.",
};

export default function Page() {
  return (
    <GameShell title="Pass the Bomb" icon={Bomb}>
      <PassTheBomb />
    </GameShell>
  );
}
