/**
 * What the drawing is made of: paper, then the 12 pens. These are fixed (not theme tokens) because
 * everyone must see the same picture, whichever theme they use. Index = colour number in raster.ts.
 */
export const PALETTE = [
  { name: "Paper", hex: "#FFFDF8" },
  { name: "Black", hex: "#292638" },
  { name: "Grey", hex: "#9A96A8" },
  { name: "Brown", hex: "#8A5A3C" },
  { name: "Skin", hex: "#F4C09A" },
  { name: "Red", hex: "#E0445A" },
  { name: "Orange", hex: "#F5913E" },
  { name: "Yellow", hex: "#FFD23F" },
  { name: "Green", hex: "#3FA66B" },
  { name: "Light blue", hex: "#6EC6F0" },
  { name: "Blue", hex: "#3B62D6" },
  { name: "Purple", hex: "#8B5CD6" },
  { name: "Pink", hex: "#F78FB3" },
] as const;

/** Each colour as one 32-bit pixel (red in the lowest byte), ready to write into canvas image data. */
export const PIXELS = Uint32Array.from(PALETTE, ({ hex }) => {
  const n = parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
});
