import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Doodle from "@/games/page-wars/Doodle";
import { CREW } from "@/games/page-wars/crew";
import { kalam } from "@/games/page-wars/font";
import type { Stage } from "@/games/page-wars/engine";

export const metadata: Metadata = { title: "Page Wars sprites", robots: { index: false, follow: false } };

/** Dev-only check: every Page Wars character at every stage, plus taken down. */
export default function Sprites() {
  if (process.env.NODE_ENV === "production") notFound();
  const stages: Stage[] = [0, 1, 2, 3, 4, 5, 6];
  return (
    <main className={`${kalam.variable} mx-auto max-w-6xl p-6`}>
      <h1 className="font-display text-3xl font-extrabold">Page Wars: characters by stage</h1>
      <table className="mt-6 w-full border-collapse text-center">
        <thead><tr><th>Digit</th>{stages.map((s) => <th key={s}>{s}</th>)}<th>Down</th></tr></thead>
        <tbody>
          {CREW.map((c, d) => (
            <tr key={d} className="border-t border-line">
              <th className="p-2 text-left">{d} {c.name}<br /><span className="text-xs font-normal text-muted">{c.look}</span></th>
              {stages.map((s) => <td key={s}><Doodle digit={d} stage={s} instant className="mx-auto w-20" /></td>)}
              <td><Doodle digit={d} stage={6} alive={false} instant className="mx-auto w-20" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
