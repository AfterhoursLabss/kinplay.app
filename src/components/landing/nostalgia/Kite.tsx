"use client";
import { useEffect, useRef } from "react";
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";

/**
 * A patang flying over the hero. It drifts in the breeze and follows your mouse or finger
 * (anywhere over the hero) on a string wound from a charkhi (spool) in the hero's bottom-right
 * corner, tilting as it is pulled.
 * Purely decorative: the layer ignores clicks so the hero stays usable.
 */
/** Where the charkhi sits, in px from the hero's bottom-right corner. */
const SPOOL = { right: 20, bottom: 56 };

export default function Kite() {
  const box = useRef<HTMLDivElement>(null);
  const string = useRef<SVGPathElement>(null);
  const reduced = useReducedMotion();
  // Where the flyer is pulling (fractions of the hero), and the kite chasing it on a spring.
  const tx = useMotionValue(0.9);
  const ty = useMotionValue(0.1);
  const x = useSpring(tx, { stiffness: 22, damping: 9, mass: 1.4 });
  const y = useSpring(ty, { stiffness: 22, damping: 9, mass: 1.4 });
  const vx = useMotionValue(0);
  const tilt = useTransform(vx, [-1.2, 1.2], [-28, 28]);
  const last = useRef({ x: 0.9, t: 0, active: 0 });

  // Follow the pointer anywhere over the hero (the layer itself doesn't take clicks).
  useEffect(() => {
    if (reduced) return;
    const move = (e: PointerEvent) => {
      const r = box.current?.getBoundingClientRect();
      if (!r || e.clientY < r.top || e.clientY > r.bottom) return;
      tx.set(Math.min(0.94, Math.max(0.06, (e.clientX - r.left) / r.width)));
      ty.set(Math.min(0.75, Math.max(0.06, (e.clientY - r.top) / r.height - 0.08)));
      last.current.active = performance.now();
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerdown", move); };
  }, [reduced, tx, ty]);

  useAnimationFrame((t) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    // Left alone for a few seconds, the kite drifts in a lazy loop on the breeze.
    if (!reduced && performance.now() - last.current.active > 3500) {
      tx.set(0.88 + Math.sin(t / 2600) * 0.06);
      ty.set(0.1 + Math.sin(t / 1700) * 0.05);
    }
    const kx = x.get(), ky = y.get();
    const dt = Math.max(1, t - last.current.t);
    vx.set(((kx - last.current.x) / dt) * 1000 * (reduced ? 0 : 1));
    last.current.x = kx; last.current.t = t;
    // The string: from the charkhi in the bottom-right corner up to the kite, sagging in the middle.
    const W = r.width, H = r.height;
    const ax = W - SPOOL.right - 30, ay = H - SPOOL.bottom - 34, bx = kx * W, by = ky * H + 36; // the bridle, where the sticks cross
    const mx = (ax + bx) / 2 + 30, my = Math.max(ay, by) - Math.abs(ax - bx) * 0.08 + 40;
    string.current?.setAttribute("d", `M${ax},${ay} Q${mx},${my} ${bx},${by}`);
  });

  const left = useTransform(x, (v) => `${v * 100}%`);
  const top = useTransform(y, (v) => `${v * 100}%`);

  return (
    <div ref={box} className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-0 size-full overflow-visible">
        <path ref={string} fill="none" stroke="var(--color-ink)" strokeOpacity="0.35" strokeWidth="1.3" />
      </svg>
      {/* The charkhi: a wooden spool with the string wound on it. */}
      <svg className="absolute size-[60px]" style={{ right: SPOOL.right, bottom: SPOOL.bottom }} viewBox="0 0 60 60">
        <rect x="27" y="40" width="6" height="20" rx="3" fill="#FFCBA4" stroke="#292638" strokeWidth="2" />
        <ellipse cx="30" cy="26" rx="22" ry="22" fill="#FFD98E" stroke="#292638" strokeWidth="2.5" />
        <ellipse cx="30" cy="26" rx="14" ry="14" fill="#FFB7C5" stroke="#292638" strokeWidth="1.5" />
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx="30" cy="26" r={4 + i * 2} fill="none" stroke="#FFF9F3" strokeOpacity="0.55" strokeWidth="0.8" />)}
        <circle cx="30" cy="26" r="3" fill="#292638" />
      </svg>
      <motion.div className="absolute -ml-[38px] -mt-[8px] w-[76px]" style={{ left, top, rotate: tilt }}>
        <svg viewBox="0 0 60 110" className="w-full drop-shadow-[0_6px_6px_rgba(41,38,56,0.18)]">
          {/* A diamond patang: two colours, a bamboo spine and bow, and a ribbon tail. */}
          <path d="M30 2 L58 34 L30 74 L2 34 Z" fill="#FFB7C5" />
          <path d="M30 2 L58 34 L30 34 Z" fill="#FFD98E" />
          <path d="M30 34 L2 34 L30 74 Z" fill="#FFD98E" />
          <circle cx="30" cy="34" r="6" fill="#8B7CF6" />
          <path d="M30 2 V74" stroke="#292638" strokeWidth="1.6" />
          <path d="M3 34 Q30 18 57 34" stroke="#292638" strokeWidth="1.6" fill="none" />
          <path d="M30 74 q-8 9 0 16 t0 16" stroke="#A8D8C8" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M24 84 l6 -4 l6 4 l-6 4 z M24 98 l6 -4 l6 4 l-6 4 z" fill="#8B7CF6" />
        </svg>
      </motion.div>
    </div>
  );
}
