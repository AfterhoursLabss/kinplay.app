"use client";
import { useEffect, useRef, useState } from "react";
import { Eraser } from "lucide-react";
import { track } from "@/lib/analytics";
import { sfx } from "@/lib/feedback";
import { button } from "@/lib/ui";

const CHALK = "rgba(244, 241, 252, 0.88)";

/** A school slate (pati): draw with chalk using a finger or the mouse, then wipe it clean. */
export default function Slate() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [drawn, setDrawn] = useState(false);

  // Size the canvas to its box at the screen's pixel density, and write the alphabet faintly like old homework.
  useEffect(() => {
    const c = canvas.current!;
    const fit = () => {
      const r = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const ctx = c.getContext("2d")!;
      ctx.scale(dpr, dpr);
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = CHALK;
      ctx.font = `600 ${Math.round(r.width / 11)}px ui-rounded, system-ui, sans-serif`;
      ctx.fillText("अ आ इ", r.width * 0.07, r.height * 0.24);
      ctx.fillText("1 2 3", r.width * 0.62, r.height * 0.9);
      ctx.globalAlpha = 1;
    };
    fit();
  }, []);

  function at(e: React.PointerEvent) {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /** A chalk line: a main stroke plus a few faint offset ones and specks of dust, so it looks dry and grainy. */
  function chalk(from: { x: number; y: number }, to: { x: number; y: number }) {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.lineCap = "round";
    ctx.strokeStyle = CHALK;
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.35;
    for (let k = 0; k < 2; k++) {
      const ox = (Math.random() - 0.5) * 3, oy = (Math.random() - 0.5) * 3;
      ctx.beginPath(); ctx.moveTo(from.x + ox, from.y + oy); ctx.lineTo(to.x + ox, to.y + oy); ctx.stroke();
    }
    ctx.fillStyle = CHALK;
    for (let k = 0; k < 3; k++) ctx.fillRect(to.x + (Math.random() - 0.5) * 8, to.y + (Math.random() - 0.5) * 8, 1, 1);
    ctx.globalAlpha = 1;
  }

  function down(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    last.current = at(e);
    chalk(last.current, { x: last.current.x + 0.1, y: last.current.y + 0.1 });
    if (!drawn) { setDrawn(true); track("toy_play", { toy: "slate" }); }
  }
  function move(e: React.PointerEvent) {
    if (!last.current) return;
    const p = at(e);
    chalk(last.current, p);
    last.current = p;
  }

  /** Wipe with the duster: the chalk fades out over a few frames. */
  function wipe() {
    sfx.flip();
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    let n = 0;
    const step = () => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.restore();
      if (++n < 12) requestAnimationFrame(step);
      else { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.restore(); }
    };
    requestAnimationFrame(step);
  }

  return (
    <div className="grid gap-3">
      <div className="rounded-2xl border-[10px] border-peach bg-night p-1 shadow-[inset_0_0_0_2px_rgba(0,0,0,0.25)]" style={{ borderStyle: "solid" }}>
        <div className="relative">
          <canvas
            ref={canvas} data-sfx="off"
            className="block aspect-[4/3] w-full cursor-crosshair touch-none rounded-lg"
            onPointerDown={down} onPointerMove={move} onPointerUp={() => (last.current = null)} onPointerCancel={() => (last.current = null)}
            role="img" aria-label="A chalk slate. Draw on it with your finger or the mouse."
          />
          {!drawn && <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm font-semibold text-cream/70 dark:text-ink/70">Draw something</p>}
        </div>
      </div>
      <button type="button" className={button("ghost", "sm", "mx-auto")} onClick={wipe}>
        <Eraser size={16} aria-hidden="true" /> Wipe the slate
      </button>
    </div>
  );
}
