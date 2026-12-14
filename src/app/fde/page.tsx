import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-metadata";
import Link from "next/link";
import { CardAction, Eyebrow } from "@/components/ui";
import { Scrolly } from "@/components/fde/scrolly";
import { SpectrumSlider } from "@/components/fde/spectrum-slider";
import { HeroDiagram } from "@/components/fde/hero-diagram";
import { formatDate, getAllPosts, getPost } from "@/lib/posts";
import {
  ACCENTURE_CITES,
  ACCENTURE_NOTE,
  AI_NATIVE,
  ARGUMENT,
  DISCLAIMER,
  EVIDENCE,
  INTRO,
  SIGNALS,
  SIGNALS_INTRO,
  SOURCES,
  STEPS,
  cite,
  type SourceId,
} from "@/components/fde/copy";

/*
  /fde: an interactive essay on forward-deployed engineering.
  All copy lives in src/components/fde/copy.ts (first-person blocks are
  marked "DRAFT COPY: Rowan to review"); research and sources are in
  docs/research/fde-and-ai-native.md.
*/

export const metadata: Metadata = pageMeta("/fde");

function SectionHeading({ number, title, id }: { number: string; title: string; id: string }) {
  return (
    <div className="border-b border-line pb-2">
      <h2 id={id} className="flex items-baseline gap-3 font-serif text-2xl font-semibold text-balance">
        <span className="font-mono text-sm text-(--color-accent)">{number}</span>
        {title}
      </h2>
    </div>
  );
}

function Cites({ ids }: { ids: SourceId[] }) {
  return (
    <>
      {[...ids].sort((a, b) => cite(a) - cite(b)).map((id, k) => (
        <span key={id}>
          {k > 0 && ", "}
          <a href={`#source-${cite(id)}`} className="text-(--color-accent) hover:underline" title={SOURCES[cite(id) - 1].label}>
            [{cite(id)}]
          </a>
        </span>
      ))}
    </>
  );
}

function GradientOverlay() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
      style={{
        background:
          "radial-gradient(ellipse at 100% 100%, color-mix(in srgb, var(--color-accent) 16%, transparent) 0%, transparent 65%)",
      }}
    />
  );
}

const TOC = [
  { href: "#spectrum", label: "The spectrum" },
  { href: "#why-now", label: "Why now" },
  { href: "#getting-there", label: "How I'm getting there" },
  { href: "#sources", label: "Sources" },
];

// Registry entry for this essay: the date and reading time live in
// src/lib/posts.ts so /blog, the sitemap and this byline agree.
const POST = getPost("fde")!;
const MORE = getAllPosts().filter((p) => p.slug !== POST.slug);

export default function FdePage() {
  return (
    <article className="flex flex-col gap-16 pb-8">
      {/* ── Hero ─────────────────────────────────────────────── */}
      {/* DRAFT COPY: Rowan to review (INTRO in copy.ts)
          Fills the first screen under the header (cancelling main's top
          padding) with the content centred vertically, so chapter 01 only
          appears once you scroll. From lg the argument-in-one-card diagram
          sits on the right. */}
      <header className="-mt-12 flex min-h-[calc(100svh-var(--header-h))] snap-start flex-col justify-center py-12 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-center lg:gap-16">
        <div>
        <Link href="/blog" className="font-mono text-sm text-(--color-muted) hover:text-(--color-accent)">
          ← All writing
        </Link>
        <div className="mt-6">
          <Eyebrow>{INTRO.eyebrow}</Eyebrow>
        </div>
        <h1 className="mt-3 max-w-4xl font-serif text-2xl font-semibold tracking-tight text-balance sm:text-[2.5rem] sm:leading-[1.15]">
          {INTRO.titleStart}{" "}
          <span className="text-(--color-accent)">{INTRO.titleAccent}</span>
        </h1>
        <p className="mt-4 max-w-prose text-lg leading-relaxed text-(--color-muted)">{INTRO.lead}</p>
        <p className="mt-4 font-mono text-xs text-(--color-muted)">
          {POST.kind} · <time dateTime={POST.date}>{formatDate(POST.date)}</time> · {POST.minutes} min read
        </p>
        <p className="mt-1 font-mono text-xs text-(--color-muted)">
          Rowan Bithal · Software Engineer, Accenture · {DISCLAIMER}
        </p>
        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2">
          {TOC.map((t) => (
            <a
              key={t.href}
              href={t.href}
              className="rounded-md border border-line px-3 py-1.5 font-mono text-xs text-(--color-muted) transition-colors hover:border-(--color-accent) hover:text-(--color-accent) motion-reduce:transition-none"
            >
              {t.label}
            </a>
          ))}
        </nav>
        <p className="mt-8 font-mono text-xs text-(--color-muted)">↓ Scroll: the diagram follows the story.</p>
        </div>
        <div className="hidden lg:block">
          <HeroDiagram />
        </div>
      </header>

      {/* ── Scrollytelling ───────────────────────────────────── */}
      <Scrolly />

      {/* ── The spectrum ─────────────────────────────────────── */}
      <section aria-labelledby="spectrum" className="scroll-mt-4">
        <SectionHeading number="06" title="Drag the spectrum" id="spectrum" />
        {/* DRAFT COPY: Rowan to review */}
        <p className="mt-6 max-w-prose leading-relaxed text-(--color-muted)">
          Consulting and product engineering aren&apos;t two jobs, they&apos;re two ends of one
          line. Move along it and watch what each point optimises for. Use the arrow keys, or
          the buttons, if you&apos;d rather not drag.
        </p>
        <div className="mt-6">
          <SpectrumSlider />
        </div>
      </section>

      {/* ── Why now ──────────────────────────────────────────── */}
      <section aria-labelledby="why-now">
        <SectionHeading number="07" title="Why now: agents change the economics" id="why-now" />

        {/* DRAFT COPY: Rowan to review (ARGUMENT) */}
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {ARGUMENT.map((a, i) => (
            <li key={a.n} className="relative rounded-lg border border-line bg-(--color-surface) p-6">
              <p className="font-mono text-xs text-(--color-accent)">
                {a.n}
                {i < ARGUMENT.length - 1 && <span className="text-(--color-muted)"> → {ARGUMENT[i + 1].n}</span>}
              </p>
              <h3 className="mt-1 font-serif text-lg font-semibold">{a.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">{a.body}</p>
            </li>
          ))}
        </ol>

        {/* DRAFT COPY: Rowan to review (AI_NATIVE)
            Two paragraphs of similar length, so on wide screens they sit
            side by side as two columns and end at roughly the same line. */}
        <div className="mt-12">
          <h3 className="font-serif text-xl font-semibold">{AI_NATIVE.title}</h3>
          <div className="mt-3 grid gap-x-12 gap-y-3 lg:grid-cols-2">
            {AI_NATIVE.paragraphs.map((p, i) => (
              <p key={i} className="max-w-prose leading-relaxed text-(--color-muted)">
                {p}
              </p>
            ))}
          </div>
          <p className="mt-3 font-mono text-xs text-(--color-muted)">
            Sources: <Cites ids={AI_NATIVE.cites} />
          </p>
        </div>

        {/* DRAFT COPY: Rowan to review (SIGNALS_INTRO)
            The quotes are one row of equal-height cards (2 × 2 below xl),
            with the citation pinned to each card's foot. */}
        <div className="mt-12">
          <h3 className="font-serif text-xl font-semibold">The signal</h3>
          {/* Intro and the Accenture note side by side on wide screens: both
              short, so neither leaves the other a column of empty space. */}
          <div className="mt-3 grid gap-x-12 gap-y-3 text-sm leading-relaxed text-(--color-muted) lg:grid-cols-2">
            <p className="max-w-prose">{SIGNALS_INTRO}</p>
            {/* DRAFT COPY: Rowan to review (ACCENTURE_NOTE) */}
            <p className="max-w-prose">
              {ACCENTURE_NOTE} <span className="font-mono text-xs"><Cites ids={ACCENTURE_CITES} /></span>
            </p>
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {SIGNALS.map((s) => (
              <li key={s.org} className="flex flex-col rounded-lg border border-line bg-(--color-surface) px-5 py-4">
                <p className="font-mono text-xs text-(--color-accent)">{s.org}</p>
                <blockquote className="mt-1 text-sm leading-relaxed">&ldquo;{s.quote}&rdquo;</blockquote>
                <p className="mt-auto pt-2 font-mono text-xs text-(--color-muted)">
                  <Cites ids={[s.source]} />
                </p>
              </li>
            ))}
          </ul>
        </div>

        <h3 className="mt-12 font-serif text-xl font-semibold">The evidence I can point to</h3>
        {/* DRAFT COPY: Rowan to review (EVIDENCE) */}
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {EVIDENCE.map((e) => {
            const inner = (
              <>
                <GradientOverlay />
                <div className="relative">
                  <p className="font-mono text-xs text-(--color-muted)">{e.kicker}</p>
                  <h4 className="mt-1 font-serif text-lg font-semibold">{e.title}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">{e.body}</p>
                </div>
                <span className="relative mt-4">
                  <CardAction icon={e.external ? "arrow-up-right" : "arrow-right"}>
                    {e.cta}
                    {e.external && <span className="sr-only"> (opens in a new tab)</span>}
                  </CardAction>
                </span>
              </>
            );
            const cls =
              "group relative flex h-full min-h-44 flex-col justify-between overflow-hidden rounded-lg border border-line bg-(--color-surface) p-6 transition-colors hover:border-(--color-accent) motion-reduce:transition-none";
            return (
              <li key={e.title}>
                {e.external ? (
                  <a href={e.href} target="_blank" rel="noopener noreferrer" className={cls}>
                    {inner}
                  </a>
                ) : (
                  <Link href={e.href} className={cls}>
                    {inner}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── How I'm getting there ────────────────────────────── */}
      <section aria-labelledby="getting-there">
        <SectionHeading number="08" title="How I'm getting there" id="getting-there" />
        {/* DRAFT COPY: Rowan to review (STEPS)
            A ruled timeline rather than a row of cards: each step is a full-
            width row (status and title, then the body), so steps with more to
            say just take another line instead of leaving their neighbours
            half empty. The "Next" row is tinted with a dashed border. */}
        <ol className="mt-6 flex flex-col gap-3">
          {STEPS.map((s, i) => {
            const next = s.status === "Next";
            return (
              <li
                key={s.status}
                className={`grid gap-x-8 gap-y-2 rounded-lg border px-6 py-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] ${
                  next
                    ? "border-dashed border-(--color-accent) bg-(--color-accent-soft)"
                    : "border-line bg-(--color-surface)"
                }`}
              >
                <div>
                  <p className="flex items-center gap-2 font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase">
                    <span
                      aria-hidden
                      className={`h-2 w-2 rounded-[1px] ${next ? "border border-dashed border-(--color-accent)" : "bg-(--color-accent)"}`}
                    />
                    {String(i + 1).padStart(2, "0")} · {s.status}
                  </p>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-balance">{s.title}</h3>
                </div>
                <div className="md:pt-6">
                  <p className={`max-w-prose text-sm leading-relaxed ${next ? "text-(--color-ink)" : "text-(--color-muted)"}`}>
                    {s.body}
                  </p>
                  {s.href && (
                    <Link href={s.href} className="mt-3 inline-block font-mono text-xs text-(--color-accent) hover:underline">
                      {s.linkLabel} →
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        {/* DRAFT COPY: Rowan to review */}
        <p className="mt-6 max-w-prose leading-relaxed text-(--color-muted)">
          If you&apos;re working on something like this, or you think I&apos;ve got it wrong,
          I&apos;d like to hear it:{" "}
          <a href="mailto:rowan@bithal.net" className="text-(--color-accent) underline underline-offset-2">
            rowan@bithal.net
          </a>
          .
        </p>
      </section>

      {/* ── Sources ──────────────────────────────────────────── */}
      <section aria-labelledby="sources">
        <SectionHeading number="09" title="Sources" id="sources" />
        <ol className="mt-6 max-w-prose space-y-3">
          {SOURCES.map((s, i) => (
            <li key={s.id} id={`source-${i + 1}`} className="grid scroll-mt-24 grid-cols-[2.5rem_minmax(0,1fr)] text-sm">
              <span className="font-mono text-xs leading-6 text-(--color-accent)">[{i + 1}]</span>
              <span className="leading-relaxed">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-words underline decoration-(--color-line) underline-offset-2 hover:text-(--color-accent) hover:decoration-(--color-accent)"
                >
                  {s.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <span className="block font-mono text-xs text-(--color-muted)">
                  {s.publisher} · {s.date}
                </span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-prose rounded-lg border border-line bg-(--color-panel) px-5 py-4 text-sm text-(--color-muted)">
          <strong className="font-semibold text-(--color-ink)">{DISCLAIMER}</strong> Everything about
          Accenture on this page comes from its public newsroom and partner announcements. The
          diagrams and the spectrum are illustrations of my argument, not data.
        </p>
      </section>

      {/* ── More writing ─────────────────────────────────────── */}
      <footer aria-labelledby="more-writing" className="border-t border-line pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 id="more-writing" className="font-serif text-lg font-semibold">
            More writing
          </h2>
          <Link href="/blog" className="font-mono text-sm text-(--color-muted) hover:text-(--color-accent)">
            ← All writing
          </Link>
        </div>
        <ul className="mt-4 flex flex-col gap-3">
          {MORE.map((p) => (
            <li key={p.slug}>
              <Link href={p.href} className="group flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
                <span className="font-medium transition-colors group-hover:text-(--color-accent) motion-reduce:transition-none">
                  {p.title}
                </span>
                <span className="font-mono text-xs text-(--color-muted)">
                  {p.kind} · <time dateTime={p.date}>{formatDate(p.date)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </footer>
    </article>
  );
}
