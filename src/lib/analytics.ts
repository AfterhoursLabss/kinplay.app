import type { Analytics } from "firebase/analytics";
import { firebaseConfig } from "./firebase";

/**
 * Every event the site sends. Keep this list, `docs/analytics.md` and the GA4 custom
 * dimensions in sync. Names follow GA4 rules: snake_case, at most 40 characters.
 */
export type AnalyticsEvent =
  | "page_view"
  | "cta_click"
  | "nav_click"
  | "filter_games"
  | "game_card_click"
  | "share"
  | "theme_change"
  | "sound_toggle"
  | "game_open"
  | "game_start"
  | "game_end"
  | "game_exit"
  | "toy_play";

export type AnalyticsParams = Record<string, string | number | boolean | null | undefined>;

const forced = process.env.NEXT_PUBLIC_ANALYTICS_FORCE === "1";
const disabled = process.env.NEXT_PUBLIC_ANALYTICS_DISABLED === "1";
const isProd = process.env.NODE_ENV === "production";

const isLocalHost = () => ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
const doNotTrack = () => navigator.doNotTrack === "1" || (window as unknown as { doNotTrack?: string }).doNotTrack === "1";

/** Real events are sent only from a deployed (non-localhost) production build, unless forced. */
const shouldSend = () => !disabled && !doNotTrack() && (forced || (isProd && !isLocalHost()));

let ready: Promise<Analytics | null> | undefined;

/** Loads Firebase Analytics on demand (dynamic import, so it never blocks first paint). */
function load() {
  ready ??= (async () => {
    const [{ getApp, getApps, initializeApp }, { initializeAnalytics, isSupported }] = await Promise.all([
      import("firebase/app"),
      import("firebase/analytics"),
    ]);
    if (!(await isSupported())) return null; // cookies off, some blockers, etc.
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    // page_view is sent manually on every route change (see AnalyticsProvider).
    return initializeAnalytics(app, { config: { send_page_view: false, ...(forced ? { debug_mode: true } : {}) } });
  })().catch(() => null);
  return ready;
}

/** Warm up Analytics without sending anything. */
export function initAnalytics() {
  if (typeof window !== "undefined" && shouldSend()) void load();
}

/**
 * Record an event. Call from event handlers or effects (client only). Undefined values are dropped.
 * In development the event is printed to the console instead of being sent.
 */
export function track(name: AnalyticsEvent, params: AnalyticsParams = {}) {
  if (typeof window === "undefined") return;
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null));
  if (!shouldSend()) {
    if (!isProd) console.debug("[analytics]", name, clean);
    return;
  }
  void load().then(async (analytics) => {
    if (!analytics) return;
    const { logEvent } = await import("firebase/analytics");
    logEvent(analytics, name as string, clean);
  });
}
