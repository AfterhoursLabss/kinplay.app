"use client";
import { motion } from "framer-motion";
import type { ReactNode } from "react";
import type { Level } from "@/lib/levels";

/* A friendly stick figure standing on a line of grass. It never has a rope or falls over. */
const head = <circle cx="100" cy="50" r="34" className="fill-sun-soft" />;
const eyes = <g className="fill-current" stroke="none"><circle cx="88" cy="43" r="4.5" /><circle cx="112" cy="43" r="4.5" /></g>;
const nose = <path d="M100 46 l-4 9 h7" strokeWidth="3.5" />;
const mouth = <path d="M84 61 q16 14 32 0" strokeWidth="4" />;
const body = <path d="M100 84 V148" />;
const leftArm = <path d="M100 100 L62 126" />;
const rightArm = <path d="M100 100 L138 126" />;
const hands = <g className="fill-sun-soft"><circle cx="57" cy="130" r="7" /><circle cx="143" cy="130" r="7" /></g>;
const leftLeg = <path d="M100 148 L74 208 h-13" />;
const rightLeg = <path d="M100 148 L126 208 h13" />;

const SHORT: [string, ReactNode][] = [
  ["head", <>{head}{eyes}{nose}{mouth}</>], ["body", body], ["both arms", <>{leftArm}{rightArm}</>], ["left leg", leftLeg], ["right leg", rightLeg],
];
const LONG: [string, ReactNode][] = [
  ["head", head], ["eyes", eyes], ["nose", nose], ["mouth", mouth], ["body", body],
  ["left arm", leftArm], ["right arm", rightArm], ["hands", hands], ["left leg", leftLeg], ["right leg", rightLeg],
];

/** The figure with its first `parts` parts drawn. The last part of either list is the right leg. */
export default function Figure({ level, parts, className }: { level: Level; parts: number; className?: string }) {
  const all = level === "Easy" ? SHORT : LONG;
  const shown = all.slice(0, parts);
  return (
    <svg
      viewBox="0 0 200 220" role="img" className={`text-ink ${className ?? ""}`} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
      aria-label={shown.length ? `Drawing so far: ${shown.map(([name]) => name).join(", ")}` : "Nothing drawn yet"}
    >
      <path d="M22 213 H178" className="stroke-(--mint-edge)" />
      <path d="M34 213 l-5 -10 M36 213 l3 -12 M164 213 l-3 -12 M166 213 l5 -10" className="stroke-(--mint-edge)" strokeWidth="4" />
      {shown.map(([name, art]) => (
        <motion.g key={name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>{art}</motion.g>
      ))}
    </svg>
  );
}
