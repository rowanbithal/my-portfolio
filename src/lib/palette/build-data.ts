// Server only: reads the posts from disk (via src/lib/posts.ts).
import { projects, isGame } from "@/data/projects";
import { getAllPosts } from "@/lib/posts";
import { categories } from "@/app/toolbox/tools";
import {
  CONTACT_LEAD,
  EMAIL,
  GITHUB,
  INTRO,
  LINKEDIN,
  NAME,
  NOW,
  ROLE,
  hobbiesSentence,
  plainText,
} from "@/data/about";
import type { PaletteData, PaletteProject } from "./types";

// Built at build time in the root layout (a server component) and passed to
// the client palette. Nothing here is a copy: the About copy, the "Now" lines
// and the contact links come from src/data/about.ts, the skills from the
// toolbox's own list (src/app/toolbox/tools.ts).

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function buildPaletteData(): PaletteData {
  const list: PaletteProject[] = projects.map((p) => {
    const internal = p.live?.startsWith("/projects/") ? p.live : undefined;
    return {
      slug: internal ? internal.split("/").pop()! : slugify(p.title),
      title: p.title,
      kind: p.kind,
      summary: p.summary,
      description: p.description,
      tech: p.tech,
      href: internal ?? "/projects",
      live: p.live,
      repo: p.repo,
      isGame: isGame(p),
    };
  });

  return {
    projects: list,
    posts: getAllPosts().map(({ slug, title, date, summary, kind, href }) => ({ slug, title, date, summary, kind, href })),
    skills: categories.map((c) => ({ category: c.name, items: c.tools.map((t) => t.name) })),
    whoami: [`${NAME}. ${ROLE}.`, plainText(INTRO)],
    about: [plainText(INTRO), `${hobbiesSentence()} ${CONTACT_LEAD} ${EMAIL}.`],
    now: NOW.map((n) => `${n.label.padEnd(10)}${n.text}`),
    links: {
      email: EMAIL,
      github: GITHUB,
      linkedin: LINKEDIN,
      source: "https://github.com/rowanbithal/my-portfolio",
      play: "https://play.bithal.net",
      marketroomDemo: "/demos/marketroom",
      fde: "/fde",
    },
  };
}
