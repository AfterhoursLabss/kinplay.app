/**
 * The one place that knows whether Kinplay is running as a phone app (Capacitor), a desktop app
 * (Electron) or in a browser, and that wraps the features each of them does differently.
 */
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { Share } from "@capacitor/share";
import { SITE_URL } from "./site";

/** Running inside the iOS or Android app. */
export const isPhoneApp = () => Capacitor.isNativePlatform();
const isIos = () => Capacitor.getPlatform() === "ios";

/**
 * A link that other people can open, or undefined. The app itself runs on a private address
 * (https://localhost, capacitor://, app://), so links must point at the public website,
 * which is only known when NEXT_PUBLIC_SITE_URL was set for the build.
 */
export const publicUrl = (path: string): string | undefined =>
  /\/\/(localhost|127\.0\.0\.1)/.test(SITE_URL) ? undefined : `${SITE_URL}${path}`;

/** Whether `share` opens a share sheet here (otherwise it copies to the clipboard). */
export const canShareSheet = () => isPhoneApp() || (typeof navigator !== "undefined" && "share" in navigator);

/** Opens the share sheet, or copies the text and link. Says which one happened; "none" if it was dismissed or failed. */
export async function share({ title, text, url }: { title: string; text: string; url?: string }): Promise<"native" | "copy" | "none"> {
  try {
    if (isPhoneApp()) { await Share.share({ title, text, url }); return "native"; }
    if (canShareSheet()) { await navigator.share({ title, text, url }); return "native"; }
    await navigator.clipboard.writeText(url ? `${text} ${url}` : text);
    return "copy";
  } catch {
    return "none";
  }
}

/** Vibrates the phone. iOS has no web vibration, so patterns there become the closest system haptic. */
export function vibrate(pattern: number | number[]) {
  if (typeof window === "undefined") return;
  if (isIos()) {
    const buzz = Array.isArray(pattern) ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: pattern > 12 ? ImpactStyle.Medium : ImpactStyle.Light });
    void buzz.catch(() => {});
    return;
  }
  try { navigator.vibrate?.(pattern); } catch {}
}
