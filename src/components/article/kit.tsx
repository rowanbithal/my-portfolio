import type { ReactNode } from "react";
import Link from "next/link";
import { Eyebrow } from "@/components/ui";
import { formatDate, type PostMeta } from "@/lib/posts";

/*
  Shared building blocks for interactive articles (src/components/articles/).
  Server components only: an article's interactive widgets are its own
  "use client" files, dropped between these. Everything uses the site's
  tokens (docs/STYLE_GUIDE.md), so theme and accent changes recolour it.
*/

/** Back link, eyebrow, title, date and reading time. */
export function ArticleHeader({ post, lead }: { post: PostMeta; lead?: ReactNode }) {
  return (
    <header className="border-b border-line pb-8">
      <Link href="/blog" className="font-mono text-sm text-(--color-muted) hover:text-(--color-accent)">
        ← All writing
      </Link>
      <Eyebrow className="mt-8">{post.kind}</Eyebrow>
      <h1 className="mt-3 max-w-3xl font-serif text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {post.title}
      </h1>
      {lead && <p className="mt-4 max-w-prose text-lg leading-relaxed text-(--color-muted)">{lead}</p>}
      <p className="mt-4 font-mono text-xs text-(--color-muted)">
        {formatDate(post.date)} · {post.minutes} min read
      </p>
    </header>
  );
}

/** Numbered section heading, like the rest of the site. */
export function ArticleSection({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="scroll-mt-24">
      <div className="border-b border-line pb-2">
        <h2 id={id} className="flex items-baseline gap-3 font-serif text-2xl font-semibold text-balance">
          <span className="font-mono text-sm text-(--color-accent)">{number}</span>
          {title}
        </h2>
      </div>
      <div className="mt-6 flex flex-col gap-5">{children}</div>
    </section>
  );
}

/** A paragraph of body copy at reading width. */
export function P({ children }: { children: ReactNode }) {
  return <p className="max-w-prose leading-relaxed">{children}</p>;
}

/** A card that frames an interactive widget, with an optional caption. */
export function Figure({ children, caption }: { children: ReactNode; caption?: ReactNode }) {
  return (
    <figure className="rounded-lg border border-line bg-(--color-surface) p-5 sm:p-6">
      {children}
      {caption && <figcaption className="mt-4 font-mono text-xs text-(--color-muted)">{caption}</figcaption>}
    </figure>
  );
}

/** A quiet aside on the panel band. Body text only (no accent text on panel). */
export function Aside({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <aside className="max-w-prose rounded-lg border border-line bg-(--color-panel) px-5 py-4 text-sm leading-relaxed text-(--color-muted)">
      {title && <strong className="font-semibold text-(--color-ink)">{title} </strong>}
      {children}
    </aside>
  );
}

/** Inline code. */
export function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-sm bg-(--color-panel) px-1 py-0.5 font-mono text-[0.9em]">{children}</code>;
}

/** The page frame: header, then sections spaced like the FDE essay. */
export function ArticleShell({ post, lead, children }: { post: PostMeta; lead?: ReactNode; children: ReactNode }) {
  return (
    <article className="flex flex-col gap-14 pb-8">
      <ArticleHeader post={post} lead={lead} />
      {children}
    </article>
  );
}
