"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { isGame, type Project } from "@/data/projects";
import { ProjectPreview } from "@/components/previews";
import { useReducedMotion } from "@/components/previews/playback";
import {
  CATEGORIES,
  isCategory,
  projectCategories,
  projectSlug,
  type Category,
} from "@/lib/project-meta";

/*
  /projects, explorable: filter chips by kind (AI/ML, Full-stack, ...), a
  tech filter (click any tech tag), and a list / grid view toggle. The
  state lives in the URL query (?kind=ai-ml&tech=Python&view=grid) so a
  filtered view can be shared or reloaded. When the set or the view
  changes, entries glide to their new places (FLIP), except under reduced
  motion.
*/

type View = "list" | "grid";
type Filters = { kind: Category | "all"; tech: string | null; view: View };

const DEFAULTS: Filters = { kind: "all", tech: null, view: "list" };

function readUrl(techs: Set<string>): Filters {
  const q = new URLSearchParams(window.location.search);
  const kind = q.get("kind");
  const tech = q.get("tech");
  return {
    kind: isCategory(kind) ? kind : "all",
    tech: tech && techs.has(tech) ? tech : null,
    view: q.get("view") === "grid" ? "grid" : "list",
  };
}

function writeUrl(f: Filters) {
  const q = new URLSearchParams(window.location.search);
  const set = (k: string, v: string | null) => (v ? q.set(k, v) : q.delete(k));
  set("kind", f.kind === "all" ? null : f.kind);
  set("tech", f.tech);
  set("view", f.view === "list" ? null : f.view);
  const s = q.toString();
  const url = `${window.location.pathname}${s ? `?${s}` : ""}${window.location.hash}`;
  if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(window.history.state, "", url);
  }
}

function matches(p: Project, f: Filters) {
  if (f.kind !== "all" && !projectCategories(p).includes(f.kind)) return false;
  if (f.tech && !p.tech.includes(f.tech)) return false;
  return true;
}

export function ProjectsExplorer({ projects }: { projects: Project[] }) {
  const [filters, setFilters] = useState<Filters>(DEFAULTS);
  const reduced = useReducedMotion();
  const techs = useRef(new Set(projects.flatMap((p) => p.tech))).current;
  // Until the URL has been read, don't write the defaults over it.
  const [loaded, setLoaded] = useState(false);

  // URL -> state on load (and if the visitor goes back/forward).
  useEffect(() => {
    const load = () => {
      setFilters(readUrl(techs));
      setLoaded(true);
    };
    load();
    window.addEventListener("popstate", load);
    return () => window.removeEventListener("popstate", load);
  }, [techs]);

  // State -> URL.
  useEffect(() => {
    if (loaded) writeUrl(filters);
  }, [filters, loaded]);

  const update = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const shown = projects.filter((p) => matches(p, filters));

  // ── FLIP reordering ──
  const listRef = useRef<HTMLUListElement>(null);
  const items = useRef(new Map<string, HTMLLIElement>());
  const lastRects = useRef(new Map<string, DOMRect>());
  const register = useCallback(
    (slug: string) => (el: HTMLLIElement | null) => {
      if (el) items.current.set(slug, el);
      else items.current.delete(slug);
    },
    [],
  );
  const order = shown.map(projectSlug).join(",");
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const origin = list.getBoundingClientRect();
    const next = new Map<string, DOMRect>();
    for (const [slug, el] of items.current) {
      const r = el.getBoundingClientRect();
      next.set(slug, new DOMRect(r.left - origin.left, r.top - origin.top, r.width, r.height));
    }
    const prev = lastRects.current;
    lastRects.current = next;
    if (reduced || prev.size === 0) return;
    for (const [slug, r] of next) {
      const el = items.current.get(slug)!;
      const before = prev.get(slug);
      if (!before) {
        el.animate(
          [
            { opacity: 0, transform: "translateY(8px) scale(0.98)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)", delay: 80 , fill: "backwards" },
        );
        continue;
      }
      const dx = before.left - r.left;
      const dy = before.top - r.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
        duration: 380,
        easing: "cubic-bezier(.2,.7,.2,1)",
      });
    }
  }, [order, filters.view, reduced]);

  const kindCount = (k: Category | "all") =>
    projects.filter((p) => matches(p, { ...filters, kind: k })).length;

  const grid = filters.view === "grid";

  return (
    <div className="mt-8">
      {/* Controls */}
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-3">
          <p
            id="filter-label"
            className="font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase"
          >
            Filter by kind
          </p>
          <div role="group" aria-labelledby="filter-label" className="flex flex-wrap gap-2">
            {([{ id: "all", label: "All" }, ...CATEGORIES] as const).map((c) => {
              const on = filters.kind === c.id;
              const n = kindCount(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => update({ kind: c.id })}
                  className={`inline-flex min-h-8 items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-xs transition-colors motion-reduce:transition-none ${
                    on
                      ? "border-(--color-accent) bg-(--color-accent-soft) text-(--color-accent)"
                      : "border-line bg-surface text-(--color-ink) hover:border-(--color-accent) hover:text-(--color-accent)"
                  }`}
                >
                  {c.label}
                  <span
                    className={`tabular-nums ${on ? "text-(--color-accent)" : "text-(--color-muted)"}`}
                  >
                    {n}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div role="group" aria-label="View" className="flex shrink-0 self-start rounded-md border border-line bg-surface p-0.5 sm:self-auto">
          {(["list", "grid"] as const).map((v) => {
            const on = filters.view === v;
            return (
              <button
                key={v}
                type="button"
                aria-pressed={on}
                onClick={() => update({ view: v })}
                className={`inline-flex min-h-8 items-center gap-2 rounded-sm px-3 py-1 font-mono text-xs transition-colors motion-reduce:transition-none ${
                  on
                    ? "bg-(--color-accent) text-(--color-on-accent)"
                    : "text-(--color-muted) hover:text-(--color-accent)"
                }`}
              >
                <ViewGlyph view={v} />
                {v === "list" ? "List" : "Grid"}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex min-h-8 flex-wrap items-center gap-3 font-mono text-xs text-(--color-muted)">
        <p aria-live="polite">
          Showing <span className="text-(--color-ink)">{shown.length}</span> of {projects.length}
          {filters.tech && (
            <>
              {" "}
              built with <span className="text-(--color-ink)">{filters.tech}</span>
            </>
          )}
        </p>
        {filters.tech && (
          <button
            type="button"
            onClick={() => update({ tech: null })}
            className="inline-flex items-center gap-1.5 rounded-md bg-(--color-accent) px-2.5 py-1 text-(--color-on-accent) hover:opacity-90"
          >
            {filters.tech}
            <span aria-hidden>×</span>
            <span className="sr-only">(clear tech filter)</span>
          </button>
        )}
        {!filters.tech && (
          <span className="hidden sm:inline">Tip: click a tech tag to filter by it.</span>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-line p-8 text-center">
          <p className="text-sm text-(--color-muted)">No projects match those filters.</p>
          <button
            type="button"
            onClick={() => update({ kind: "all", tech: null })}
            className="mt-3 font-mono text-sm text-(--color-accent) hover:underline"
          >
            Clear filters →
          </button>
        </div>
      ) : null}

      <ul
        ref={listRef}
        className={grid ? "mt-6 grid grid-cols-1 gap-4 md:grid-cols-2" : "mt-6 flex flex-col gap-8"}
      >
        {shown.map((project) => {
          const slug = projectSlug(project);
          return (
            <li
              key={slug}
              id={slug}
              ref={register(slug)}
              className={
                grid
                  ? "flex min-w-0 scroll-mt-[calc(var(--header-h)+1rem)] flex-col gap-4 rounded-lg border border-line bg-surface p-5 transition-colors hover:border-(--color-accent) motion-reduce:transition-none"
                  : "scroll-mt-[calc(var(--header-h)+1rem)] border-b border-(--color-line) pb-8 last:border-0 lg:grid lg:grid-cols-[minmax(0,65ch)_minmax(0,1fr)] lg:gap-x-12"
              }
            >
              {grid && <ProjectPreview project={project} />}
              <div>
                <p className="font-mono text-xs text-(--color-muted)">{project.kind}</p>
                <h2 className="mt-1 font-serif text-xl font-medium">{project.title}</h2>
                <p className="mt-2 max-w-prose text-(--color-muted)">{project.description}</p>
              </div>
              {/* List view: on wide screens the preview, stack and links sit
                  in a column beside the description, which keeps its
                  reading measure. */}
              <div className={grid ? "mt-auto" : "mt-5 lg:mt-0 lg:pt-1"}>
                {!grid && <ProjectPreview project={project} className="mb-4" />}
                <TechFilters
                  tech={project.tech}
                  selected={filters.tech}
                  onPick={(t) => update({ tech: filters.tech === t ? null : t })}
                />
                <ProjectLinks project={project} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TechFilters({
  tech,
  selected,
  onPick,
}: {
  tech: string[];
  selected: string | null;
  onPick: (t: string) => void;
}) {
  return (
    <ul aria-label="Built with" className="flex flex-wrap gap-2">
      {tech.map((t) => {
        const on = selected === t;
        return (
          <li key={t}>
            <button
              type="button"
              aria-pressed={on}
              title={on ? `Show all projects` : `Show projects built with ${t}`}
              onClick={() => onPick(t)}
              className={`rounded-md px-3 py-1 font-mono text-xs transition-colors motion-reduce:transition-none ${
                on
                  ? "bg-(--color-accent) text-(--color-on-accent)"
                  : "bg-(--color-accent-soft) text-(--color-accent) hover:outline hover:outline-1 hover:outline-(--color-accent)"
              }`}
            >
              {t}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ProjectLinks({ project }: { project: Project }) {
  return (
    <div className="mt-4 flex gap-4 font-mono text-sm">
      {project.live &&
        (project.live.startsWith("/") ? (
          <a href={project.live} className="text-(--color-accent) hover:underline">
            Try the demo →
          </a>
        ) : (
          <a
            href={project.live}
            target="_blank"
            rel="noopener noreferrer"
            className="text-(--color-accent) hover:underline"
          >
            {isGame(project) ? "Play the game ↗" : "Live site ↗"}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ))}
      {project.repo && (
        <a
          href={project.repo}
          target="_blank"
          rel="noopener noreferrer"
          className="text-(--color-accent) hover:underline"
        >
          {project.live ? "Source ↗" : "View code ↗"}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </div>
  );
}

/** Tiny pixel glyphs for the view toggle. */
function ViewGlyph({ view }: { view: View }) {
  const cells = [
    [0, 0],
    [5, 0],
    [0, 5],
    [5, 5],
  ];
  return (
    <svg aria-hidden viewBox="0 0 9 9" className="h-3 w-3 fill-current">
      {view === "list"
        ? [0, 3.5, 7].map((y) => (
            <g key={y}>
              <rect x={0} y={y} width={2} height={2} rx={0.3} />
              <rect x={3} y={y} width={6} height={2} rx={0.3} />
            </g>
          ))
        : cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={4} height={4} rx={0.4} />)}
    </svg>
  );
}
