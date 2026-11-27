"use client";
import { useSyncExternalStore } from "react";
import { cleanCode } from "@/lib/online/rooms";

const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
};

/**
 * The room code from an invite link (`?room=CODE`), or "". Reads the URL without
 * useSearchParams, so game pages don't need a Suspense boundary.
 */
export function useInviteCode(): string {
  return useSyncExternalStore(
    subscribe,
    () => cleanCode(new URLSearchParams(window.location.search).get("room") ?? ""),
    () => "",
  );
}
