/**
 * Renders the social/cover images:
 *   public/og.png            home page (1200x630)
 *   public/og/<game-id>.png  one per playable game
 *
 * Game names, descriptions, player counts and artwork are read from the running
 * site's game cards, so the catalogue stays the single source of truth.
 *
 *   npm run dev            (in another terminal)
 *   npm run og             (OG_BASE defaults to http://localhost:3000; CHROME_PATH to override the browser)
 */
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import puppeteer from "puppeteer-core";

const BASE = process.env.OG_BASE ?? "http://localhost:3000";
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PUBLIC = resolve(import.meta.dirname, "../public");

const mark = (await readFile(resolve(PUBLIC, "logo.svg"), "utf8")).replace(/ width="64" height="64"/, ' width="100%" height="100%"');

const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=DM+Sans:wght@500;700&display=swap" rel="stylesheet">`;
const CSS = `
  *{box-sizing:border-box;margin:0}
  body{width:1200px;height:630px;background:#FFF9F3;color:#292638;font-family:'DM Sans',sans-serif;position:relative;overflow:hidden}
  .d{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;letter-spacing:-0.03em}
  .blob{position:absolute;border-radius:50%}
  .brand{display:flex;align-items:center;gap:18px}
  .brand svg{display:block}
  .chip{display:inline-flex;align-items:center;padding:10px 22px;border-radius:999px;font-weight:700;font-size:24px}
  .card{position:absolute;background:#fff;border:2px solid #ECE4DA;border-radius:32px;padding:12px;box-shadow:0 18px 40px rgba(41,38,56,.12)}
  .card .art{border-radius:22px;overflow:hidden;aspect-ratio:8/5}
  .card .art svg{width:100%;height:100%;display:block}
  .card .t{padding:14px 10px 6px;display:flex;justify-content:space-between;align-items:baseline}
`;

const chip = (text, bg) => `<span class="chip" style="background:${bg}">${text}</span>`;
const card = (g, style, w) => `<div class="card" style="width:${w}px;${style}"><div class="art">${g.svg}</div><div class="t"><span class="d" style="font-size:${w > 400 ? 36 : 28}px">${g.title}</span>${w > 400 ? `<span style="font-size:22px;color:#777384;font-weight:500">${g.players}</span>` : ""}</div></div>`;

function home(games) {
  const [a, b, c] = ["Imposter", "Trivia Trail", "Pass the Bomb"].map((t) => games.find((g) => g.title === t));
  return `${FONTS}<style>${CSS}</style><body>
    <div class="blob" style="right:-140px;top:-160px;width:640px;height:640px;background:#ECE9FD"></div>
    <div class="blob" style="right:40px;bottom:-150px;width:340px;height:340px;background:#FFE9EE"></div>
    <div class="blob" style="right:60px;top:70px;width:110px;height:110px;background:#FFD98E"></div>
    <div style="position:absolute;left:84px;top:64px" class="brand"><div style="width:72px;height:72px">${mark}</div><span class="d" style="font-size:60px">Kinplay</span></div>
    <div style="position:absolute;left:84px;top:178px;width:640px">
      <div class="d" style="font-size:72px;line-height:1.04;white-space:nowrap">Games are better<br><span style="position:relative;display:inline-block">together.<svg style="position:absolute;left:0;bottom:-4px;width:100%;height:18px" viewBox="0 0 200 14" preserveAspectRatio="none"><path d="M2 9 Q50 1 100 8 T198 6" stroke="#FFB7C5" stroke-width="10" stroke-linecap="round" fill="none"/></svg></span></div>
      <p style="margin-top:34px;font-size:30px;line-height:1.35;color:#777384;max-width:540px">Free party games for your cousins, friends and family. One phone, no sign-up.</p>
    </div>
    <div style="position:absolute;left:84px;bottom:56px;display:flex;gap:12px">${chip("Imposter", "#ECE9FD")}${chip("Trivia", "#FFE9EE")}${chip("Memory", "#E4F3EE")}${chip("Party", "#FFF1D2")}</div>
    ${card(a, "left:730px;top:54px;transform:rotate(-5deg)", 270)}
    ${card(b, "left:912px;top:122px;transform:rotate(5deg)", 270)}
    ${card(c, "left:736px;top:372px;transform:rotate(-3deg)", 270)}
  </body>`;
}

function gamePage(g) {
  const tone = { Party: "#FFE9EE", Strategy: "#E4F3EE", Trivia: "#ECE9FD", Casual: "#FFF1D2", Multiplayer: "#FFE6D6" }[g.category] ?? "#ECE9FD";
  return `${FONTS}<style>${CSS}</style><body>
    <div class="blob" style="right:-160px;top:-180px;width:660px;height:660px;background:#ECE9FD"></div>
    <div class="blob" style="right:-40px;bottom:-170px;width:380px;height:380px;background:#FFE9EE"></div>
    <div class="blob" style="right:92px;top:58px;width:110px;height:110px;background:#FFD98E"></div>
    <div style="position:absolute;left:80px;top:60px" class="brand"><div style="width:52px;height:52px">${mark}</div><span class="d" style="font-size:42px">Kinplay</span></div>
    <div style="position:absolute;left:80px;top:170px;width:560px">
      <div class="d" style="font-size:${g.title.length > 11 ? 88 : 104}px;line-height:1">${g.title}</div>
      <p style="margin-top:26px;font-size:31px;line-height:1.35;color:#777384">${g.description}</p>
    </div>
    <div style="position:absolute;left:80px;bottom:58px;display:flex;gap:12px">${chip(g.category, tone)}${chip(g.players, "#E4F3EE")}${chip("Free · one phone", "#FFF1D2")}</div>
    ${card(g, "left:660px;top:120px;transform:rotate(-4deg)", 470)}
  </body>`;
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
try {
  const site = await browser.newPage();
  await site.setViewport({ width: 1280, height: 900 });
  await site.goto(BASE, { waitUntil: "networkidle0" });
  const games = await site.evaluate(() =>
    [...document.querySelectorAll("#games ul > li")].map((li) => {
      const href = li.querySelector("a[href]")?.getAttribute("href") ?? "";
      const spans = li.querySelectorAll("span");
      return {
        id: href.split("/").pop(),
        live: href.startsWith("/play/"),
        title: li.querySelector("h3")?.textContent.trim(),
        description: li.querySelector("p")?.textContent.trim(),
        category: spans[0]?.textContent.trim(),
        players: spans[1]?.textContent.trim(),
        svg: li.querySelector("svg")?.outerHTML,
      };
    }),
  );
  await site.close();

  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630 });
  const shoot = async (html, out) => {
    await page.setContent(html, { waitUntil: "load", timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: resolve(PUBLIC, out) });
    console.log("wrote public/" + out);
  };

  await mkdir(resolve(PUBLIC, "og"), { recursive: true });
  await shoot(home(games), "og.png");
  for (const g of games.filter((x) => x.live)) await shoot(gamePage(g), `og/${g.id}.png`);
} finally {
  await browser.close();
}
