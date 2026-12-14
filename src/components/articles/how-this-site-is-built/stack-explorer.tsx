"use client";

/*
  The stack as a pile of layers, top (what you see) to bottom (how it gets
  served). Each layer is a disclosure button; one is open at a time. The
  open layer says what it does, where it lives and why I picked it.
*/
import { useId, useState } from "react";

type Layer = { name: string; role: string; where: string[]; what: string; why: string };

const LAYERS: Layer[] = [
  {
    name: "Command palette",
    role: "Getting around",
    where: ["src/components/palette/", "src/lib/palette/terminal.ts"],
    what: "⌘K, Ctrl K or / opens a search over every page, project and article. Type > and it becomes a tiny shell: ls, cd fde, cat about.txt, now, theme dark.",
    why: "Its data is built on the server from the same modules the pages use, so it can never drift from the site. The terminal is pure functions with unit tests.",
  },
  {
    name: "Articles",
    role: "Writing",
    where: ["src/lib/posts.ts", "src/components/articles/", "src/components/article/kit.tsx"],
    what: "Each article is a React component with its widgets beside it, built from a small shared kit: shell, numbered sections, figures, asides.",
    why: "Static MDX could only show things. A component can let you poke at them, like the card below.",
  },
  {
    name: "Tailwind v4 + tokens",
    role: "Styling",
    where: ["src/app/globals.css", "docs/STYLE_GUIDE.md"],
    what: "Utility classes that read a dozen --color-* variables. Dark mode and five accents only swap those variables.",
    why: "One place to re-theme the whole site, and the style guide is short because the rules are few.",
  },
  {
    name: "iA Writer Mono",
    role: "Type",
    where: ["src/app/fonts/ia-writer-mono/", "src/app/layout.tsx"],
    what: "One monospaced family for everything, self-hosted with next/font/local. JetBrains Mono handles small code and meta text.",
    why: "Hierarchy comes from size and weight, not a second typeface. Self-hosting means the first paint never waits on a font CDN.",
  },
  {
    name: "Next.js 16 App Router",
    role: "Routing and rendering",
    where: ["src/app/"],
    what: "Folders are routes. Pages that don't change between requests are pre-rendered at build time; only the NoteSpace demo's API routes run per request.",
    why: "Static HTML is fast and cheap to host, and with React 19 server components only the interactive bits ship as client code.",
  },
  {
    name: "Metadata",
    role: "Sharing",
    where: ["src/app/**/opengraph-image.tsx", "src/app/sitemap.ts", "src/app/robots.ts"],
    what: "Every route draws its own link-preview card with next/og at build time. The sitemap lists each page and article.",
    why: "Both read the same registries as the pages, so a new article gets a preview card and a sitemap entry for free.",
  },
];

export function StackExplorer() {
  const id = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <ol className="flex flex-col gap-2" aria-label="Layers of the stack, top to bottom">
      {LAYERS.map((layer, i) => {
        const isOpen = open === i;
        const btn = `${id}-btn-${i}`;
        const panel = `${id}-panel-${i}`;
        return (
          <li
            key={layer.name}
            className={`rounded-md border transition-colors motion-reduce:transition-none ${
              isOpen ? "border-(--color-accent)" : "border-line"
            }`}
            // Each layer sits a little further in, like a pile of plates seen from above.
            style={{ marginInline: `${Math.min(i, 3) * 2}%` }}
          >
            <h3>
              <button
                id={btn}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-4 py-2 text-left hover:text-(--color-accent)"
              >
                <span className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-3">
                  <span className="font-semibold">{layer.name}</span>
                  <span className="font-mono text-xs text-(--color-muted)">{layer.role}</span>
                </span>
                <span
                  aria-hidden
                  className={`font-mono text-sm text-(--color-muted) transition-transform motion-reduce:transition-none ${
                    isOpen ? "rotate-45" : ""
                  }`}
                >
                  +
                </span>
              </button>
            </h3>
            <div id={panel} role="region" aria-labelledby={btn} hidden={!isOpen} className="px-4 pb-4">
              <p className="max-w-prose text-sm leading-relaxed">{layer.what}</p>
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-(--color-muted)">
                <strong className="font-semibold text-(--color-ink)">Why: </strong>
                {layer.why}
              </p>
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Where it lives">
                {layer.where.map((w) => (
                  <li
                    key={w}
                    className="rounded-md bg-(--color-accent-soft) px-2.5 py-1 font-mono text-[11px] break-all text-(--color-accent)"
                  >
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
