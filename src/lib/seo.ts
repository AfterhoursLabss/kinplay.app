import type { Metadata } from "next";
import { games } from "@/data/games";
import { homeFaq, type Collection } from "@/data/collections";
import { gameSeo, type Faq } from "@/data/seo";
import { parsePlayers } from "./catalogue";
import { SITE, SITE_URL, SOCIAL_URLS, TWITTER_HANDLE } from "./site";

const find = (id: string) => {
  const g = games.find((x) => x.id === id);
  if (!g) throw new Error(`Unknown game: ${id}`);
  return g;
};

const faqLd = (faq: Faq[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
});

const ogImage = (url: string, alt: string) => ({ url, width: 1200, height: 630, type: "image/png", alt });
const twitterExtra = TWITTER_HANDLE ? { site: TWITTER_HANDLE, creator: TWITTER_HANDLE } : {};

/** Page metadata for /play/<id>: the copy in data/seo.ts plus the catalogue, so it stays accurate. */
export function gameMetadata(id: string): Metadata {
  const g = find(id);
  const seo = gameSeo[id];
  if (!seo) throw new Error(`Missing SEO copy for game: ${id}`);
  const title = seo.title;
  const description = seo.description;
  const url = `/play/${id}`;
  const image = ogImage(`/og/${id}.png`, `${g.title} on Kinplay`);
  return {
    title,
    description,
    keywords: [...new Set([g.title, ...(seo.aka ?? []), ...seo.keywords])],
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: SITE.name, locale: SITE.locale, url, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url], ...twitterExtra },
  };
}

/** Metadata for a topic page at /games/<slug>. */
export function collectionMetadata(c: Collection): Metadata {
  const url = `/games/${c.slug}`;
  return {
    title: c.title,
    description: c.description,
    keywords: c.keywords,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: SITE.name, locale: SITE.locale, url, title: c.title, description: c.description, images: [ogImage("/og.png", `${SITE.name}: ${SITE.tagline}`)] },
    twitter: { card: "summary_large_image", title: c.title, description: c.description, images: ["/og.png"], ...twitterExtra },
  };
}

/** schema.org markup for a topic page: the list of games, breadcrumbs and the FAQ. */
export function collectionJsonLd(c: Collection) {
  const url = `${SITE_URL}/games/${c.slug}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: c.heading,
      description: c.description,
      url,
      isPartOf: { "@type": "WebSite", name: SITE.name, url: SITE_URL },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: c.games.map((id, i) => ({ "@type": "ListItem", position: i + 1, name: find(id).title, url: `${SITE_URL}/play/${id}` })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE.name, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: c.heading, item: url },
      ],
    },
    faqLd(c.faq),
  ];
}

/** schema.org markup for a game page: the game itself plus its place in the site. */
export function gameJsonLd(id: string) {
  const g = find(id);
  const { min, max } = parsePlayers(g.players);
  const url = `${SITE_URL}/play/${id}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "VideoGame",
      name: g.title,
      description: gameSeo[id]?.description ?? g.description,
      ...(gameSeo[id]?.aka ? { alternateName: gameSeo[id].aka } : {}),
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
    ...(gameSeo[id] ? [faqLd(gameSeo[id].faq)] : []),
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
      publisher: { "@type": "Organization", name: SITE.name, url: SITE_URL },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE.name,
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      ...(SOCIAL_URLS.length ? { sameAs: SOCIAL_URLS } : {}),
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
    faqLd(homeFaq),
  ];
}
