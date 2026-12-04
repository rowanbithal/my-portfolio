"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccentPicker } from "@/components/accent-picker";
import { ThemeToggle } from "@/components/theme-toggle";
import { ScrollProgress } from "@/components/scroll-progress";
import { PaletteButton } from "@/components/palette/palette-button";

/*
  Six sections, one row. Each link has a tier: the width from which it sits
  in the row as text. Below that width it lives in the "More" menu instead,
  so the row never overflows (it fits a 320px phone):

    < 640px   Work · Blog · About · More (Lab, Toolbox, FDE)   short labels
              (gaps tighten below 360px so it still fits at 320)
    640–1023  Projects · [Lab · Toolbox from 768] · Writing · About · More
    ≥ 1024px  Projects · Lab · Toolbox · Writing · FDE · About   (no More)

  Tailwind needs whole class names, hence the lookup tables.
*/
type Tier = "all" | "md" | "lg";

const links: { href: string; label: string; short?: string; desc: string; tier: Tier }[] = [
  { href: "/projects", label: "Projects", short: "Work", desc: "What I've built", tier: "all" },
  { href: "/lab", label: "Lab", desc: "Agent Lab: live demos", tier: "md" },
  { href: "/toolbox", label: "Toolbox", desc: "The skills graph", tier: "md" },
  { href: "/blog", label: "Writing", short: "Blog", desc: "Posts and notes", tier: "all" },
  { href: "/fde", label: "FDE", desc: "Why FDE: an essay", tier: "lg" },
  { href: "/about", label: "About", desc: "Who I am", tier: "all" },
];

/** Shown in the row from this width up. */
const ROW: Record<Tier, string> = {
  all: "inline-block",
  md: "hidden md:inline-block",
  lg: "hidden lg:inline-block",
};
/** Shown in the More menu below that width. */
const MENU: Record<Tier, string> = {
  all: "hidden",
  md: "md:hidden",
  lg: "lg:hidden",
};
/** The More button wears the active pill while the current page is inside it. */
const MORE_ACTIVE: Record<Tier, string> = {
  all: "",
  md: "bg-(--color-accent-soft) text-(--color-accent) md:bg-transparent md:text-(--color-muted)",
  lg: "bg-(--color-accent-soft) text-(--color-accent)",
};

const pill = "-mx-1.5 rounded-md px-1.5 py-0.5 transition-colors sm:-mx-2 sm:px-2";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function MoreMenu({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const inside = links.filter((l) => l.tier !== "all");
  const activeTier = inside.find((l) => isActive(pathname, l.href))?.tier ?? "all";

  // A navigation closes it.
  useEffect(() => setOpen(false), [pathname]);

  // Click, tap or focus outside closes it, like the accent picker.
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative lg:hidden"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        data-nav-more
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        className={`${pill} inline-flex items-center gap-1 ${
          open ? "text-(--color-accent)" : MORE_ACTIVE[activeTier] || "hover:text-(--color-accent)"
        }`}
      >
        More
        <svg
          aria-hidden
          viewBox="0 0 10 10"
          className={`h-2.5 w-2.5 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          fill="none"
        >
          <path d="M2 3.5 5 6.5l3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul
          id={menuId}
          className="absolute top-full right-0 z-40 mt-3 w-60 rounded-md border border-(--color-line) bg-(--color-surface) p-1.5 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.35)]"
        >
          {inside.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <li key={l.href} className={MENU[l.tier]}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`flex flex-col rounded-sm px-2.5 py-2 transition-colors ${
                    active ? "bg-(--color-accent-soft) text-(--color-accent)" : "text-(--color-ink) hover:bg-(--color-panel)"
                  }`}
                >
                  <span className="font-mono text-sm">{l.label}</span>
                  <span className="text-xs text-(--color-muted)">{l.desc}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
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
        <header className="flex items-center justify-between gap-3 border-b max-[359px]:gap-2 border-(--color-line) py-3 sm:py-6">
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
          <div className="flex items-center gap-2 max-[359px]:gap-1.5 sm:gap-5">
            <nav className="flex items-center gap-2.5 max-[359px]:gap-1.5 font-mono text-xs text-(--color-muted) sm:gap-5 sm:text-sm">
              {links.map((link) => {
                // The current section gets a soft accent pill. The negative
                // margin cancels its padding, so nothing shifts.
                const active = isActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`${ROW[link.tier]} ${pill} ${
                      active
                        ? "bg-(--color-accent-soft) text-(--color-accent)"
                        : "hover:text-(--color-accent)"
                    }`}
                  >
                    {link.short ? (
                      <>
                        <span className="sm:hidden">{link.short}</span>
                        <span className="hidden sm:inline">{link.label}</span>
                      </>
                    ) : (
                      link.label
                    )}
                  </Link>
                );
              })}
              <MoreMenu pathname={pathname} />
            </nav>
            <div className="flex items-center gap-1.5 max-[359px]:gap-1 sm:gap-2">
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
