"use client";
import { useEffect, useState } from "react";
import { sfx } from "@/lib/feedback";
import { displayAt, walkMs, type Anim } from "./anim";
import type { GameState } from "./engine";

/**
 * Runs the clock for the current animation and plays its sounds: the die rattle, a tick per
 * step, and a bang (capture) or chime (token home) when the token lands.
 */
export function useTable(game: GameState, anim: Anim | null) {
  const [now, setNow] = useState(0);
  const key = anim?.key;
  const until = anim?.until ?? 0;
  useEffect(() => {
    if (key === undefined) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 40);
    const end = window.setTimeout(() => { window.clearInterval(id); tick(); }, Math.max(0, until - Date.now()) + 50);
    return () => { window.clearTimeout(first); window.clearInterval(id); window.clearTimeout(end); };
  }, [key, until]);

  const busy = !!anim && now < anim.until;
  const ev = anim?.kind === "move" ? anim.ev : null;
  const t = anim ? now - anim.at : 0;
  const { display, hop, stepMs } = displayAt(game, busy ? ev : null, t);
  const walked = !!ev && t >= walkMs(ev);

  useEffect(() => { if (anim?.kind === "roll") sfx.dice(); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps -- once per roll
  const step = hop?.step;
  useEffect(() => { if (step !== undefined) sfx.flip(); }, [step, key]);
  useEffect(() => {
    if (!walked || !ev) return;
    if (ev.captured.length) sfx.boom();
    else if (ev.done) sfx.win();
    else if (ev.home) sfx.correct();
  }, [walked]); // eslint-disable-line react-hooks/exhaustive-deps -- once per landing

  return { display, hop, stepMs, busy, rolling: busy && anim?.kind === "roll" };
}
