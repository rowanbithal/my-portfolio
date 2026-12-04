// Server only: reads the posts from disk (via src/lib/posts.ts).
import { projects, isGame } from "@/data/projects";
import { getAllPosts } from "@/lib/posts";
import type { PaletteData, PaletteProject } from "./types";

// Built at build time in the root layout (a server component) and passed to
// the client palette. Every sentence here is the site's own copy: the About
// page, the home hero and the footer. Keep them in sync if that copy changes.

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// The toolbox page keeps its list inline (src/app/toolbox/page.tsx); these
// are the same names, without the icons.
const SKILLS = [
  { category: "Languages", items: ["Java", "Python", "TypeScript", "JavaScript", "C"] },
  { category: "Frameworks & Libraries", items: ["Spring Boot", "React", "React Native"] },
  { category: "Cloud & DevOps", items: ["Docker", "Azure", "GitHub Actions"] },
  { category: "Databases & Tools", items: ["PostgreSQL", "Git"] },
  { category: "Apps", items: ["Claude", "Notion", "Figma", "Arc"] },
];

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
    posts: getAllPosts().map(({ slug, title, date, summary }) => ({ slug, title, date, summary })),
    skills: SKILLS,
    whoami: [
      "Rowan Bithal. Software Engineer at Accenture, working in Data & AI for financial services.",
      "First-Class Honours in Computer Science from the University of Birmingham.",
      "I like building things end-to-end, from the backend API to the CI/CD pipeline that ships it.",
    ],
    about: [
      "I'm a Software Engineer at Accenture, working in Data & AI for financial services. I graduated from the University of Birmingham with First-Class Honours in Computer Science. I like building things end-to-end, from the backend API to the CI/CD pipeline that ships it. Most of my work has been in Java, Spring Boot, React, and Azure, though I'll pick up whatever the problem needs.",
      "Outside of code I follow F1, train Muay Thai, and occasionally lose at chess. If you want to talk about a project or opportunity, reach me at rowan@bithal.net.",
    ],
    now: [
      "On my first project at Accenture, in the Data & AI practice, working in financial services.",
      "I'm steering towards forward-deployed engineering.",
    ],
    links: {
      email: "rowan@bithal.net",
      github: "https://github.com/rowanbithal",
      linkedin: "https://linkedin.com/in/rowanbithal",
      source: "https://github.com/rowanbithal/my-portfolio",
      play: "https://play.bithal.net",
      marketroomDemo: "/demos/marketroom",
      fde: "/fde",
    },
  };
}
