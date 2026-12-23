/** A small labelled number. Put it inside a `<dl>`. `tone` is a soft background, e.g. "bg-lav-soft". */
export default function Stat({ label, value, tone }: { label: string; value: number | string; tone: string }) {
  return (
    <div className={`min-w-0 rounded-2xl px-2 py-1.5 text-center ${tone}`}>
      <dt className="text-xs font-bold text-muted">{label}</dt>
      <dd className="font-display text-xl font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}
