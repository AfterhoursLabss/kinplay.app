"use client";
import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

/** False while the device has no network. Only online play needs one; everything else ships inside the app. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
