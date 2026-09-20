import Logo from "@/components/layout/Logo";

const links = [
  { href: "#games", label: "Games" },
  { href: "#about", label: "About" },
  { href: "mailto:hello@example.com", label: "Contact" },
];

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-10 sm:px-6 md:flex-row md:items-center">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-muted">Play together. Laugh together.</p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-7 gap-y-2 text-[15px] font-medium">
            {links.map((l) => <li key={l.label}><a href={l.href} className="hover:text-lav-text">{l.label}</a></li>)}
          </ul>
        </nav>
        <p className="text-sm text-muted">© {new Date().getFullYear()} Kinplay</p>
      </div>
    </footer>
  );
}
