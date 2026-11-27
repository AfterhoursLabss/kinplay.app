"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";

/** Where the charkhi sits, in px from the hero's bottom-right corner. */
const SPOOL = { right: 20, bottom: 56 };
/** Where the kite rests (fractions of the hero). */
const REST = { x: 0.88, y: 0.1 };

/** True on a mouse or trackpad; phones and tablets get the light, CSS-only kite. */
const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const onPointerType = (cb: () => void) => {
  const m = window.matchMedia("(hover: hover) and (pointer: fine)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

function KiteArt() {
  return (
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
  );
}

function Spool() {
  return (
    <svg className="absolute size-[60px]" style={{ right: SPOOL.right, bottom: SPOOL.bottom }} viewBox="0 0 60 60">
      <rect x="27" y="40" width="6" height="20" rx="3" fill="#FFCBA4" stroke="#292638" strokeWidth="2" />
      <ellipse cx="30" cy="26" rx="22" ry="22" fill="#FFD98E" stroke="#292638" strokeWidth="2.5" />
      <ellipse cx="30" cy="26" rx="14" ry="14" fill="#FFB7C5" stroke="#292638" strokeWidth="1.5" />
      <circle cx="30" cy="26" r="3" fill="#292638" />
    </svg>
  );
}

/**
 * A patang over the hero, on a string wound from a charkhi (spool) in the hero's bottom-right
 * corner. With a mouse it follows the pointer and tilts as it is pulled; on phones and tablets
 * it just bobs on the breeze with CSS, so nothing runs every frame. Decorative: it ignores clicks.
 */
export default function Kite() {
  const fine = useSyncExternalStore(onPointerType, finePointer, () => false);
  const reduced = useReducedMotion();
  return fine && !reduced ? <FollowKite /> : <BreezeKite still={!!reduced} />;
}

/** Phones and reduced motion: a fixed string and a kite that sways with a CSS animation. */
function BreezeKite({ still }: { still: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M95 86 Q74 68 82 17" fill="none" stroke="var(--color-ink)" strokeOpacity="0.3" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className={`absolute left-[82%] top-[6%] -ml-[30px] w-[60px] ${still ? "" : "kp-kite-bob"}`}>
        <KiteArt />
      </div>
      <Spool />
    </div>
  );
}

/** Mouse: the kite chases the pointer on a spring. The loop only runs while the hero is on screen. */
function FollowKite() {
  const box = useRef<HTMLDivElement>(null);
  const string = useRef<SVGPathElement>(null);
  const tx = useMotionValue(REST.x);
  const ty = useMotionValue(REST.y);
  const x = useSpring(tx, { stiffness: 22, damping: 9, mass: 1.4 });
  const y = useSpring(ty, { stiffness: 22, damping: 9, mass: 1.4 });
  const vx = useMotionValue(0);
  const tilt = useTransform(vx, [-1.2, 1.2], [-28, 28]);
  const left = useTransform(x, (v) => `${v * 100}%`);
  const top = useTransform(y, (v) => `${v * 100}%`);

  useEffect(() => {
    const el = box.current!;
    let size = { w: el.clientWidth, h: el.clientHeight };
    let raf = 0, visible = true, lastX = REST.x, lastT = performance.now(), active = 0;
    const ro = new ResizeObserver(() => { size = { w: el.clientWidth, h: el.clientHeight }; });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); });
    io.observe(el);
    // Pointer position is measured on pointer events only, never in the frame loop.
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom) return;
      tx.set(Math.min(0.94, Math.max(0.06, (e.clientX - r.left) / r.width)));
      ty.set(Math.min(0.75, Math.max(0.06, (e.clientY - r.top) / r.height - 0.08)));
      active = performance.now();
    };
    function frame(t: number) {
      raf = 0;
      if (!visible) return;
      if (t - active > 3500) { tx.set(REST.x + Math.sin(t / 2600) * 0.05); ty.set(REST.y + Math.sin(t / 1700) * 0.04); }
      const kx = x.get(), ky = y.get();
      vx.set(((kx - lastX) / Math.max(1, t - lastT)) * 1000);
      lastX = kx; lastT = t;
      const { w, h } = size;
      const ax = w - SPOOL.right - 30, ay = h - SPOOL.bottom - 34, bx = kx * w, by = ky * h + 36;
      const mx = (ax + bx) / 2 + 30, my = Math.max(ay, by) - Math.abs(ax - bx) * 0.08 + 40;
      string.current?.setAttribute("d", `M${ax},${ay} Q${mx},${my} ${bx},${by}`);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    window.addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener("pointermove", move); };
  }, [tx, ty, x, y, vx]);

  return (
    <div ref={box} className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-0 size-full overflow-visible">
        <path ref={string} fill="none" stroke="var(--color-ink)" strokeOpacity="0.35" strokeWidth="1.3" />
      </svg>
      <Spool />
      <motion.div className="absolute -ml-[38px] -mt-[8px] w-[76px]" style={{ left, top, rotate: tilt }}>
        <KiteArt />
      </motion.div>
    </div>
  );
}
