"use client";
import OnlineRoom from "@/components/online/OnlineRoom";
import RaceRoom from "@/components/online/RaceRoom";
import { raceGame } from "@/lib/online/race";
import Game2048 from "./Game2048";

export const race2048 = raceGame<Record<string, never>>("2048", { durationMs: 180_000, defaults: {} });

/** 2048 race: everyone plays their own board from the same start for three minutes. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={race2048} title="2048 race" initialCode={initialCode} onExit={onExit}
      blurb="Everyone plays their own board on their own phone, from the same starting tiles, at the same time. Three minutes, no undo. Highest score wins."
      settings={() => <p className="font-bold">3 minutes · same starting board · no undo</p>}
    >
      {(room) => (
        <RaceRoom room={room}>
          {(race) => <Game2048 race={race} />}
        </RaceRoom>
      )}
    </OnlineRoom>
  );
}
