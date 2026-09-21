import type { Metadata } from "next";
import { Trophy } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import TriviaTrail from "@/games/trivia-trail";

export const metadata: Metadata = {
  title: "Trivia Trail",
  description: "Answer questions in turn, pass the phone, out-know your cousins.",
};

export default function Page() {
  return (
    <GameShell title="Trivia Trail" icon={Trophy}>
      <TriviaTrail />
    </GameShell>
  );
}
