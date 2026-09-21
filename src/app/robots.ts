import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Everything on the site is public, so every crawler (search engines and AI assistants) is welcome.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/_next/static/media/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
