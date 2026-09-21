/**
 * Renders the launch animation (the `splash` block in src/app/globals.css) to brand/kinplay-loader.mp4
 * and brand/kinplay-loader.gif, by seeking the CSS animations frame by frame in headless Chrome.
 *
 *   npm run brand:loader           (needs ffmpeg; CHROME_PATH overrides the browser)
 *   npm run brand:loader -- dark   dark background variant
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import puppeteer from "puppeteer-core";

const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const dark = process.argv.includes("dark");
const SIZE = 480, FPS = 30, ANIM = 3.1, HOLD = 0.7; // seconds: the animation, then a rest on the final frame
const css = readFileSync("src/app/globals.css", "utf8").match(/\/\* splash:start[\s\S]*?\/\* splash:end \*\//)[0];
const html = `<!doctype html><html><head><style>
:root{--color-cream:${dark ? "#1e1b2e" : "#fff9f3"}} body{margin:0}
${css}
:root{--kp-dot-ring:${dark ? "rgba(244,241,252,.35)" : "transparent"}} .kp-splash{animation:none} .kp-splash__logo{--s:230px}
</style></head><body><div class="kp-splash"><div class="kp-splash__logo"><div class="kp-splash__bump"><div class="kp-splash__pair">
<span class="kp-splash__blob kp-splash__blob--lav"></span><span class="kp-splash__blob kp-splash__blob--pink"></span></div><span class="kp-splash__dot"></span></div></div></div></body></html>`;

const dir = mkdtempSync(join(tmpdir(), "kp-loader-"));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: SIZE, height: SIZE, deviceScaleFactor: 2 });
  await page.setContent(html);
  const total = Math.round((ANIM + HOLD) * FPS);
  for (let f = 0; f < total; f++) {
    const ms = Math.min(f / FPS, ANIM) * 1000;
    await page.evaluate((t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; }), ms);
    await page.screenshot({ path: join(dir, `f${String(f).padStart(4, "0")}.png`) });
  }
  mkdirSync("brand", { recursive: true });
  const base = dark ? "brand/kinplay-loader-dark" : "brand/kinplay-loader";
  const input = ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "f%04d.png")];
  execFileSync("ffmpeg", [...input, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-movflags", "+faststart", `${base}.mp4`]);
  execFileSync("ffmpeg", [...input, "-vf", "scale=480:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none", "-loop", "0", `${base}.gif`]);
  console.log(`Wrote ${base}.mp4 and ${base}.gif (${total} frames)`);
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
