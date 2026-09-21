import type { Metadata } from "next";
import { Zap } from "lucide-react";
import GameShell from "@/components/layout/GameShell";
import FastFingers from "@/games/fast-fingers";

export const metadata: Metadata = {
  title: "Fast Fingers",
  description: "A two-player reflex duel. Lay the phone flat and face each other.",
};

export default function Page() {
  return (
    <GameShell title="Fast Fingers" icon={Zap} stretch>
      <FastFingers />
    </GameShell>
  );
}
