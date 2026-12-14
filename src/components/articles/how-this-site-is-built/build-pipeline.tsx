"use client";

/*
  "Adding an article", as a clickable pipeline. A tablist of steps (arrow
  keys, Home and End move between them; only the selected step is in the
  tab order), each revealing the file it touches and a short snippet copied
  from that file. Prev / Next buttons walk it in order.
*/
import { useId, useRef, useState, type KeyboardEvent } from "react";

type Step = { title: string; short: string; file: string; body: string; code: string };

const STEPS: Step[] = [
  {
    title: "Registry entry",
    short: "Metadata",
    file: "src/lib/posts.ts",
    body: "One object in a plain array. It holds only what lists need: the Writing page, the sitemap, link previews and the command palette all read from here, so it stays safe to import on the server and the client.",
    code: `{
  slug: "how-this-site-is-built",
  title: "How this site is built",
  date: "2026-06-10",
  summary: "A short tour of the stack: …",
  kind: "Build log",
  minutes: 5,
},`,
  },
  {
    title: "Article component",
    short: "Component",
    file: "src/components/articles/<slug>/article.tsx",
    body: "The copy and its widgets live together in one folder. The article is a server component built from a shared kit; anything interactive is its own small client file dropped in between.",
    code: `export default function HowThisSiteIsBuilt({ post }: { post: PostMeta }) {
  return (
    <ArticleShell post={post} lead={…}>
      <ArticleSection id="stack" number="01" title="The stack">
        <P>…</P>
        <Figure><StackExplorer /></Figure>
      </ArticleSection>
    </ArticleShell>
  );
}`,
  },
  {
    title: "Slug map",
    short: "Wire up",
    file: "src/components/articles/index.tsx",
    body: "One line maps the slug to the component. The registry itself stays free of React, so lists, the sitemap and the palette can import it without pulling in every article.",
    code: `export const ARTICLE_COMPONENTS: Record<string, ComponentType<{ post: PostMeta }>> = {
  "hello-world": HelloWorld,
  "how-this-site-is-built": HowThisSiteIsBuilt,
};`,
  },
  {
    title: "Static params",
    short: "Pre-render",
    file: "src/app/blog/[slug]/page.tsx",
    body: "The dynamic route lists every slug at build time and refuses anything else. Next.js renders each one once, during the build, not per request.",
    code: `export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export const dynamicParams = false;`,
  },
  {
    title: "Static HTML",
    short: "Ship it",
    file: "src/app/blog/[slug]/opengraph-image.tsx",
    body: "The build writes plain HTML for the page. The same registry also gives it a link-preview image, a sitemap entry and a place in the palette, with nothing extra to wire up.",
    code: `// One image per post, rendered at build time alongside the post.
export function generateStaticParams() {
  return getBlogPosts().map((post) => ({ slug: post.slug }));
}`,
  },
];

export function BuildPipeline() {
  const id = useId();
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const step = STEPS[active];

  function go(i: number, focus = false) {
    const next = (i + STEPS.length) % STEPS.length;
    setActive(next);
    if (focus) tabs.current[next]?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const moves: Record<string, number> = {
      ArrowRight: active + 1,
      ArrowDown: active + 1,
      ArrowLeft: active - 1,
      ArrowUp: active - 1,
      Home: 0,
      End: STEPS.length - 1,
    };
    if (e.key in moves) {
      e.preventDefault();
      go(moves[e.key], true);
    }
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Steps for adding an article"
        className="grid grid-cols-1 gap-2 sm:grid-cols-5"
      >
        {STEPS.map((s, i) => {
          const selected = i === active;
          const done = i < active;
          return (
            <button
              key={s.title}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={selected}
              aria-controls={`${id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => go(i)}
              onKeyDown={onKeyDown}
              className={`group flex min-h-11 items-center gap-3 rounded-md border px-3 py-2 text-left transition-colors motion-reduce:transition-none sm:flex-col sm:items-start sm:gap-1.5 ${
                selected
                  ? "border-(--color-accent) bg-(--color-surface)"
                  : "border-line hover:border-(--color-muted)"
              }`}
            >
              <span
                aria-hidden
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] transition-colors motion-reduce:transition-none ${
                  selected
                    ? "border-(--color-accent) bg-(--color-accent) text-(--color-on-accent)"
                    : done
                      ? "border-(--color-accent) text-(--color-accent)"
                      : "border-line text-(--color-muted)"
                }`}
              >
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-[11px] tracking-[0.14em] text-(--color-muted) uppercase">
                  {s.short}
                </span>
                <span className="block text-sm font-semibold">{s.title}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Progress along the pipeline. */}
      <div aria-hidden className="mt-3 h-1 overflow-hidden rounded-sm bg-(--color-faint)">
        <div
          className="h-full origin-left rounded-sm bg-(--color-accent) transition-transform duration-300 motion-reduce:transition-none"
          style={{ transform: `scaleX(${(active + 1) / STEPS.length})` }}
        />
      </div>

      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${active}`}
        className="mt-5"
      >
        <p className="font-mono text-xs text-(--color-muted)">
          Step {active + 1} of {STEPS.length} ·{" "}
          <span className="break-all text-(--color-accent)">{step.file}</span>
        </p>
        <h3 className="mt-2 font-serif text-lg font-semibold">{step.title}</h3>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-(--color-muted)">{step.body}</p>
        <pre
          tabIndex={0}
          aria-label={`Snippet from ${step.file}`}
          className="mt-4 overflow-x-auto rounded-md border border-line bg-(--color-bg) p-4 font-mono text-xs leading-relaxed"
        >
          <code>{step.code}</code>
        </pre>
      </div>

      <div className="mt-4 flex justify-between gap-3">
        <button
          type="button"
          onClick={() => go(active - 1)}
          disabled={active === 0}
          className="min-h-8 rounded-md border border-line px-3 py-1 font-mono text-xs transition-colors hover:border-(--color-accent) hover:text-(--color-accent) disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none"
        >
          ← Back
        </button>
        <button
          type="button"
          onClick={() => go(active === STEPS.length - 1 ? 0 : active + 1)}
          className="min-h-8 rounded-md border border-line px-3 py-1 font-mono text-xs transition-colors hover:border-(--color-accent) hover:text-(--color-accent) motion-reduce:transition-none"
        >
          {active === STEPS.length - 1 ? "Start over ↺" : "Next step →"}
        </button>
      </div>
    </div>
  );
}
