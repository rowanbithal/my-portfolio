import { projects } from "@/data/projects";
import { getAllPosts, getPost } from "@/lib/posts";
import { aboutKnowledge } from "@/data/about";
import type { KnowledgeDoc } from "./search";

/*
 * The corpus behind the Agent Lab's `site.search` tool: every project in
 * src/data/projects.ts, the About page copy, and every blog post.
 *
 * The About copy comes from src/data/about.ts, the same module the About
 * page renders, so the two can't drift apart.
 */

export const ABOUT_COPY: { title: string; text: string }[] = aboutKnowledge();

/** Strip MDX down to plain prose: drop code fences, markup and link syntax. */
function plain(mdx: string): string {
  return mdx
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/[*_`>]/g, "")
    .replace(/^\s*-\s+/gm, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

let cache: KnowledgeDoc[] | null = null;

export function knowledgeBase(): KnowledgeDoc[] {
  if (cache) return cache;
  const docs: KnowledgeDoc[] = [];

  for (const p of projects) {
    const links: { href: string; label: string }[] = [];
    if (p.live) links.push({ href: p.live, label: p.live.startsWith("/") ? "Try the demo" : "Live site" });
    if (p.repo) links.push({ href: p.repo, label: "Source" });
    docs.push({
      id: `project:${p.title}`,
      source: "project",
      title: p.title,
      href: p.live?.startsWith("/") ? p.live : "/projects",
      links,
      text: `${p.kind}. ${p.summary} ${p.description} Built with ${p.tech.join(", ")}.`,
    });
  }

  ABOUT_COPY.forEach((a, i) =>
    docs.push({ id: `about:${i}`, source: "about", title: a.title, href: "/about", text: a.text }),
  );

  for (const meta of getAllPosts()) {
    const post = getPost(meta.slug);
    if (!post) continue;
    docs.push({
      id: `blog:${meta.slug}`,
      source: "blog",
      title: meta.title,
      href: `/blog/${meta.slug}`,
      text: `${meta.summary}\n${plain(post.content)}`,
    });
  }

  cache = docs;
  return docs;
}
