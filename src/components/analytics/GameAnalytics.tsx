"use client";
import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics";

/**
 * Rendered by GameShell. Sends `game_open` when a game page is shown and `game_exit`
 * (with the time spent) when the visitor leaves it inside the app. Leaving by closing the
 * tab or typing a new address can't be observed reliably, so `game_exit` undercounts those.
 */
export default function GameAnalytics({ gameId, title }: { gameId: string; title: string }) {
  const openedAt = useRef(0);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    if (!openedAt.current) {
      openedAt.current = Date.now();
      track("game_open", { game_id: gameId, game_title: title });
    }
    return () => {
      mounted.current = false;
      // If the component re-mounts straight away (React Strict Mode in development) this is not a real exit.
      window.setTimeout(() => {
        if (mounted.current || !openedAt.current) return;
        track("game_exit", { game_id: gameId, duration_sec: Math.round((Date.now() - openedAt.current) / 1000) });
        openedAt.current = 0;
      }, 0);
    };
  }, [gameId, title]);
  return null;
}
