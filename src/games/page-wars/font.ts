import { Kalam } from "next/font/google";

/** Handwriting for everything inside the notebook world (book pages, labels, callouts). UI chrome keeps the site fonts. */
export const kalam = Kalam({ weight: ["400", "700"], subsets: ["latin", "devanagari"], variable: "--font-kalam", display: "swap" });
