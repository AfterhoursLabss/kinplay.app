import type { MetadataRoute } from "next";
import { collections } from "@/data/collections";
import { games } from "@/data/games";
import { CONTENT_UPDATED, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = CONTENT_UPDATED;
  return [
    { url: SITE_URL, lastModified, changeFrequency: "weekly", priority: 1 },
    ...games
      .filter((g) => g.status === "live")
      .map((g) => ({
        url: `${SITE_URL}${g.href}`, lastModified, changeFrequency: "monthly" as const, priority: 0.9,
        images: [`${SITE_URL}/og/${g.id}.png`],
      })),
    ...collections.map((c) => ({ url: `${SITE_URL}/games/${c.slug}`, lastModified, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
