"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import GameArt from "@/components/art/GameArt";
import { liveGames } from "@/lib/catalogue";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { button } from "@/lib/ui";

const STATIC_MS = 420;

/**
 * The old box TV from the drawing room, with a channel knob. Every channel is one of our
 * games; between channels the screen fills with static, just like the real thing.
 */
export default function OldTv() {
  const [channel, setChannel] = useState(0);
  const [tuning, setTuning] = useState(false);
  const snow = useRef<HTMLCanvasElement>(null);
  const game = liveGames[channel % liveGames.length];

  // Static: random grey speckles every frame while tuning.
  useEffect(() => {
    if (!tuning) return;
    const c = snow.current!;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(c.width, c.height);
    let raf = 0;
    const draw = () => {
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      raf = requestAnimationFrame(draw);
    };
    draw();
    const id = setTimeout(() => setTuning(false), STATIC_MS);
    return () => { cancelAnimationFrame(raf); clearTimeout(id); };
  }, [tuning]);

  function turn() {
    sfx.tap();
    setTuning(true);
    setChannel((c) => (c + 1) % liveGames.length);
    track("toy_play", { toy: "tv" });
  }

  const ch = String((channel % liveGames.length) + 1).padStart(2, "0");
  return (
    <div className="grid justify-items-center gap-3">
      <div className="relative w-full max-w-sm pt-10">
        {/* Rabbit-ear antenna. */}
        <svg className="absolute left-1/2 top-0 h-12 w-32 -translate-x-1/2" viewBox="0 0 120 48" aria-hidden="true">
          <path d="M60 46 L22 4 M60 46 L100 2" stroke="var(--color-night)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="22" cy="4" r="4" fill="var(--color-night)" /><circle cx="100" cy="2" r="4" fill="var(--color-night)" />
          <rect x="44" y="40" width="32" height="8" rx="4" fill="var(--color-night)" />
        </svg>
        <div className="flex gap-3 rounded-[1.75rem] border-4 border-night bg-peach p-3 shadow-[0_10px_0_0_var(--color-night)]">
          <div className="relative aspect-[4/3] flex-1 overflow-hidden rounded-[1.4rem] border-4 border-night bg-night">
            <motion.div key={game.id} initial={{ scaleY: 0.02, opacity: 0.4 }} animate={{ scaleY: 1, opacity: 1 }} transition={{ duration: 0.25 }} className="size-full">
              <GameArt art={game.art} accent={game.accent} className="size-full" />
            </motion.div>
            <canvas ref={snow} width={96} height={72} className={`absolute inset-0 size-full [image-rendering:pixelated] ${tuning ? "" : "hidden"}`} aria-hidden="true" />
            {/* Scanlines and the curved-glass glow. */}
            <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(41,38,56,0.12)_0_2px,transparent_2px_4px)]" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-0 rounded-[1.1rem] shadow-[inset_0_0_30px_rgba(41,38,56,0.55)]" aria-hidden="true" />
            <span className="absolute right-2 top-1.5 font-mono text-lg font-bold text-mint [text-shadow:0_0_6px_var(--color-mint)]" aria-hidden="true">CH {ch}</span>
          </div>
          <div className="flex w-14 flex-col items-center justify-between py-1">
            <button
              type="button" onClick={turn} aria-label={`Change channel. Now on channel ${ch}, ${game.title}.`}
              className="btn-3d grid size-12 place-items-center rounded-full border-4 border-night bg-mint [--depth:3px] [--edge:var(--color-night)]"
            >
              <motion.span className="block h-6 w-1.5 rounded-full bg-night" animate={{ rotate: channel * 30 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} aria-hidden="true" />
            </button>
            <span className="size-7 rounded-full border-4 border-night bg-sun" aria-hidden="true" />
            <span className="grid w-10 gap-1" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => <span key={i} className="h-1 rounded-full bg-night/60" />)}
            </span>
          </div>
        </div>
        <div className="mx-auto flex w-3/4 justify-between px-4" aria-hidden="true">
          <span className="h-4 w-3 rounded-b-md bg-night" /><span className="h-4 w-3 rounded-b-md bg-night" />
        </div>
      </div>
      <p className="text-center text-sm font-semibold text-muted" aria-live="polite">
        {tuning ? "Tuning…" : <>Now showing: <span className="font-bold text-ink">{game.title}</span></>}
      </p>
      <Link href={game.href} className={button("primary", "sm")} onClick={() => track("game_card_click", { game_id: game.id, game_title: game.title, category: game.category, position: channel + 1, list: "tv" })}>
        <Play size={14} fill="currentColor" aria-hidden="true" /> Watch it, play it
      </Link>
    </div>
  );
}
