import type { Metadata } from "next";
import GameShell from "@/components/GameShell";
import TriviaTrail from "@/games/TriviaTrail";

export const metadata: Metadata = { title: "Trivia Trail — Kinplay" };

export default function Page() {
  return (
    <GameShell title="Trivia Trail" blurb="Answer questions in turn, pass the phone, out-know your cousins.">
      <TriviaTrail />
    </GameShell>
  );
}
