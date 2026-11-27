"use client";
import Segmented from "@/components/game/Segmented";
import OnlineRoom from "@/components/online/OnlineRoom";
import RaceRoom from "@/components/online/RaceRoom";
import { LEVELS, type Level } from "@/lib/levels";
import { raceGame } from "@/lib/online/race";
import Snake from "./Snake";

interface Opts { level: Level; wrap: boolean }
export const snakeRace = raceGame<Opts>("snake", { durationMs: 120_000, defaults: { level: "Medium", wrap: false } });

/** Snake race: everyone plays their own snake for two minutes; the longest wins. */
export default function PlayOnline({ initialCode, onExit }: { initialCode: string; onExit: () => void }) {
  return (
    <OnlineRoom
      game={snakeRace} title="Snake race" initialCode={initialCode} onExit={onExit}
      blurb="Everyone plays their own snake on their own phone, from the same start, at the same time. Two minutes. Highest score wins, and you can watch everyone's score live."
      settings={(opts, set) => set ? (
        <>
          <Segmented label="Speed" options={LEVELS} value={(LEVELS as readonly string[]).includes(opts.level) ? opts.level : "Medium"} onChange={(v: Level) => set({ level: v })} />
          <Segmented label="Walls" options={["Solid", "Wrap"] as const} value={opts.wrap ? "Wrap" : "Solid"} onChange={(v) => set({ wrap: v === "Wrap" })} />
        </>
      ) : <p className="font-bold">{opts.level} speed · {opts.wrap ? "wrap-around" : "solid"} walls · 2 minutes</p>}
    >
      {(room) => (
        <RaceRoom room={room} unit="apples">
          {(race, opts) => <Snake race={{ ...race, level: opts.level, wrap: opts.wrap }} />}
        </RaceRoom>
      )}
    </OnlineRoom>
  );
}
