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
        {posts.map((post, i) => {
          const featured = i === 0;
          return (
            <li key={post.slug} className={featured ? "md:col-span-2" : undefined}>
              <Link
                href={post.href}
                className={`group grid h-full gap-6 rounded-lg border border-line bg-(--color-surface) p-6 transition-colors hover:border-(--color-accent) motion-reduce:transition-none ${
                  featured && post.inside ? "md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-10" : ""
                }`}
              >
                <div className="flex flex-col justify-between gap-6">
                  <div>
                    <p className="font-mono text-xs text-(--color-muted)">
                      <span className="text-(--color-accent)">{post.kind}</span> · {formatDate(post.date)} ·{" "}
                      {post.minutes} min
                    </p>
                    <h2 className={`mt-2 font-serif font-semibold text-balance ${featured ? "text-2xl" : "text-xl"}`}>
                      {post.title}
                    </h2>
                    <p className="mt-2 max-w-prose text-sm leading-relaxed text-(--color-muted)">{post.summary}</p>
                  </div>
                  <CardAction icon="arrow-right">Read the article</CardAction>
                </div>
                {featured && post.inside && (
                  // What's inside, so the featured card's right half carries
                  // something rather than empty space.
                  <div className="border-t border-line pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-10">
                    <p className="font-mono text-xs tracking-[0.14em] text-(--color-muted) uppercase">Inside</p>
                    <ol className="mt-3 flex flex-col gap-3">
                      {post.inside.map((item, k) => (
                        <li key={item} className="grid grid-cols-[1.75rem_minmax(0,1fr)] text-sm leading-snug">
                          <span className="font-mono text-xs leading-5 text-(--color-accent)">
                            {String(k + 1).padStart(2, "0")}
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
