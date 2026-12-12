"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { isGame, type Project } from "@/data/projects";
import { ProjectPreview } from "@/components/previews";
import { previewKind } from "@/lib/project-meta";

/*
  "Selected work" on the home page.

  Desktop (md and up): a vertical ARIA tablist of compact cards on the left
  and a detail panel on the right. Every panel is rendered into the same
  grid cell and only the selected one is visible, so the panel is always as
  tall as the longest project and the page never jumps when switching. The
  swap is a short opacity cross-fade (off under prefers-reduced-motion).

  Phones (below md): there is no room for two columns, so the same cards
  become an accordion. The selected card expands in place, which keeps the
  details right next to what was tapped instead of somewhere further down
  the page.
*/

/**
 * The panel's pieces rise into place one after another when it becomes the
 * selected one (a few px and a fade, staggered). Off under reduced motion.
 */
function rise(active: boolean, step: number) {
  const delay = ["delay-0", "delay-[60ms]", "delay-[120ms]", "delay-[180ms]"][step] ?? "delay-0";
  return `transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none motion-reduce:translate-y-0 ${
    active ? `translate-y-0 opacity-100 ${delay}` : "translate-y-1.5 opacity-0 delay-0"
  }`;
}

type Cta = { href: string; label: string; arrow: "→" | "↗"; external: boolean };

/** Same labels as /projects. */
function links(project: Project): { primary?: Cta; secondary?: Cta } {
  let primary: Cta | undefined;
  if (project.live) {
    const internal = project.live.startsWith("/");
    primary = {
      href: project.live,
      label: internal ? "Try the demo" : isGame(project) ? "Play the game" : "Live site",
      arrow: internal ? "→" : "↗",
      external: !internal,
    };
  }
  const repo: Cta | undefined = project.repo
    ? {
        href: project.repo,
        label: project.live ? "Source" : "View code",
        arrow: "↗",
        external: true,
      }
    : undefined;
  // A repo-only project gets its repo as the primary action.
  return primary ? { primary, secondary: repo } : { primary: repo };
}

function CtaLink({ cta, variant }: { cta: Cta; variant: "primary" | "secondary" }) {
  const className =
    variant === "primary"
      ? "group/cta inline-flex items-center gap-2 rounded-md bg-(--color-accent) px-4 py-2 font-mono text-sm text-(--color-on-accent) transition-opacity hover:opacity-90 motion-reduce:transition-none"
      : "group/cta inline-flex items-center gap-2 rounded-md border border-line px-4 py-2 font-mono text-sm text-(--color-ink) transition-colors hover:border-(--color-accent) hover:text-(--color-accent) motion-reduce:transition-none";
  const content = (
    <>
      {cta.label}
      <span
        aria-hidden
        className="inline-block transition-transform duration-200 group-hover/cta:translate-x-0.5 motion-reduce:transition-none"
      >
        {cta.arrow}
      </span>
      {cta.external && <span className="sr-only">(opens in a new tab)</span>}
    </>
  );
  return cta.external ? (
    <a href={cta.href} target="_blank" rel="noopener noreferrer" className={className}>
      {content}
    </a>
  ) : (
    <Link href={cta.href} className={className}>
      {content}
    </Link>
  );
}

/**
 * Stands in for a project preview that hasn't been shown yet. The previews
 * are SVG/DOM drawings with hundreds of nodes each, and every project has
 * two (desktop tab panel + phone accordion), so rendering them all up front
 * made the home page HTML ~200 KB heavier. Same box as PreviewFrame
 * (title bar + h-36 body), so the shared grid cell keeps its height.
 */
function PreviewPlaceholder({ project }: { project: Project }) {
  if (!previewKind(project)) return null;
  return (
    <div aria-hidden className="overflow-hidden rounded-lg border border-line bg-(--color-bg)">
      <div className="border-b border-line px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase">
        &nbsp;
      </div>
      <div className="h-36" />
    </div>
  );
}

function TechPills({ tech }: { tech: string[] }) {
  const labelId = useId();
  return (
    <div>
      <p
        id={labelId}
        className="mb-2.5 font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase"
      >
        Built with
      </p>
      <ul aria-labelledby={labelId} className="flex flex-wrap gap-2">
      {tech.map((t) => (
        <li
          key={t}
          className="rounded-md bg-(--color-accent-soft) px-3 py-1 font-mono text-xs text-(--color-accent)"
        >
          {t}
        </li>
      ))}
      </ul>
    </div>
  );
}

function Actions({ project }: { project: Project }) {
  const { primary, secondary } = links(project);
  if (!primary) return null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <CtaLink cta={primary} variant="primary" />
      {secondary && <CtaLink cta={secondary} variant="secondary" />}
    </div>
  );
}

export function FeaturedProjects({ projects }: { projects: Project[] }) {
  const [selected, setSelected] = useState(0);
  // The accordion may be fully closed, so it keeps its own state.
  const [open, setOpen] = useState<number | null>(0);
  // Previews mount the first time their project is shown, then stay mounted
  // (so switching back is instant). Index 0 starts open in both layouts.
  const [seenTab, setSeenTab] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [seenAcc, setSeenAcc] = useState<ReadonlySet<number>>(() => new Set([0]));
  const markSeen = (set: typeof setSeenTab, i: number) =>
    set((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const headerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const tabId = (i: number) => `${id}-tab-${i}`;
  const panelId = (i: number) => `${id}-panel-${i}`;
  const accId = (i: number) => `${id}-acc-${i}`;
  const regionId = (i: number) => `${id}-region-${i}`;

  function select(i: number) {
    setSelected(i);
    markSeen(setSeenTab, i);
    tabRefs.current[i]?.focus();
  }

  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const last = projects.length - 1;
    const next =
      e.key === "ArrowDown"
        ? (i + 1) % projects.length
        : e.key === "ArrowUp"
          ? (i - 1 + projects.length) % projects.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    select(next);
  }

  function toggle(i: number) {
    const opening = open !== i;
    setOpen(opening ? i : null);
    if (!opening) return;
    markSeen(setSeenAcc, i);
    // When a card above collapses, the tapped header can slide up out of
    // view; bring it back once the collapse (300ms) has finished.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(
      () => {
        const el = headerRefs.current[i];
        // "Out of view" means under the sticky site header, not just above
        // the window. scrollIntoView then lands it below the header too
        // (scroll-padding-top on <html> plus this button's scroll-mt-4).
        const headerH =
          parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 0;
        if (el && el.getBoundingClientRect().top < headerH) {
          el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
        }
      },
      reduce ? 0 : 320,
    );
  }

  return (
    <>
      {/* Desktop: vertical tabs */}
      <div className="mt-6 hidden gap-6 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label="Featured projects"
          className="flex flex-col gap-3"
        >
          {projects.map((project, i) => {
            const active = i === selected;
            return (
              <button
                key={project.title}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={tabId(i)}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={panelId(i)}
                tabIndex={active ? 0 : -1}
                onClick={() => {
                  setSelected(i);
                  markSeen(setSeenTab, i);
                }}
                onKeyDown={(e) => onTabKeyDown(e, i)}
                className={`group relative flex w-full grow flex-col overflow-hidden rounded-lg border px-5 py-4 text-left transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-accent) motion-reduce:transition-none ${
                  active
                    ? "border-(--color-accent) bg-surface shadow-[0_6px_20px_-12px_rgba(0,0,0,0.35)]"
                    : "border-line bg-transparent hover:border-(--color-muted) hover:bg-surface"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute inset-y-0 left-0 w-1 bg-(--color-accent) transition-opacity duration-200 motion-reduce:transition-none ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                />
                <span
                  className={`font-mono text-xs transition-colors motion-reduce:transition-none ${
                    active ? "text-(--color-accent)" : "text-(--color-muted)"
                  }`}
                >
                  {project.kind}
                </span>
                <span
                  className={`mt-1 font-serif text-lg font-semibold transition-colors motion-reduce:transition-none ${
                    active ? "" : "group-hover:text-(--color-accent)"
                  }`}
                >
                  {project.title}
                </span>
                <span className="mt-1 line-clamp-2 text-sm leading-relaxed text-(--color-muted)">
                  {project.summary}
                </span>
              </button>
            );
          })}
        </div>

        {/* All panels share one grid cell, so the box is as tall as the
            longest project and doesn't resize when switching. */}
        <div className="grid rounded-lg border border-line bg-surface">
          {projects.map((project, i) => {
            const active = i === selected;
            return (
              <div
                key={project.title}
                id={panelId(i)}
                role="tabpanel"
                aria-labelledby={tabId(i)}
                aria-hidden={!active}
                inert={!active}
                tabIndex={active ? 0 : -1}
                className={`col-start-1 row-start-1 flex flex-col gap-5 rounded-lg p-6 transition-[opacity,visibility] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-accent) motion-reduce:transition-none ${
                  active ? "visible opacity-100" : "invisible opacity-0"
                }`}
              >
                <div className={rise(active, 0)}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="inline-block rounded-md bg-(--color-accent-soft) px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
                      {project.kind}
                    </p>
                    <span aria-hidden className="pt-1 font-mono text-xs text-(--color-muted) tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                      <span className="opacity-50"> / </span>
                      {String(projects.length).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-3 font-serif text-2xl font-semibold text-balance">
                    {project.title}
                  </h3>
                </div>
                <div className={rise(active, 1)}>
                  {seenTab.has(i) ? (
                    <ProjectPreview project={project} active={active} />
                  ) : (
                    <PreviewPlaceholder project={project} />
                  )}
                </div>
                <p className={`text-sm leading-relaxed text-(--color-muted) ${rise(active, 2)}`}>
                  {project.description}
                </p>
                <div className={rise(active, 3)}>
                  <TechPills tech={project.tech} />
                </div>
                <div className="mt-auto pt-1">
                  <Actions project={project} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Phones: accordion */}
      <ul className="mt-6 flex flex-col gap-3 md:hidden">
        {projects.map((project, i) => {
          const expanded = open === i;
          return (
            <li
              key={project.title}
              className={`relative overflow-hidden rounded-lg border bg-surface transition-colors duration-200 motion-reduce:transition-none ${
                expanded ? "border-(--color-accent)" : "border-line"
              }`}
            >
              <span
                aria-hidden
                className={`absolute inset-y-0 left-0 w-1 bg-(--color-accent) transition-opacity duration-200 motion-reduce:transition-none ${
                  expanded ? "opacity-100" : "opacity-0"
                }`}
              />
              <h3>
                <button
                  ref={(el) => {
                    headerRefs.current[i] = el;
                  }}
                  id={accId(i)}
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={regionId(i)}
                  onClick={() => toggle(i)}
                  className="flex w-full scroll-mt-4 items-start gap-4 rounded-lg px-5 py-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-accent)"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span
                      className={`font-mono text-xs font-normal ${
                        expanded ? "text-(--color-accent)" : "text-(--color-muted)"
                      }`}
                    >
                      {project.kind}
                    </span>
                    <span className="mt-1 font-serif text-lg font-semibold">
                      {project.title}
                    </span>
                    <span className="mt-1 text-sm font-normal leading-relaxed text-(--color-muted)">
                      {project.summary}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className={`mt-5 shrink-0 font-mono text-sm text-(--color-muted) transition-transform duration-200 motion-reduce:transition-none ${
                      expanded ? "rotate-180 text-(--color-accent)" : ""
                    }`}
                  >
                    ▾
                  </span>
                </button>
              </h3>
              <div
                id={regionId(i)}
                role="region"
                aria-labelledby={accId(i)}
                inert={!expanded}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
                  expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="flex flex-col gap-5 border-t border-line px-5 pt-4 pb-5">
                    {seenAcc.has(i) ? (
                      <ProjectPreview project={project} active={expanded} />
                    ) : (
                      <PreviewPlaceholder project={project} />
                    )}
                    <p className="text-sm leading-relaxed text-(--color-muted)">
                      {project.description}
                    </p>
                    <TechPills tech={project.tech} />
                    <Actions project={project} />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
