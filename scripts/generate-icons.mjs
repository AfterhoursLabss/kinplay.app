/**
 * Draws the icon and splash sources in resources/ from public/logo.svg. Run after changing the logo:
 *   npm run icons     (then @capacitor/assets turns them into every Android and iOS size)
 */
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = join(import.meta.dirname, "..");
const RES = join(ROOT, "resources");
const CREAM = "#FFF9F3";
const svg = await readFile(join(ROOT, "public/logo.svg"));
await mkdir(join(RES, "appx"), { recursive: true });

/** The logo centred on a width x height canvas, `scale` of the shorter side wide. */
async function draw(file, width, height, scale, background) {
  const size = Math.round(Math.min(width, height) * scale);
  const logo = await sharp(svg, { density: (72 * size) / 64 }).resize(size, size).png().toBuffer();
  const canvas = sharp({ create: { width, height, channels: 4, background: background ?? { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: logo }]);
  // App Store icons must not have an alpha channel.
  await (background ? canvas.flatten({ background }) : canvas).png().toFile(join(RES, file));
}

await Promise.all([
  draw("icon.png", 1024, 1024, 0.78, CREAM),
  draw("icon-only.png", 1024, 1024, 0.78, CREAM),
  draw("icon-foreground.png", 1024, 1024, 0.6),
  sharp({ create: { width: 1024, height: 1024, channels: 3, background: CREAM } }).png().toFile(join(RES, "icon-background.png")),
  draw("splash.png", 2732, 2732, 0.16, CREAM),
  draw("splash-dark.png", 2732, 2732, 0.16, CREAM), // the app starts light whatever the phone's theme is,
  draw("appx/StoreLogo.png", 100, 100, 0.8),
  draw("appx/Square44x44Logo.png", 88, 88, 0.9),
  draw("appx/Square150x150Logo.png", 300, 300, 0.6),
  draw("appx/Wide310x150Logo.png", 620, 300, 0.6),
]);
console.log("icons: wrote resources/");
