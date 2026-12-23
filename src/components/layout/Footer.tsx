import Logo from "@/components/layout/Logo";

export default function Footer() {
  return (
    <footer className="border-t border-line pb-[var(--safe-bottom)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-8 sm:px-6">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-muted">Play together. Laugh together.</p>
        </div>
        <a href="mailto:dev.vishalaakash@gmail.com" className="inline-flex min-h-11 items-center font-medium hover:text-lav-text">Contact</a>
        <p className="text-sm text-muted">© {new Date().getFullYear()} Kinplay</p>
      </div>
    </footer>
  );
}
