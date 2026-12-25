"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Eraser, PaintBucket, Trash2, Undo2 } from "lucide-react";
import type { Room } from "@/components/online/OnlineRoom";
import { sfx } from "@/lib/feedback";
import { PALETTE, PIXELS } from "./palette";
import { H, PAPER, Painter, RADII, W, canUndo, fillOp, strokeOps, toPoint, type Point } from "./raster";

type Live = NonNullable<Room<unknown, unknown, unknown>["live"]>;
type Tool = "pen" | "eraser" | "fill";
/** How often a stroke in progress is sent to the others. */
const SEND_MS = 70;
const SIZE_NAMES = ["Thin pen", "Medium pen", "Thick pen"];

/** Paints `painter`'s changes onto the canvas. */
function show(canvas: HTMLCanvasElement | null, painter: Painter) {
  const ctx = canvas?.getContext("2d");
  const d = ctx && painter.takeDirty();
  if (!ctx || !d) return;
  const img = ctx.createImageData(d.w, d.h);
  const out = new Uint32Array(img.data.buffer);
  for (let y = 0; y < d.h; y++) {
    const from = (d.y + y) * W + d.x;
    for (let x = 0; x < d.w; x++) out[y * d.w + x] = PIXELS[painter.px[from + x]];
  }
  ctx.putImageData(img, d.x, d.y);
}

/** The shared drawing. When `canDraw`, this player's pointer draws and the tools show below it. */
export default function Board({ live, turn, canDraw, label }: { live: Live; turn: number; canDraw: boolean; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const painter = useRef<Painter | null>(null);
  /** Number of the next op. */
  const seq = useRef(0);
  const stroke = useRef<{ id: string; colour: number; size: number; pts: Point[]; sent: number; pointer: number } | null>(null);
  const [tool, setTool] = useState<Tool>("pen");
  const [colour, setColour] = useState(1);
  const [size, setSize] = useState(1);
  const [undoable, setUndoable] = useState(false);

  useEffect(() => {
    const p = new Painter();
    painter.current = p;
    seq.current = 0;
    stroke.current = null;
    show(canvas.current, p);
    return live.watch(({ key, ops }) => {
      const mine = key === String(turn) ? ops : [];
      p.sync(mine);
      show(canvas.current, p);
      seq.current = Math.max(seq.current, mine.length);
      setUndoable(canUndo(mine));
    });
  }, [live, turn]);

  function push(op: string) { live.push(seq.current++, op); }

  /** Sends the part of the stroke the others don't have yet. */
  function flush() {
    const s = stroke.current;
    if (!s || s.sent === s.pts.length - 1) return;
    const pts = s.pts.slice(Math.max(0, s.sent));
    s.sent = s.pts.length - 1;
    strokeOps(s.id, s.colour, s.size, pts).forEach(push);
  }
  const flushRef = useRef(flush);
  useEffect(() => { flushRef.current = flush; });
  useEffect(() => {
    if (!canDraw) return;
    const id = window.setInterval(() => flushRef.current(), SEND_MS);
    return () => { window.clearInterval(id); stroke.current = null; };
  }, [canDraw]);

  const at = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return toPoint((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };

  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (!canDraw || stroke.current || e.button !== 0) return;
    e.preventDefault();
    const p = at(e);
    if (tool === "fill") { sfx.flip(); push(fillOp(colour, p)); return; }
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    stroke.current = { id: seq.current.toString(36), colour: tool === "eraser" ? PAPER : colour, size, pts: [p], sent: -1, pointer: e.pointerId };
    flush();
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    const s = stroke.current;
    if (!s || !painter.current || e.pointerId !== s.pointer) return;
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of events.length ? events : [e.nativeEvent]) {
      const p = at(ev), last = s.pts[s.pts.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2) continue;
      s.pts.push(p);
      painter.current.paint({ t: "p", stroke: s.id, colour: s.colour, size: s.size, pts: [last, p] });
    }
    show(canvas.current, painter.current);
  }
  function up(e: PointerEvent<HTMLCanvasElement>) {
    if (e.pointerId !== stroke.current?.pointer) return;
    flush();
    stroke.current = null;
  }

  const square = (on: boolean) => `btn-3d grid min-h-11 place-items-center rounded-2xl border-2 [--depth:3px] disabled:opacity-50 ${on ? "border-lav-strong bg-lav-strong text-white [--edge:var(--lav-edge)]" : "border-line bg-card text-ink [--edge:var(--line)]"}`;

  return (
    <div className="grid gap-3">
      <div className="overflow-hidden rounded-3xl border-2 border-line">
        <canvas
          ref={canvas} width={W} height={H} role="img" aria-label={label} data-sfx="off"
          className={`block aspect-[4/3] w-full ${canDraw ? "cursor-crosshair touch-none select-none" : ""}`}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        />
      </div>
      {canDraw && (
        <div className="grid gap-2.5" role="group" aria-label="Drawing tools">
          <div className="grid grid-cols-7 gap-1.5">
            {RADII.map((r, i) => (
              <button key={r} type="button" aria-label={SIZE_NAMES[i]} aria-pressed={size === i && tool !== "fill"} className={square(size === i && tool !== "fill")} onClick={() => { setSize(i); if (tool === "fill") setTool("pen"); }}>
                <span className="rounded-full bg-current" style={{ width: 6 + i * 6, height: 6 + i * 6 }} aria-hidden="true" />
              </button>
            ))}
            <button type="button" aria-label="Eraser" aria-pressed={tool === "eraser"} className={square(tool === "eraser")} onClick={() => setTool(tool === "eraser" ? "pen" : "eraser")}><Eraser size={20} aria-hidden="true" /></button>
            <button type="button" aria-label="Fill" aria-pressed={tool === "fill"} className={square(tool === "fill")} onClick={() => setTool(tool === "fill" ? "pen" : "fill")}><PaintBucket size={20} aria-hidden="true" /></button>
            <button type="button" aria-label="Undo" disabled={!undoable} className={square(false)} onClick={() => { sfx.tap(); push("u"); }}><Undo2 size={20} aria-hidden="true" /></button>
            <button type="button" aria-label="Clear the drawing" disabled={!undoable} className={square(false)} onClick={() => { sfx.scribble(); push("c"); }}><Trash2 size={20} aria-hidden="true" /></button>
          </div>
          <div className="grid grid-cols-6 gap-1.5 md:grid-cols-12">
            {PALETTE.slice(1).map(({ name, hex }, i) => {
              const on = colour === i + 1 && tool !== "eraser";
              return (
                <button
                  key={name} type="button" aria-label={name} aria-pressed={on} onClick={() => { setColour(i + 1); if (tool === "eraser") setTool("pen"); }}
                  className={`btn-3d min-h-11 rounded-2xl border-4 border-line [--depth:3px] ${on ? "outline-3 outline-offset-1 outline-lav-text" : ""}`} style={{ backgroundColor: hex }}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
