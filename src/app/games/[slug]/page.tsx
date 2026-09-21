import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FaqList from "@/components/seo/FaqList";
import JsonLd from "@/components/seo/JsonLd";
import { collectionBySlug, collections } from "@/data/collections";
import { games } from "@/data/games";
import { collectionJsonLd, collectionMetadata } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => collections.map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: PageProps<"/games/[slug]">): Promise<Metadata> {
  const c = collectionBySlug((await params).slug);
  return c ? collectionMetadata(c) : {};
}

export default async function CollectionPage({ params }: PageProps<"/games/[slug]">) {
  const c = collectionBySlug((await params).slug);
  if (!c) notFound();
  const list = c.games.map((id) => games.find((g) => g.id === id)).filter((g) => g?.status === "live");
  const others = collections.filter((o) => o.slug !== c.slug);

  return (
    <>
      <JsonLd data={collectionJsonLd(c)} />
      <Navbar />
      <main className="mx-auto max-w-4xl px-5 pb-20 pt-32 sm:px-6">
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{c.heading}</h1>
        <div className="mt-4 grid gap-3 text-lg text-muted">{c.intro.map((p) => <p key={p}>{p}</p>)}</div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {list.map((g) => g && (
            <li key={g.id}>
              <Link href={g.href} className="block h-full rounded-[1.75rem] border border-line bg-card p-5 transition hover:border-lav-strong">
                <h2 className="font-display text-2xl font-extrabold">{g.title}</h2>
                <p className="mt-1 text-muted">{g.description}</p>
                <p className="mt-3 text-sm font-semibold text-lav-text">{g.players} · {g.category}</p>
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="mt-14 font-display text-2xl font-extrabold">Questions about these games</h2>
        <FaqList faq={c.faq} />

        <nav aria-label="More game lists" className="mt-14">
          <h2 className="font-display text-2xl font-extrabold">More game lists</h2>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-semibold text-lav-text">
            {others.map((o) => <li key={o.slug}><Link href={`/games/${o.slug}`} className="hover:underline">{o.heading}</Link></li>)}
          </ul>
        </nav>
      </main>
      <Footer />
    </>
  );
}
