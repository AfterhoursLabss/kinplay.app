"use client";
import { useEffect, useMemo, useState } from "react";
import { sfx } from "@/lib/feedback";
import { timeline, waveMs, type LastMove } from "./anim";
import type { GameState } from "./engine";

/** What the board shows right now. `burst` is the explosion step in the air, if any. */
export interface Shown { owner: number[]; orbs: number[]; burst: { wave: number; cells: number[]; ms: number } | null; seat: number }

/** Plays the last move step by step: the orb lands, then each explosion. `busy` until it has finished. */
export function useExplosions(game: GameState, last: LastMove | null): { shown: Shown; busy: boolean } {
  const key = last?.key;
  const line = useMemo(() => (last ? timeline(last) : null), [key]); // eslint-disable-line react-hooks/exhaustive-deps -- a move never changes
  const [now, setNow] = useState(0);
  const at = last?.at ?? 0;

  useEffect(() => {
    if (!line) return;
    const wait = (ms: number) => Math.max(0, at + ms - Date.now());
    const ids = [0, ...line.starts].map((ms) => window.setTimeout(() => setNow(Date.now()), wait(ms) + 5));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [line, at]);

  const t = now - at;
  const busy = !!line && t < line.starts.at(-1)!;
  // The step showing: -1 while the orb lands, then each wave.
  const step = busy ? line.starts.findIndex((s) => t < s) - 1 : -1;

  useEffect(() => { if (busy) sfx.pop(step + 1); }, [key, step, busy]);

  if (!busy) return { shown: { owner: game.owner, orbs: game.orbs, burst: null, seat: game.turn }, busy };
  const seat = last!.from.turn;
  const before = step <= 0 ? line.placed : line.waves[step - 1];
  if (step < 0) return { shown: { ...before, burst: null, seat }, busy };
  return { shown: { owner: before.owner, orbs: before.orbs, seat, burst: { wave: step, cells: line.waves[step].cells, ms: waveMs(step) } }, busy };
}
