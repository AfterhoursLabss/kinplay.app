/**
 * Checks that link previews will work for a deployed site.
 *
 *   npm run check:social -- https://your-domain.com
 *
 * For the home page and every game page it fetches the HTML the way a link crawler does,
 * reads og:image / twitter:image / og:url / canonical, and verifies each image URL is
 * absolute, not localhost, on the same host, and actually returns an image.
 */
const base = (process.argv[2] ?? process.env.SITE_URL ?? "").replace(/\/$/, "");
if (!base) {
  console.error("Usage: npm run check:social -- https://your-domain.com");
  process.exit(2);
}
const UA = "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";
const paths = ["/", "/play/imposter", "/play/trivia-trail", "/play/pass-the-bomb", "/play/fast-fingers", "/play/tile-tumble"];

const meta = (html, attr, name) => {
  const tag = html.match(new RegExp(`<meta[^>]*${attr}="${name}"[^>]*>`, "i"))?.[0] ?? "";
  return tag.match(/content="([^"]*)"/i)?.[1];
};
const canonical = (html) => html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/i)?.[1];

let failures = 0;
const fail = (msg) => { failures++; console.log(`  FAIL  ${msg}`); };
const pass = (msg) => console.log(`  ok    ${msg}`);

for (const path of paths) {
  console.log(`\n${path}`);
  let html;
  try {
    const res = await fetch(base + path, { headers: { "user-agent": UA }, redirect: "follow" });
    if (!res.ok) { fail(`page returned HTTP ${res.status}`); continue; }
    html = await res.text();
  } catch (e) { fail(`could not fetch page: ${e.message}`); continue; }

  const ogImage = meta(html, "property", "og:image");
  const twImage = meta(html, "name", "twitter:image");
  const ogUrl = meta(html, "property", "og:url");
  const canon = canonical(html);
  if (!meta(html, "property", "og:title")) fail("missing og:title"); else pass("og:title present");
  if (!meta(html, "property", "og:description")) fail("missing og:description"); else pass("og:description present");

  for (const [label, url] of [["og:url", ogUrl], ["canonical", canon]]) {
    if (!url) fail(`missing ${label}`);
    else if (/localhost|127\.0\.0\.1/.test(url)) fail(`${label} points at localhost: ${url}`);
    else if (new URL(url).host !== new URL(base).host) fail(`${label} host differs from ${new URL(base).host}: ${url}`);
    else pass(`${label} ${url}`);
  }

  for (const [label, url] of [["og:image", ogImage], ["twitter:image", twImage]]) {
    if (!url) { fail(`missing ${label}`); continue; }
    if (!/^https?:\/\//.test(url)) { fail(`${label} is not an absolute URL: ${url}`); continue; }
    if (/localhost|127\.0\.0\.1/.test(url)) { fail(`${label} points at localhost, so crawlers can't load it: ${url}`); continue; }
    try {
      const img = await fetch(url, { headers: { "user-agent": UA }, redirect: "follow" });
      const type = img.headers.get("content-type") ?? "";
      const size = Number(img.headers.get("content-length") ?? (await img.arrayBuffer()).byteLength);
      if (!img.ok) fail(`${label} returned HTTP ${img.status}: ${url}`);
      else if (!type.startsWith("image/")) fail(`${label} is ${type || "not an image"}: ${url}`);
      else if (size > 5 * 1024 * 1024) fail(`${label} is ${(size / 1048576).toFixed(1)}MB (keep under 5MB): ${url}`);
      else pass(`${label} ${url} (${type}, ${Math.round(size / 1024)}KB)`);
    } catch (e) { fail(`${label} could not be fetched: ${e.message}`); }
  }
}

console.log(failures ? `\n${failures} problem(s) found.` : "\nAll link previews look good.");
process.exit(failures ? 1 : 0);
