import type { Metadata } from "next";
import { games } from "@/data/games";
import { SITE, SITE_URL } from "./site";

const find = (id: string) => {
  const g = games.find((x) => x.id === id);
  if (!g) throw new Error(`Unknown game: ${id}`);
  return g;
};

/** "3–12 Players" -> { min: 3, max: 12 } */
function playerRange(players: string) {
  const m = players.match(/(\d+)\D+(\d+)/);
  return m ? { min: Number(m[1]), max: Number(m[2]) } : { min: 1, max: 1 };
}

/** Page metadata for /play/<id>, built from the catalogue so titles and descriptions stay in sync. */
export function gameMetadata(id: string): Metadata {
  const g = find(id);
  const title = `${g.title}: free ${g.category.toLowerCase()} game to play with friends`;
  const description = `${g.description} ${g.players}, one phone, no sign-up. Play ${g.title} free on Kinplay.`;
  const url = `/play/${id}`;
  const image = { url: `/og/${id}.png`, width: 1200, height: 630, alt: `${g.title} on Kinplay` };
  return {
    title,
    description,
    keywords: [g.title, `${g.title} game`, `${g.category.toLowerCase()} games`, ...SITE.keywords.slice(0, 5)],
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: SITE.name, locale: SITE.locale, url, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/** schema.org markup for a game page: the game itself plus its place in the site. */
export function gameJsonLd(id: string) {
  const g = find(id);
  const { min, max } = playerRange(g.players);
  const url = `${SITE_URL}/play/${id}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "VideoGame",
      name: g.title,
      description: g.description,
      url,
      image: `${SITE_URL}/og/${id}.png`,
      genre: g.category,
      gamePlatform: "Web browser",
      applicationCategory: "GameApplication",
      operatingSystem: "Any",
      playMode: min === 1 && max === 1 ? "SinglePlayer" : "MultiPlayer",
      numberOfPlayers: { "@type": "QuantitativeValue", minValue: min, maxValue: max },
      inLanguage: "en",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@type": "Organization", name: SITE.name, url: SITE_URL },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE.name, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: g.title, item: url },
      ],
    },
  ];
}

/** schema.org markup for the landing page. */
export function homeJsonLd() {
  const live = games.filter((g) => g.status === "live");
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE.name,
      url: SITE_URL,
      description: SITE.description,
      inLanguage: "en",
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE.name,
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Games on Kinplay",
      itemListElement: live.map((g, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: g.title,
        url: `${SITE_URL}${g.href}`,
      })),
    },
  ];
}
