"use client";

import Link from "next/link";
import { useState, type KeyboardEvent, type ReactNode } from "react";
import { projectHref, shortTitle } from "@/lib/project-meta";
import { H, INNER, OUTER, W, type GraphLayout, type ProjectNode, type ToolNode } from "./layout";
import type { ToolCategory } from "./types";

/*
  The toolbox as a skills graph (lg and up) with a grouped-list fallback
  (phones, tablets, and anyone who prefers it via the Graph / List toggle).

  Graph: tools on an outer ring, projects inside, an edge wherever a
  project lists the tool in its tech. Hover or focus a tool to light up its
  projects and edges; hover or focus a project to light up its tools. Click
  a tool to pin it (click again or Escape to unpin). Projects are links.
*/

type Active = { kind: "tool" | "project"; id: string } | null;

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export function SkillsExplorer({
  categories,
  layout,
}: {
  categories: ToolCategory[];
  layout: GraphLayout;
}) {
  const [view, setView] = useState<"graph" | "list">("graph");

  return (
    <div>
      <div className="hidden items-center justify-between gap-4 border-b border-line pb-4 lg:flex">
        <p className="font-mono text-xs text-(--color-muted)">
          {layout.tools.length} tools · {layout.projects.length} projects · {layout.edges.length}{" "}
          links
        </p>
        <div role="group" aria-label="View" className="flex rounded-md border border-line bg-surface p-0.5">
          {(["graph", "list"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`min-h-8 rounded-sm px-3 py-1 font-mono text-xs transition-colors motion-reduce:transition-none ${
                view === v
                  ? "bg-(--color-accent) text-(--color-on-accent)"
                  : "text-(--color-muted) hover:text-(--color-accent)"
              }`}
            >
              {v === "graph" ? "Graph" : "List"}
            </button>
          ))}
        </div>
      </div>

      {view === "graph" && (
        <div className="hidden lg:block">
          <Graph layout={layout} />
        </div>
      )}
      <div className={view === "graph" ? "lg:hidden" : ""}>
        <GroupedLists categories={categories} layout={layout} />
      </div>
    </div>
  );
}

function Graph({ layout }: { layout: GraphLayout }) {
  const [hover, setHover] = useState<Active>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const active: Active = hover ?? (pinned ? { kind: "tool", id: pinned } : null);

  const toolById = new Map(layout.tools.map((t) => [t.id, t]));
  const projectById = new Map(layout.projects.map((p) => [p.id, p]));

  let litTools = new Set<string>();
  let litProjects = new Set<string>();
  if (active?.kind === "tool") {
    litTools = new Set([active.id]);
    litProjects = new Set(toolById.get(active.id)?.projects ?? []);
  } else if (active?.kind === "project") {
    litProjects = new Set([active.id]);
    litTools = new Set(projectById.get(active.id)?.tools ?? []);
  }
  const edgeLit = (tool: string, project: string) =>
    active !== null &&
    (active.kind === "tool" ? active.id === tool : active.id === project);
  const dim = active !== null;

  const onToolKey = (e: KeyboardEvent, id: string) => {
    if (e.key === "Escape" && pinned === id) setPinned(null);
  };

  return (
    <div className="pt-6">
      <div
        className="relative w-full select-none"
        style={{ aspectRatio: `${W} / ${H}` }}
        onPointerLeave={() => setHover(null)}
      >
        <style href="skills-graph-keyframes" precedence="default">{`
@keyframes sg-flow { to { stroke-dashoffset: -9 } }
`}</style>
        {/* Backdrop: a faint pixel ring, then the edges. */}
        <svg
          aria-hidden
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
        >
          <ellipse
            cx={W / 2}
            cy={H / 2}
            rx={OUTER.rx}
            ry={OUTER.ry}
            fill="none"
            strokeWidth={1}
            strokeDasharray="2 6"
            vectorEffect="non-scaling-stroke"
            className="stroke-(--color-line)"
          />
          <ellipse
            cx={W / 2}
            cy={H / 2}
            rx={INNER.rx}
            ry={INNER.ry}
            fill="none"
            strokeWidth={1}
            strokeDasharray="2 6"
            vectorEffect="non-scaling-stroke"
            className="stroke-(--color-line)"
          />
          {layout.edges.map((e) => {
            const lit = edgeLit(e.tool, e.project);
            return (
              <g key={e.id}>
                <path
                  d={e.d}
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={1.25}
                  className={`stroke-(--color-muted) transition-opacity duration-200 motion-reduce:transition-none ${
                    lit ? "opacity-0" : dim ? "opacity-10" : "opacity-50"
                  }`}
                />
                {lit && (
                  // Marching pixels from the tool to the project.
                  <path
                    d={e.d}
                    fill="none"
                    data-edge={e.id}
                    strokeWidth={2.5}
                    strokeDasharray="5 4"
                    className="stroke-(--color-accent) motion-safe:animate-[sg-flow_0.6s_linear_infinite]"
                  />
                )}
              </g>
            );
          })}
        </svg>

        {layout.projects.map((p) => (
          <ProjectNodeLink
            key={p.id}
            node={p}
            lit={litProjects.has(p.id)}
            dim={dim && !litProjects.has(p.id)}
            onEnter={() => setHover({ kind: "project", id: p.id })}
            onLeave={() => setHover(null)}
          />
        ))}
        {layout.tools.map((t) => (
          <ToolNodeButton
            key={t.id}
            node={t}
            projectNames={t.projects.map((s) => shortTitle(projectById.get(s)!.project))}
            lit={litTools.has(t.id)}
            dim={dim && !litTools.has(t.id)}
            pinned={pinned === t.id}
            onEnter={() => setHover({ kind: "tool", id: t.id })}
            onLeave={() => setHover(null)}
            onToggle={() => setPinned((p) => (p === t.id ? null : t.id))}
            onKeyDown={(e) => onToolKey(e, t.id)}
          />
        ))}
      </div>
      <Readout active={active} toolById={toolById} projectById={projectById} />
    </div>
  );
}

function ToolNodeButton({
  node,
  projectNames,
  lit,
  dim,
  pinned,
  onEnter,
  onLeave,
  onToggle,
  onKeyDown,
}: {
  node: ToolNode;
  projectNames: string[];
  lit: boolean;
  dim: boolean;
  pinned: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onToggle: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
}) {
  const used = projectNames.length
    ? `used in ${projectNames.join(", ")}`
    : "an everyday tool, not in a listed project";
  return (
    <button
      type="button"
      data-tool={node.id}
      data-lit={lit}
      aria-pressed={pinned}
      aria-label={`${node.name}: ${used}`}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      onClick={onToggle}
      onKeyDown={onKeyDown}
      className="group absolute flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5 rounded-md p-1"
      style={{ left: pct(node.x, W), top: pct(node.y, H) }}
    >
      <span
        className={`relative flex h-12 w-12 items-center justify-center rounded-lg border bg-surface transition duration-200 motion-reduce:transition-none ${
          lit
            ? "scale-110 border-(--color-accent) shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-accent)_18%,transparent)]"
            : "border-line group-hover:border-(--color-accent)"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={node.icon}
          alt=""
          className={`h-7 w-7 transition-opacity duration-200 motion-reduce:transition-none ${dim ? "opacity-25 grayscale" : ""}${node.invert ? " dark:invert" : ""}`}
          draggable={false}
        />
        {pinned && (
          <span aria-hidden className="absolute -top-1 -right-1 h-2 w-2 rounded-[1px] bg-(--color-accent)" />
        )}
        {node.projects.length > 0 && (
          <span
            aria-hidden
            className={`absolute -right-1.5 -bottom-1.5 min-w-4 rounded-sm px-1 font-mono text-[9px] leading-4 tabular-nums ${
              lit
                ? "bg-(--color-accent) text-(--color-on-accent)"
                : "border border-line bg-surface text-(--color-muted)"
            }`}
          >
            {node.projects.length}
          </span>
        )}
      </span>
      <span
        className={`text-center font-mono text-[11px] leading-tight transition duration-200 motion-reduce:transition-none ${
          lit ? "text-(--color-accent)" : "text-(--color-muted)"
        } ${dim ? "opacity-45" : ""}`}
      >
        {node.name}
      </span>
    </button>
  );
}

function ProjectNodeLink({
  node,
  lit,
  dim,
  onEnter,
  onLeave,
}: {
  node: ProjectNode;
  lit: boolean;
  dim: boolean;
  onEnter: () => void;
  onLeave: () => void;
}) {
  return (
    <Link
      href={projectHref(node.project)}
      data-project={node.id}
      data-lit={lit}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      className={`group absolute flex w-40 -translate-x-1/2 -translate-y-1/2 flex-col rounded-lg border px-3 py-2 transition duration-200 motion-reduce:transition-none ${
        lit
          ? "z-10 border-(--color-accent) bg-surface shadow-[0_8px_24px_-14px_rgba(0,0,0,0.45)]"
          : "border-line bg-surface"
      } ${dim ? "[&>span:not([aria-hidden])]:opacity-40" : ""}`}
      style={{ left: pct(node.x, W), top: pct(node.y, H) }}
    >
      <span
        aria-hidden
        className={`absolute inset-y-0 left-0 w-1 rounded-l-lg bg-(--color-accent) transition-opacity duration-200 motion-reduce:transition-none ${
          lit ? "opacity-100" : "opacity-0"
        }`}
      />
      <span className="truncate font-mono text-[10px] text-(--color-muted)">
        {node.project.kind}
      </span>
      <span
        className={`flex items-center justify-between gap-2 font-serif text-sm font-semibold ${
          lit ? "text-(--color-accent)" : "group-hover:text-(--color-accent)"
        }`}
      >
        {shortTitle(node.project)}
        <span aria-hidden className="font-mono text-xs transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none">
          →
        </span>
      </span>
    </Link>
  );
}

function Readout({
  active,
  toolById,
  projectById,
}: {
  active: Active;
  toolById: Map<string, ToolNode>;
  projectById: Map<string, ProjectNode>;
}) {
  let body: ReactNode = (
    <>
      <span className="text-(--color-ink)">Hover or focus a tool</span> to trace it to the
      projects that use it. Click a tool to pin it; click a project to open it.
    </>
  );
  if (active?.kind === "tool") {
    const t = toolById.get(active.id)!;
    const names = t.projects.map((s) => shortTitle(projectById.get(s)!.project));
    body = names.length ? (
      <>
        <span className="text-(--color-accent)">{t.name}</span> · {t.category} → used in{" "}
        {names.length}{" "}
        {names.length === 1 ? "project" : "projects"}:{" "}
        <span className="text-(--color-ink)">{names.join(", ")}</span>
      </>
    ) : (
      <>
        <span className="text-(--color-accent)">{t.name}</span> · {t.category}. An everyday tool,
        not part of a listed project&apos;s stack.
      </>
    );
  } else if (active?.kind === "project") {
    const p = projectById.get(active.id)!;
    const inBox = p.tools.map((id) => toolById.get(id)!.name);
    const rest = p.project.tech.filter((t) => !inBox.includes(t));
    body = (
      <>
        <span className="text-(--color-accent)">{shortTitle(p.project)}</span> ←{" "}
        <span className="text-(--color-ink)">{inBox.join(", ") || "none of the above"}</span>
        {rest.length > 0 && <> · also {rest.join(", ")}</>}
      </>
    );
  }
  return (
    <p
      aria-live="polite"
      className="mt-4 flex min-h-12 items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 font-mono text-xs leading-relaxed text-(--color-muted)"
    >
      <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-[1px] bg-(--color-accent)" />
      <span>{body}</span>
    </p>
  );
}

/** The same data as lists: tools by category (with where they're used), then projects with their tools. */
function GroupedLists({ categories, layout }: { categories: ToolCategory[]; layout: GraphLayout }) {
  const toolByName = new Map(layout.tools.map((t) => [t.name, t]));
  const projectById = new Map(layout.projects.map((p) => [p.id, p]));
  return (
    <div className="space-y-12 pt-6">
      <div className="space-y-10">
        {categories.map((category) => (
          <section key={category.name}>
            <h2 className="mb-4 font-mono text-xs uppercase tracking-wider text-(--color-muted)">
              {category.name}
            </h2>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {category.tools.map((tool) => {
                const node = toolByName.get(tool.name);
                const used = node?.projects.map((s) => projectById.get(s)!) ?? [];
                return (
                  <li
                    key={tool.name}
                    className="group flex items-start gap-3 rounded-lg border border-line bg-surface p-3 transition-colors hover:border-(--color-accent) motion-reduce:transition-none"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tool.icon}
                      alt=""
                      className={`mt-0.5 h-9 w-9 shrink-0 transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none${tool.invert ? " dark:invert" : ""}`}
                    />
                    <div className="min-w-0">
                      <h3 className="font-mono text-sm text-(--color-ink)">{tool.name}</h3>
                      {used.length > 0 ? (
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-(--color-muted)">
                          <span>Used in</span>
                          {used.map((p) => (
                            <Link
                              key={p.id}
                              href={projectHref(p.project)}
                              className="text-(--color-accent) hover:underline"
                            >
                              {shortTitle(p.project)}
                            </Link>
                          ))}
                        </p>
                      ) : (
                        <p className="mt-1 font-mono text-xs text-(--color-muted)">Everyday tool</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <section>
        <h2 className="mb-4 font-mono text-xs uppercase tracking-wider text-(--color-muted)">
          By project
        </h2>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {layout.projects.map((p) => {
            const inBox = p.tools.map((id) => layout.tools.find((t) => t.id === id)!);
            const rest = p.project.tech.filter((t) => !inBox.some((x) => x.name === t));
            return (
              <li key={p.id} className="rounded-lg border border-line bg-surface p-4">
                <p className="font-mono text-xs text-(--color-muted)">{p.project.kind}</p>
                <Link
                  href={projectHref(p.project)}
                  className="mt-1 inline-block font-serif text-base font-semibold hover:text-(--color-accent)"
                >
                  {p.project.title} <span aria-hidden className="font-mono text-sm text-(--color-accent)">→</span>
                </Link>
                <ul aria-label={`Tools used in ${p.project.title}`} className="mt-3 flex flex-wrap gap-2">
                  {inBox.map((t) => (
                    <li
                      key={t.id}
                      className="inline-flex items-center gap-1.5 rounded-md bg-(--color-accent-soft) px-2.5 py-1 font-mono text-xs text-(--color-accent)"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={t.icon} alt="" className={`h-3.5 w-3.5${t.invert ? " dark:invert" : ""}`} />
                      {t.name}
                    </li>
                  ))}
                  {rest.map((t) => (
                    <li
                      key={t}
                      className="rounded-md border border-line px-2.5 py-1 font-mono text-xs text-(--color-muted)"
                    >
                      {t}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
