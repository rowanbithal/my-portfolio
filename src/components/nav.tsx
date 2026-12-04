"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccentPicker } from "@/components/accent-picker";
import { ThemeToggle } from "@/components/theme-toggle";
import { ScrollProgress } from "@/components/scroll-progress";
import { PaletteButton } from "@/components/palette/palette-button";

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
  const bandRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  // Publish the header's height as --header-h, so sticky elements further
  // down, anchors (scroll-padding-top) and the MarketRoom phone sit below it.
  // globals.css holds first-paint values for the same variable.
  useEffect(() => {
    const band = bandRef.current;
    if (!band) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => {
      root.style.setProperty("--header-h", `${band.offsetHeight}px`);
    });
    ro.observe(band);
    return () => ro.disconnect();
  }, []);

  // Once the page scrolls under the header, run its hairline edge to edge.
  // State only flips at the threshold, so scrolling doesn't re-render.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    // Sticky, opaque band across the full width. z-40: above page content
    // (NoteSpace's sticky bar is z-30) and below modal dialogs, which sit in
    // the top layer. The accent picker's popover lives inside it.
    <div
      ref={bandRef}
      data-site-header
      data-scrolled={scrolled || undefined}
      className={`sticky top-0 z-40 bg-(--color-bg) transition-shadow ${
        scrolled ? "shadow-[inset_0_-1px_0_var(--color-line)]" : ""
      }`}
    >
      <div className="site-container">
        <header className="flex items-center justify-between gap-3 border-b border-(--color-line) py-3 sm:py-6">
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            // Phones: the name wraps onto two tight lines, so the sticky
            // header stays short. From sm up it's unchanged.
            className="group relative font-serif text-lg leading-tight font-semibold tracking-tight sm:leading-7"
          >
            {siteName}
            <span
              aria-hidden
              className="absolute bottom-0 left-0 h-[2px] w-0 bg-accent transition-all duration-250 group-hover:w-full"
            />
          </Link>
          <div className="flex items-center gap-2 sm:gap-5">
            <nav className="flex gap-2.5 font-mono text-xs text-(--color-muted) sm:gap-5 sm:text-sm">
              {links.slice(1).map((link) => {
                // The current section gets a soft accent pill. The negative
                // margin cancels its padding, so nothing shifts.
                const active = isActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`-mx-1.5 rounded-md px-1.5 py-0.5 transition-colors sm:-mx-2 sm:px-2 ${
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
            <div className="flex items-center gap-1.5 sm:gap-2">
              <PaletteButton />
              <ThemeToggle />
              <AccentPicker />
            </div>
          </div>
        </header>
      </div>
      {/* Reading progress along the header's bottom edge. */}
      <ScrollProgress />
    </div>
  );
}
