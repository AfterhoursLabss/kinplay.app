"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const SetPhase = createContext<((isSetup: boolean) => void) | null>(null);
const Phase = createContext(true);

/**
 * Shares whether a game's setup/options screen is currently showing, between the game itself and
 * the chrome around it. Wrap a game's page in this once; the game reports its phase with
 * `useGamePhase`, and `GameShell`'s scroll reset and `GameInfo`'s visibility read it with
 * `useShowGameInfo`. Defaults to true, matching every game's initial screen.
 */
export function GamePhaseProvider({ children }: { children: ReactNode }) {
  const [isSetup, setIsSetup] = useState(true);
  return (
    <SetPhase.Provider value={setIsSetup}>
      <Phase.Provider value={isSetup}>{children}</Phase.Provider>
    </SetPhase.Provider>
  );
}

/** Call from a game component with whether its setup/options screen is showing right now. */
export function useGamePhase(isSetup: boolean) {
  const setIsSetup = useContext(SetPhase);
  useEffect(() => setIsSetup?.(isSetup), [isSetup, setIsSetup]);
}

/** True while the game's setup screen is showing. About/How to play/FAQ/More games (`GameInfo`) only show then. */
export function useShowGameInfo() {
  return useContext(Phase);
}
