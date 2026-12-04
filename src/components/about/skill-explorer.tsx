"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { projects } from "@/data/projects";
import { Icon } from "@/components/ui";

export type SkillGroup = { name: string; skills: string[] };

/** Where a project's card links: its demo page if it has one here, else /projects. */
const projectHref = (live?: string) => (live && live.startsWith("/") ? live : "/projects");

/*
  "What I work with": skills grouped on the left, the projects on the
  right. Hovering or focusing a skill previews which projects use it
  (from each project's `tech` in src/data/projects.ts); clicking pins it.
  Each skill shows one small pixel per project that uses it.
*/
export function SkillExplorer({ groups }: { groups: SkillGroup[] }) {
  const labelId = useId();
  const [pinned, setPinned] = useState(groups[0]?.skills[0] ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const active = preview ?? pinned;

  const uses = (skill: string) => projects.filter((p) => p.tech.includes(skill));
  const matches = uses(active);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8">
      <div
        className="flex flex-col gap-5"
        onMouseLeave={() => setPreview(null)}
      >
        {groups.map((group) => (
          <div key={group.name}>
            <p className="mb-2.5 font-mono text-xs tracking-[0.14em] text-(--color-muted) uppercase">
              {group.name}
            </p>
            <ul className="flex flex-wrap gap-2">
              {group.skills.map((skill) => {
                const count = uses(skill).length;
                const isPinned = skill === pinned;
                const isActive = skill === active;
                return (
                  <li key={skill}>
                    <button
                      type="button"
                      aria-pressed={isPinned}
                      aria-controls={labelId}
                      onClick={() => setPinned(skill)}
                      onMouseEnter={() => setPreview(skill)}
                      onFocus={() => setPreview(skill)}
                      onBlur={() => setPreview(null)}
                      className={`inline-flex min-h-8 items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-xs transition-colors motion-reduce:transition-none ${
                        isPinned
                          ? "border-(--color-accent) bg-(--color-accent-soft) text-(--color-accent)"
                          : isActive
                            ? "border-(--color-accent) bg-(--color-surface) text-(--color-accent)"
                            : "border-(--color-line) bg-(--color-surface) text-(--color-ink) hover:border-(--color-accent)"
                      }`}
                    >
                      {skill}
                      <span aria-hidden className="flex gap-0.5">
                        {Array.from({ length: count }, (_, i) => (
                          <span key={i} className="h-1.5 w-1.5 rounded-[1px] bg-(--color-accent)" />
                        ))}
                      </span>
                      <span className="sr-only">
                        , used in {count} {count === 1 ? "project" : "projects"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <p className="font-mono text-xs text-(--color-muted)">
          <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 rounded-[1px] bg-(--color-accent) align-middle" />
          = one project. Hover or select a skill to see where I&apos;ve used it.
        </p>
      </div>

      <div className="rounded-lg border border-(--color-line) bg-(--color-surface) p-5 sm:p-6 lg:self-start">
        <p className="inline-block rounded-md bg-(--color-accent-soft) px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
          {active}
        </p>
        <h3 id={labelId} aria-live="polite" className="mt-3 font-serif text-xl font-semibold">
          {matches.length === 0
            ? "Not in a public project yet"
            : `Used in ${matches.length} of ${projects.length} projects`}
        </h3>
        <ul className="mt-4 flex flex-col gap-2">
          {projects.map((p) => {
            const hit = p.tech.includes(active);
            return (
              <li key={p.title}>
                <Link
                  href={projectHref(p.live)}
                  className={`group relative flex items-center justify-between gap-3 overflow-hidden rounded-md border py-2.5 pr-3 pl-4 transition-colors motion-reduce:transition-none ${
                    hit
                      ? "border-(--color-accent)"
                      : "border-(--color-line) hover:border-(--color-muted)"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`absolute inset-y-0 left-0 w-1 transition-colors motion-reduce:transition-none ${
                      hit ? "bg-(--color-accent)" : "bg-transparent"
                    }`}
                  />
                  <span className="min-w-0">
                    <span
                      className={`block text-sm font-semibold transition-colors motion-reduce:transition-none ${
                        hit ? "text-(--color-ink)" : "text-(--color-muted)"
                      }`}
                    >
                      {p.title}
                    </span>
                    <span className="block truncate font-mono text-xs text-(--color-muted)">
                      {p.kind}
                    </span>
                  </span>
                  <span className="flex flex-none items-center gap-2">
                    {hit && (
                      <span aria-hidden className="hidden font-mono text-xs text-(--color-accent) sm:inline">
                        uses {active}
                      </span>
                    )}
                    {hit && <span className="sr-only">(uses {active})</span>}
                    <Icon
                      name="arrow-right"
                      className={`h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none ${
                        hit ? "text-(--color-accent)" : "text-(--color-muted)"
                      }`}
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
