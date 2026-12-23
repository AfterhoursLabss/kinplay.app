/** App-wide constants: the name, its copy and the website's address. */
const LOCAL_URL = "http://localhost:3000";

const withProtocol = (host: string) => (/^https?:\/\//.test(host) ? host : `https://${host}`);

/**
 * The public Kinplay website, from NEXT_PUBLIC_SITE_URL at build time. The app doesn't load anything
 * from it; links shared with other people point there (see publicUrl in native.ts).
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ? withProtocol(process.env.NEXT_PUBLIC_SITE_URL).replace(/\/$/, "") : LOCAL_URL;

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
