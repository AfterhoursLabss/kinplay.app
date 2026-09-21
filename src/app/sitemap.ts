import type { MetadataRoute } from "next";
import { games } from "@/data/games";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: SITE_URL, lastModified, changeFrequency: "weekly", priority: 1 },
    ...games
      .filter((g) => g.status === "live")
      .map((g) => ({ url: `${SITE_URL}${g.href}`, lastModified, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
