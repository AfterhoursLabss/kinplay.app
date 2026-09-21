import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { liveGames } from "@/lib/catalogue";
import { button } from "@/lib/ui";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-36 text-center sm:px-6">
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">That page wandered off</h1>
        <p className="mt-3 text-lg text-muted">We could not find it. Here are some games instead.</p>
        <ul className="mt-8 flex flex-wrap justify-center gap-2">
          {liveGames.map((g) => (
            <li key={g.id}><Link href={g.href} className={button("ghost", "sm")}>{g.title}</Link></li>
          ))}
        </ul>
        <Link href="/" className={button("primary", "lg", "mt-8")}>Back to home</Link>
      </main>
      <Footer />
    </>
  );
}
