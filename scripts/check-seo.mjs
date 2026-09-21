/**
 * Checks the SEO basics of every page in the sitemap of a running site.
 *   npm run check:seo -- http://localhost:3000
 * Verifies status 200, a title and description of sensible length, one h1, a canonical link,
 * enough visible text, JSON-LD that parses, and that robots.txt, sitemap.xml and llms.txt respond.
 */
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
let failed = 0;
const fail = (msg) => { failed++; console.log(`  FAIL ${msg}`); };
const get = async (path) => { const r = await fetch(base + path); return { r, text: await r.text() }; };

for (const path of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/manifest.webmanifest"]) {
  const { r } = await get(path);
  console.log(`${r.ok ? "ok  " : "FAIL"} ${path} ${r.status}`);
  if (!r.ok) failed++;
}

const { text: xml } = await get("/sitemap.xml");
const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
for (const path of paths) {
  console.log(path);
  const { r, text: html } = await get(path);
  if (r.status !== 200) { fail(`status ${r.status}`); continue; }
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  const canon = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  const words = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  if (title.length < 15 || title.length > 70) fail(`title length ${title.length}: ${title}`);
  if (desc.length < 70 || desc.length > 170) fail(`description length ${desc.length}`);
  if (h1 !== 1) fail(`${h1} h1 elements`);
  if (!canon) fail("no canonical link");
  if (words < 250) fail(`only ${words} words of text`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1].replace(/\\u003c/g, "<")); } catch { fail("invalid JSON-LD"); }
  }
  if (!html.includes("application/ld+json")) fail("no structured data");
  console.log(`  title(${title.length}) desc(${desc.length}) h1(${h1}) words(${words}) canonical=${canon ?? "none"}`);
}
console.log(failed ? `\n${failed} problem(s)` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
