import Link from "next/link";
import { AccentPicker } from "@/components/accent-picker";

const links = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/toolbox", label: "Toolbox" },
  { href: "/blog", label: "Writing" },
  { href: "/about", label: "About" },
];

export function Nav({ siteName }: { siteName: string }) {
  return (
    <header className="flex items-center justify-between gap-3 border-b border-(--color-line) py-6">
      <Link
        href="/"
        className="group relative font-serif text-lg font-semibold tracking-tight"
      >
        {siteName}
        <span
          aria-hidden
          className="absolute bottom-0 left-0 h-[2px] w-0 bg-accent transition-all duration-250 group-hover:w-full"
        />
      </Link>
      <div className="flex items-center gap-2.5 sm:gap-5">
        <nav className="flex gap-3 font-mono text-xs text-(--color-muted) sm:gap-5 sm:text-sm">
          {links.slice(1).map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-(--color-accent)"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <AccentPicker />
      </div>
    </header>
  );
}
