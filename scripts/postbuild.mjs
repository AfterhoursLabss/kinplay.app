/**
 * Runs after `next build`. Inside the phone apps, opening any page address directly (for example when
 * the system restarts the web view in the middle of a game) always serves the home page file. So:
 *   - the home page, loaded under another page's address, moves on to that page's own file;
 *   - every page then drops the "index.html" from its address before Next.js reads it.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const OUT = join(import.meta.dirname, "../out");
const HOME = `<script>(function(l){if(!/^\\/(index\\.html)?$/.test(l.pathname))l.replace(l.pathname.replace(/\\/?$/,"/index.html")+l.search)})(location)</script>`;
const EVERY = `<script>(function(l){if(/\\/index\\.html$/.test(l.pathname))history.replaceState(null,"",l.pathname.slice(0,-10)+l.search+l.hash)})(location)</script>`;

const pages = (await readdir(OUT, { recursive: true })).filter((f) => /(^|[\\/])index\.html$/.test(f));
await Promise.all(pages.map(async (f) => {
  const file = join(OUT, f);
  const html = await readFile(file, "utf8");
  if (!html.includes("<head>")) throw new Error(`${f} has no <head>`);
  await writeFile(file, html.replace("<head>", `<head>${f === "index.html" ? HOME : ""}${EVERY}`));
}));
console.log(`postbuild: prepared ${pages.length} pages`);
