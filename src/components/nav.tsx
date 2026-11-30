"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccentPicker } from "@/components/accent-picker";
import { ScrollProgress } from "@/components/scroll-progress";

const links = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/toolbox", label: "Toolbox" },
  { href: "/blog", label: "Writing" },
  { href: "/about", label: "About" },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Nav({ siteName }: { siteName: string }) {
  const pathname = usePathname() ?? "/";

  return (
    <header className="flex items-center justify-between gap-3 border-b border-(--color-line) py-6">
      {/* Site-wide reading progress, pinned to the top of the viewport. */}
      <ScrollProgress />
      <Link
        href="/"
        aria-current={pathname === "/" ? "page" : undefined}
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
          {links.slice(1).map((link) => {
            // The current section gets a soft accent pill. The negative
            // margin cancels its padding, so nothing shifts.
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`-mx-1.5 rounded-full px-1.5 py-0.5 transition-colors sm:-mx-2 sm:px-2 ${
                  active
                    ? "bg-(--color-accent-soft) text-(--color-accent)"
                    : "hover:text-(--color-accent)"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <AccentPicker />
      </div>
    </header>
  );
}
