import type { Metadata } from "next";
import GameShell from "@/components/layout/GameShell";
import TriviaTrail from "@/games/trivia-trail";

export const metadata: Metadata = { title: "Trivia Trail — Kinplay" };

export default function Page() {
  return (
    <GameShell title="Trivia Trail" blurb="Answer questions in turn, pass the phone, out-know your cousins.">
      <TriviaTrail />
    </GameShell>
  );
}
