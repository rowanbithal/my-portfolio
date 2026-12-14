/*
  The Writing section's articles. Each one is an interactive page built from
  React components, not a static MDX file: the copy and the widgets live
  together in src/components/articles/<slug>/, and this file holds only the
  metadata that lists, link previews, the sitemap and the command palette
  need (so it stays safe to import on the server and the client).

  An article usually lives at /blog/<slug>. One that has its own top-level
  route (the FDE essay, which also keeps its place in the nav) sets `href`
  instead, and /blog/<slug> redirects there.
*/

export type PostMeta = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  /** Short label for lists, e.g. "Essay" or "Build log". */
  kind: string;
  /** Rough reading time in minutes, shown beside the date. */
  minutes: number;
  /** What's inside, shown beside the summary when the article is featured. */
  inside?: string[];
  /** Where the article lives. Defaults to /blog/<slug>. */
  href: string;
  /** True when the article lives at its own route rather than /blog/<slug>. */
  standalone: boolean;
};

type ArticleEntry = Omit<PostMeta, "href" | "standalone"> & { href?: string };

const ARTICLES: ArticleEntry[] = [
  {
    slug: "fde",
    title: "Why forward-deployed engineering",
    date: "2026-12-04",
    summary:
      "Why I'm steering my career towards forward-deployed engineering, and why I think AI agents make it the future of software engineering and tech consulting.",
    kind: "Essay",
    minutes: 9,
    href: "/fde",
    inside: [
      "Five chapters with a diagram that follows the scroll",
      "A spectrum to drag, from consulting to product",
      "Why now: agents change the economics",
      "How I'm getting there",
    ],
  },
  {
    slug: "hello-world",
    title: "Hello, world",
    date: "2026-06-13",
    summary: "Why I built this site, and what I plan to put here.",
    kind: "Note",
    minutes: 3,
  },
  {
    slug: "how-this-site-is-built",
    title: "How this site is built",
    date: "2026-06-10",
    summary: "A short tour of the stack: Next.js App Router, React articles, and a tiny design system.",
    kind: "Build log",
    minutes: 5,
  },
];

function toMeta(a: ArticleEntry): PostMeta {
  return { ...a, href: a.href ?? `/blog/${a.slug}`, standalone: Boolean(a.href) };
}

/** All articles, newest first. */
export function getAllPosts(): PostMeta[] {
  return ARTICLES.map(toMeta).sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** Articles that render under /blog/<slug> (everything without its own route). */
export function getBlogPosts(): PostMeta[] {
  return getAllPosts().filter((p) => !p.standalone);
}

export function getPost(slug: string): PostMeta | null {
  const a = ARTICLES.find((x) => x.slug === slug);
  return a ? toMeta(a) : null;
}

export function formatDate(iso: string): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
