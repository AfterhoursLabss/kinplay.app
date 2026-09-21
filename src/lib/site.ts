/** Site-wide constants used by metadata, the manifest, robots, sitemap and structured data. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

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
