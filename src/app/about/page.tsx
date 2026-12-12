import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-metadata";
import Link from "next/link";
import type { ReactNode } from "react";
import { CardAction, Eyebrow, Icon } from "@/components/ui";
import { PixelGrid } from "@/components/pixel-grid";
import { Avatar } from "@/components/about/avatar";
import { CareerTimeline } from "@/components/about/career-timeline";
import { SkillExplorer } from "@/components/about/skill-explorer";
import { PixelIcon } from "@/components/about/pixel-icon";
// All of the page's copy lives in src/data/about.ts, shared with the Agent
// Lab's knowledge base and the command palette.
import {
  ASK_ME_ABOUT,
  CAREER,
  CONTACT_LEAD,
  CURRENTLY,
  EMAIL,
  GITHUB,
  HOBBIES,
  INTRO,
  LINKEDIN,
  NAME,
  NEXT,
  QUICK_FACTS,
  SKILL_GROUPS,
  type Span,
} from "@/data/about";

export const metadata: Metadata = pageMeta("/about");

function Spans({ spans }: { spans: Span[] }) {
  return spans.map((s, i) => {
    if (typeof s === "string") return s;
    if (s.href)
      return (
        <Link key={i} href={s.href} className="text-(--color-accent) underline underline-offset-2">
          {s.text}
        </Link>
      );
    return (
      <span key={i} className="text-(--color-ink)">
        {s.text}
      </span>
    );
  });
}

function SectionHeading({
  number,
  title,
  aside,
}: {
  number: string;
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line pb-2">
      <h2 className="flex items-baseline gap-3 font-serif text-2xl font-semibold">
        <span className="font-mono text-sm text-(--color-accent)">{number}</span>
        {title}
      </h2>
      {aside}
    </div>
  );
}

function ExternalLabel({ children }: { children: ReactNode }) {
  return (
    <>
      {children} <span aria-hidden>↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </>
  );
}

const secondaryBtn =
  "inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line bg-(--color-surface) px-4 py-2 font-mono text-sm transition-colors hover:border-(--color-accent) hover:text-(--color-accent) motion-reduce:transition-none";

export default function AboutPage() {
  return (
    <div className="flex flex-col gap-16">
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-6 pt-4 md:grid-cols-[minmax(0,1fr)_15rem] md:gap-x-12 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Photo over the pixel grid: on phones a small avatar beside the name. */}
        <div className="row-start-1 md:col-start-2 md:row-span-2 md:row-start-1">
          <div className="relative md:aspect-square">
            <PixelGrid cols={10} rows={10} seed={11} className="absolute inset-0 hidden md:grid" />
            <div className="md:absolute md:inset-0 md:flex md:items-center md:justify-center">
              <Avatar className="h-20 w-20 sm:h-24 sm:w-24 md:h-[68%] md:w-[68%] md:shadow-lg md:ring-[6px] md:ring-(--color-bg)" />
            </div>
          </div>
        </div>

        <div className="row-start-1 md:col-start-1">
          <Eyebrow>About me</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:mt-3 sm:text-[2.5rem] sm:leading-[1.15]">
            {NAME}
          </h1>
          <p className="mt-1 font-serif text-base font-semibold sm:text-xl">
            Software Engineer{" "}
            <span className="whitespace-nowrap text-(--color-accent)">at Accenture</span>
          </p>
        </div>

        <div className="col-span-2 md:col-span-1 md:col-start-1 md:row-start-2">
          <p className="max-w-prose text-base leading-relaxed text-(--color-muted) sm:text-lg">
            <Spans spans={INTRO} />
          </p>

          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Quick facts">
            {QUICK_FACTS.map((f) => (
              <li
                key={f}
                className="flex items-center gap-2 rounded-md border border-line bg-(--color-surface) px-2.5 py-1 font-mono text-xs text-(--color-muted)"
              >
                <span aria-hidden className="h-1.5 w-1.5 rounded-[1px] bg-(--color-accent)" />
                {f}
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`mailto:${EMAIL}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-(--color-accent) px-4 py-2 font-mono text-sm text-(--color-on-accent) transition-opacity hover:opacity-90 motion-reduce:transition-none"
            >
              Email me <span aria-hidden>→</span>
            </a>
            <a href={GITHUB} target="_blank" rel="noopener noreferrer" className={secondaryBtn}>
              <ExternalLabel>GitHub</ExternalLabel>
            </a>
            <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className={secondaryBtn}>
              <ExternalLabel>LinkedIn</ExternalLabel>
            </a>
          </div>
        </div>
      </section>

      {/* ── Currently (the page's one panel band) ────────── */}
      <section aria-labelledby="currently" className="rounded-lg border border-line bg-(--color-panel) p-3 sm:p-5">
        <p id="currently" className="mb-4 px-1 text-sm leading-relaxed text-(--color-muted) sm:mb-5">
          <strong className="font-semibold text-(--color-ink)">Currently.</strong>{" "}
          {CURRENTLY.lead}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <div className="flex flex-col rounded-lg border border-line bg-surface p-6">
            <Icon name="user" className="mb-3 h-6 w-6 text-(--color-accent)" />
            <p className="font-mono text-xs text-(--color-muted)">{CURRENTLY.dayJob.kicker}</p>
            <h3 className="mt-1 font-serif text-xl font-semibold">{CURRENTLY.dayJob.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">{CURRENTLY.dayJob.body}</p>
          </div>
          <div className="flex flex-col rounded-lg border border-line bg-surface p-6">
            <Icon name="wrench" className="mb-3 h-6 w-6 text-(--color-accent)" />
            <p className="font-mono text-xs text-(--color-muted)">{CURRENTLY.side.kicker}</p>
            <h3 className="mt-1 font-serif text-xl font-semibold">{CURRENTLY.side.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">{CURRENTLY.side.body}</p>
            <Link
              href="/lab"
              className="mt-auto self-start pt-4 font-mono text-xs text-(--color-accent) hover:underline"
            >
              Try the Agent Lab →
            </Link>
          </div>
          <Link
            href={CURRENTLY.heading.href}
            className="group relative flex flex-col justify-between overflow-hidden rounded-lg border border-line bg-surface p-6 transition-colors hover:border-(--color-accent) motion-reduce:transition-none"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
              style={{
                background:
                  "radial-gradient(ellipse at 100% 100%, color-mix(in srgb, var(--color-accent) 16%, transparent) 0%, transparent 65%)",
              }}
            />
            <div className="relative">
              <Icon name="rocket" className="mb-3 h-6 w-6 text-(--color-accent)" />
              <p className="font-mono text-xs text-(--color-muted)">{CURRENTLY.heading.kicker}</p>
              <h3 className="mt-1 font-serif text-xl font-semibold">{CURRENTLY.heading.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">{CURRENTLY.heading.body}</p>
            </div>
            <span className="relative mt-4">
              <CardAction>{CURRENTLY.heading.cta}</CardAction>
            </span>
          </Link>
        </div>
      </section>

      {/* ── Career ───────────────────────────────────────── */}
      <section aria-labelledby="career-heading">
        <div id="career-heading">
          <SectionHeading number="01" title="Career so far" />
        </div>
        <div className="mt-6">
          <CareerTimeline entries={CAREER} next={NEXT} />
        </div>
      </section>

      {/* ── Skills ───────────────────────────────────────── */}
      <section>
        <SectionHeading
          number="02"
          title="What I work with"
          aside={
            <Link
              href="/toolbox"
              className="font-mono text-xs whitespace-nowrap text-(--color-muted) hover:text-(--color-accent)"
            >
              Full toolbox →
            </Link>
          }
        />
        <div className="mt-6">
          <SkillExplorer groups={SKILL_GROUPS} />
        </div>
      </section>

      {/* ── Outside of code + ask me about ───────────────── */}
      <section>
        <SectionHeading number="03" title="Outside of code" />
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <ul className="grid grid-cols-3 gap-3 sm:gap-4">
            {HOBBIES.map((h) => (
              <li
                key={h.title}
                className="group flex flex-col justify-between gap-4 rounded-lg border border-line bg-surface p-4 transition-colors hover:border-(--color-accent) motion-reduce:transition-none sm:p-6"
              >
                <PixelIcon art={h.art} className="w-12 sm:w-16" />
                <div>
                  <p className="font-mono text-[11px] leading-snug text-(--color-muted) sm:text-xs">
                    {h.kicker}
                  </p>
                  <h3 className="mt-1 font-serif text-base font-semibold sm:text-xl">{h.title}</h3>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-col justify-between gap-5 rounded-lg border border-line bg-surface p-6">
            <div>
              <Eyebrow>Ask me about</Eyebrow>
              <ul className="mt-4 flex flex-wrap gap-2">
                {ASK_ME_ABOUT.map((a) => (
                  <li key={a.label}>
                    <Link
                      href={a.href}
                      className="inline-flex min-h-8 items-center gap-1 rounded-md bg-(--color-accent-soft) px-3 py-1 font-mono text-xs text-(--color-accent) outline-offset-2 transition-shadow hover:shadow-[inset_0_0_0_1px_var(--color-accent)] motion-reduce:transition-none"
                    >
                      {a.label} <span aria-hidden>→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-sm leading-relaxed text-(--color-muted)">
              {CONTACT_LEAD}{" "}
              <a
                href={`mailto:${EMAIL}`}
                className="text-(--color-accent) underline underline-offset-2"
              >
                {EMAIL}
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
