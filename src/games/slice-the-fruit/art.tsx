import { memo } from "react";
import { EFFECT_LIFE, type Effect, type Item } from "./engine";

type Kind = Item["kind"];
/** Skin and flesh of each fruit. */
const LOOK: Record<Exclude<Kind, "bomb">, { skin: string; flesh: string; seeds: number }> = {
  apple: { skin: "fill-pink", flesh: "fill-white", seeds: 2 },
  orange: { skin: "fill-peach", flesh: "fill-sun", seeds: 0 },
  lemon: { skin: "fill-sun", flesh: "fill-white", seeds: 0 },
  watermelon: { skin: "fill-mint", flesh: "fill-pink", seeds: 5 },
  plum: { skin: "fill-lav", flesh: "fill-peach", seeds: 1 },
  peach: { skin: "fill-peach", flesh: "fill-sun", seeds: 1 },
};

/** A whole fruit or bomb, drawn one unit in radius. */
const Whole = memo(function Whole({ kind }: { kind: Kind }) {
  if (kind === "bomb") return (
    <g className="stroke-white" strokeWidth=".09" strokeLinecap="round">
      <path d="M.55 -.75 q.25 -.45 .6 -.3" fill="none" className="stroke-muted" strokeWidth=".14" />
      <circle cx="1.2" cy="-1.03" r=".2" className="fill-sun" stroke="none" />
      <circle r=".95" className="fill-night" /><path d="M-.36 -.36 L.36 .36 M.36 -.36 L-.36 .36" className="stroke-pink" strokeWidth=".24" />
    </g>
  );
  const { skin } = LOOK[kind];
  return (
    <g className="stroke-night" strokeWidth=".08" strokeLinejoin="round" strokeLinecap="round">
      {kind === "lemon" ? <path d="M-1.15 0 Q-.8 -.85 0 -.88 T1.15 0 Q.8 .85 0 .88 T-1.15 0z" className={skin} /> : <circle r=".96" className={skin} />}
      {kind === "watermelon" && <path d="M-.55 -.76 Q-.2 0 -.55 .76 M0 -.95 Q.12 0 0 .95 M.55 -.76 Q.35 0 .55 .76" fill="none" className="stroke-(--mint-edge)" strokeWidth=".17" />}
      {kind === "orange" && <path d="M-.35 .3 h.01 M.3 .45 h.01 M.45 -.1 h.01" className="stroke-(--pink-edge)" strokeWidth=".12" />}
      {(kind === "peach" || kind === "plum") && <path d="M.05 -.9 Q.45 -.1 .1 .8" fill="none" strokeWidth=".06" opacity=".5" />}
      {kind !== "lemon" && kind !== "watermelon" && <path d="M0 -.85 Q.02 -1.15 .16 -1.25 M.06 -1.02 Q.5 -1.45 .75 -1.05 Q.4 -.8 .06 -1.02z" className="fill-mint" />}
      <ellipse cx="-.42" cy="-.42" rx=".2" ry=".12" transform="rotate(-40 -.42 -.42)" className="fill-white" stroke="none" opacity=".75" />
    </g>
  );
});

/** Half a fruit with the cut side up. */
const Half = memo(function Half({ kind }: { kind: Exclude<Kind, "bomb"> }) {
  const { skin, flesh, seeds } = LOOK[kind];
  return (
    <g className="stroke-night" strokeWidth=".08" strokeLinejoin="round">
      <path d="M-.96 0 A.96 .96 0 0 0 .96 0z" className={skin} /><path d="M-.76 0 A.76 .76 0 0 0 .76 0z" className={flesh} stroke="none" />
      {Array.from({ length: seeds }, (_, i) => <ellipse key={i} cx={(i - (seeds - 1) / 2) * 0.26} cy={i % 2 ? 0.42 : 0.24} rx=".06" ry=".09" className="fill-night" stroke="none" />)}
    </g>
  );
});

export function ItemArt({ item }: { item: Item }) {
  return (
    <g data-item={item.kind} data-x={item.x} data-y={item.y} transform={`translate(${item.x.toFixed(2)} ${item.y.toFixed(2)}) rotate(${item.angle.toFixed(1)}) scale(${item.r})`}><Whole kind={item.kind} /></g>
  );
}

export function EffectArt({ effect: e }: { effect: Effect }) {
  const t = e.age / EFFECT_LIFE, fade = 1 - t * t;
  if (e.type === "combo") return (
    <text x={e.x} y={e.y} textAnchor="middle" fontSize="7" strokeWidth="1.6" paintOrder="stroke" strokeLinejoin="round" opacity={fade} className="fill-lav-text stroke-card font-display font-extrabold">Combo +{e.n}</text>
  );
  if (e.type === "miss") return (
    <path d={`M${e.x - 3} ${e.y - 3} l6 6 m0 -6 l-6 6`} strokeWidth="1.8" strokeLinecap="round" opacity={fade} className="stroke-suit-red" />
  );
  if (e.type === "puff" || e.kind === "bomb") return (
    <g opacity={fade} className="fill-white stroke-muted" strokeWidth=".5" transform={`translate(${e.x} ${e.y})`}>
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * e.r * (0.5 + t * 1.3)} cy={Math.sin((a * Math.PI) / 180) * e.r * (0.5 + t * 1.3)} r={e.r * (0.55 + t * 0.35)} />)}
      <circle r={e.r * (0.8 + t * 0.4)} stroke="none" />
    </g>
  );
  const apart = 1 + t * 9;
  return (
    <g transform={`translate(${e.x.toFixed(2)} ${e.y.toFixed(2)}) rotate(${e.angle.toFixed(1)})`}>
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const a = k * 1.05 + e.id, d = e.r * (0.7 + t * 2.2);
        return <circle key={k} cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={e.r * 0.17 * (1 - t)} className={LOOK[e.kind as Exclude<Kind, "bomb">].skin} />;
      })}
      <g opacity={fade}>
        <g transform={`translate(0 ${apart}) rotate(${t * 60}) scale(${e.r})`}><Half kind={e.kind} /></g>
        <g transform={`translate(0 ${-apart}) rotate(${180 - t * 60}) scale(${e.r})`}><Half kind={e.kind} /></g>
      </g>
    </g>
  );
}
