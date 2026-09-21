import { collections } from "@/data/collections";
import { liveGames } from "@/lib/catalogue";
import { SITE, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** A plain-text summary of the site for AI assistants and crawlers (https://llmstxt.org). */
export function GET() {
  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    "## Games",
    ...liveGames.map((g) => `- [${g.title}](${SITE_URL}${g.href}): ${g.description} ${g.players}.`),
    "",
    "## Game lists",
    ...collections.map((c) => `- [${c.heading}](${SITE_URL}/games/${c.slug}): ${c.description}`),
    "",
    "## Notes",
    "- Every game is free, needs no sign-up and runs in the browser on one shared phone or computer.",
    `- Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
