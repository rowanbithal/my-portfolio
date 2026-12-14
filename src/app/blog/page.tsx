import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-metadata";
import Link from "next/link";
import { CardAction, Eyebrow } from "@/components/ui";
import { getAllPosts, formatDate } from "@/lib/posts";

export const metadata: Metadata = pageMeta("/blog");

/*
  Every article is an interactive page (React components, not static MDX):
  see src/lib/posts.ts for the list and src/components/articles/ for the
  articles. The FDE essay lives at /fde and is listed here like the rest.
*/
export default function BlogPage() {
  const posts = getAllPosts();

  return (
    <div>
      <Eyebrow>Writing</Eyebrow>
      <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight">
        Articles you can <span className="text-(--color-accent)">poke at</span>
      </h1>
      <p className="mt-3 max-w-prose text-(--color-muted)">
        Notes on things I&apos;m building, learning, and thinking about. Each one is a small
        interactive page: drag, toggle and try things as you read.
      </p>

      <ul className="mt-10 grid gap-4 md:grid-cols-2">
        {posts.map((post, i) => (
          <li key={post.slug} className={i === 0 ? "md:col-span-2" : undefined}>
            <Link
              href={post.href}
              className="group flex h-full flex-col justify-between gap-6 rounded-lg border border-line bg-(--color-surface) p-6 transition-colors hover:border-(--color-accent) motion-reduce:transition-none"
            >
              <div>
                <p className="font-mono text-xs text-(--color-muted)">
                  <span className="text-(--color-accent)">{post.kind}</span> · {formatDate(post.date)} ·{" "}
                  {post.minutes} min
                </p>
                <h2 className={`mt-2 font-serif font-semibold text-balance ${i === 0 ? "text-2xl" : "text-xl"}`}>
                  {post.title}
                </h2>
                <p className="mt-2 max-w-prose text-sm leading-relaxed text-(--color-muted)">{post.summary}</p>
              </div>
              <CardAction icon="arrow-right">Read the article</CardAction>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
