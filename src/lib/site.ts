/** Site-wide constants used by metadata, the manifest, robots, sitemap and structured data. */
const LOCAL_URL = "http://localhost:3000";

const withProtocol = (host: string) => (/^https?:\/\//.test(host) ? host : `https://${host}`);

/**
 * The public origin of the site. Link previews (Open Graph / Twitter images), canonical
 * links, the sitemap and structured data all need an absolute, publicly reachable URL, so
 * this must not fall back to localhost in production.
 *
 * Order: NEXT_PUBLIC_SITE_URL (set this to your real domain), then the URL the host
 * exposes at build time (Vercel, Netlify, Render, Railway, Cloudflare Pages, Fly), then localhost.
 */
function resolveSiteUrl() {
  // Read each variable literally (process.env.NAME): Next tracks these to invalidate its
  // build cache and to inline NEXT_PUBLIC_* values. Aliasing process.env would hide them.
  const fromHost =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    process.env.URL || // Netlify
    process.env.RENDER_EXTERNAL_URL ||
    process.env.RAILWAY_PUBLIC_DOMAIN ||
    process.env.CF_PAGES_URL ||
    (process.env.FLY_APP_NAME ? `${process.env.FLY_APP_NAME}.fly.dev` : "");
  if (fromHost) return withProtocol(fromHost).replace(/\/$/, "");
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE === "phase-production-build") {
    console.warn(
      `\n[kinplay] NEXT_PUBLIC_SITE_URL is not set, so link previews, canonical URLs and the sitemap will point at ${LOCAL_URL}.\n` +
        "          Set it to your public domain (for example https://kinplay.example) before deploying.\n",
    );
  }
  return LOCAL_URL;
}

export const SITE_URL = resolveSiteUrl();

export const SITE = {
  name: "Kinplay",
  tagline: "Games are better together.",
  title: "Kinplay: Free party games for friends and family",
  description:
    "Free party games to play with your cousins, friends and family. Imposter, trivia, memory match and more, on one phone with no sign-up.",
  keywords: [
    "party games", "games to play with friends", "games to play with cousins", "family game night",
    "imposter game", "trivia game", "pass the phone games", "free browser games",
    "no sign up games", "multiplayer games on one phone",
  ],
  locale: "en_US",
  themeColor: "#FFF9F3",
} as const;

/** Date the content last changed materially; used as `lastModified` in the sitemap. Bump it when copy or games change. */
export const CONTENT_UPDATED = new Date("2026-09-21");

/**
 * Optional search-engine verification tokens and social profiles, set through env vars (see .env.example).
 * Each variable is read literally so Next inlines it.
 */
export const VERIFICATION = {
  google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  bing: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || undefined,
  yandex: process.env.NEXT_PUBLIC_YANDEX_SITE_VERIFICATION || undefined,
};
export const SOCIAL_URLS = (process.env.NEXT_PUBLIC_SOCIAL_URLS ?? "").split(",").map((u) => u.trim()).filter(Boolean);
export const TWITTER_HANDLE = process.env.NEXT_PUBLIC_TWITTER_HANDLE || undefined;
