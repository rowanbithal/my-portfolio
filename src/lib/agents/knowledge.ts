import { projects } from "@/data/projects";
import { getAllPosts, getPost } from "@/lib/posts";
import type { KnowledgeDoc } from "./search";

/*
 * The corpus behind the Agent Lab's `site.search` tool: every project in
 * src/data/projects.ts, the About page copy, and every blog post.
 *
 * The About page keeps its copy inline in JSX, so ABOUT_COPY mirrors it
 * word for word. `knowledge.test.mjs` fails if a line here drifts from
 * src/app/about/page.tsx, so edit both together.
 */

export const ABOUT_COPY: { title: string; text: string }[] = [
  {
    title: "About Rowan",
    text: "I'm a Software Engineer at Accenture, working in Data & AI for financial services. I graduated from the University of Birmingham with First-Class Honours in Computer Science. I like building things end-to-end, from the backend API to the CI/CD pipeline that ships it. Most of my work has been in Java, Spring Boot, React, and Azure, though I'll pick up whatever the problem needs.",
  },
  {
    title: "What Rowan works with",
    text: "Java, Python, JavaScript and TypeScript on the language side. Spring Boot and React for most projects. Docker and GitHub Actions for deployment, Azure for cloud infrastructure. I'm most comfortable at the intersection of backend systems and developer tooling, CI/CD, containerisation, and getting things into production reliably.",
  },
  {
    title: "Rowan's timeline: Accenture",
    text: "Joined Accenture as a Software Engineer. I'm on my first project in the Data & AI practice, working in financial services.",
  },
  {
    title: "Rowan's timeline: University of Birmingham",
    text: "First-Class Honours - 90% in AI 2, 87% in the Team Project module. Developed NoteSpace for the university's Music Department.",
  },
  {
    title: "Rowan's timeline: DXC Technology",
    text: "Mentored by a Cloud Architect and introduced to public and private cloud infrastructure. Supported the design and implementation of a multi-tier architecture on Azure, focusing on cost optimisation and security practices across VMs and storage.",
  },
  {
    title: "Rowan's timeline: Agilisys",
    text: "Rotated across HR, Finance, Payables, FP&A, and Cloud IT departments. My first real look at how technology runs inside a large organisation, and where I picked up the basics of project management under pressure.",
  },
];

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
