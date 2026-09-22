"use client";
import { useEffect, useRef } from "react";
import { useShowGameInfo } from "@/lib/gamePhase";

/**
 * Resets scroll to the top of the page whenever the game's phase changes (setup <-> playing).
 * Without this, starting a game after scrolling down the setup form (or the search-engine text
 * below it) leaves the browser at the same scroll offset, which now points into whatever content
 * is there in the shorter, post-start layout instead of the top of the game board.
 */
export default function ScrollTopOnPhase() {
  const showInfo = useShowGameInfo();
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [showInfo]);
  return null;
}
