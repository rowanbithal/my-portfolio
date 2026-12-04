// The About page's copy, in one place. The About page renders it, the Agent
// Lab's knowledge base (src/lib/agents/knowledge.ts) indexes it, and the
// command palette (src/lib/palette/build-data.ts) prints it, so a change here
// reaches all three. Type-only imports only: the unit tests load this file
// straight from Node.

import type { CareerEntry, NextEntry } from "@/components/about/career-timeline";
import type { SkillGroup } from "@/components/about/skill-explorer";
import type { PixelArt } from "@/components/about/pixel-icon";

export const NAME = "Rowan Bithal";
export const ROLE = "Software Engineer at Accenture";
export const EMAIL = "rowan@bithal.net";
// Same links as src/components/footer.tsx.
export const GITHUB = "https://github.com/rowanbithal";
export const LINKEDIN = "https://linkedin.com/in/rowanbithal";

/** A run of text: plain, emphasised (ink colour) or a link. */
export type Span = string | { text: string; em?: true; href?: string };

export function plainText(spans: Span[]): string {
  return spans.map((s) => (typeof s === "string" ? s : s.text)).join("");
}

/** The hero paragraph. */
export const INTRO: Span[] = [
  "I work in Data & AI for financial services, after graduating from the ",
  { text: "University of Birmingham", em: true },
  " with First-Class Honours in Computer Science. I like building things end-to-end, from the backend API to the CI/CD pipeline that ships it. ",
  // DRAFT COPY: Rowan to review
  "Lately I'm building AI agents, and steering towards ",
  { text: "forward-deployed engineering", href: "/fde" },
  ".",
];

export const QUICK_FACTS = [
  "Data & AI · Financial services",
  "BSc CS · First-Class",
  "Java · Spring Boot · React",
  "Building AI agents",
];

/** The "Currently" band. */
export const CURRENTLY = {
  // DRAFT COPY: Rowan to review
  lead: "What I'm doing now, and where I'm heading.",
  dayJob: {
    kicker: "Day job",
    title: "Accenture, Data & AI",
    body: "Software Engineer on my first project, working in financial services.",
  },
  side: {
    kicker: "On the side",
    title: "Building AI agents",
    // DRAFT COPY: Rowan to review
    body: "Learning what it takes to make an agent genuinely useful, not just a demo.",
  },
  heading: {
    kicker: "Heading towards",
    title: "Forward-deployed engineering",
    // DRAFT COPY: Rowan to review
    body: "Why I'm steering my career this way, in an essay.",
    href: "/fde",
    cta: "Read the essay",
  },
};

/** Oldest first, so the rail fills forwards in time towards "Next". */
export const CAREER: CareerEntry[] = [
  {
    period: "Jul 2021",
    title: "Agilisys",
    org: "Internship",
    body: "Rotated across HR, Finance, Payables, FP&A, and Cloud IT departments. My first real look at how technology runs inside a large organisation, and where I picked up the basics of project management under pressure.",
    tags: ["HR", "Finance", "FP&A", "Cloud IT"],
  },
  {
    period: "Sep 2021 – Jun 2023",
    title: "Radnor House Twickenham",
    org: "A-levels",
    body: "A* in Computer Science, A in Maths, A in Physics. This is where I began my passion for problem-solving and developed a broad range of skills through debating, acting as deputy head boy, and through numerous sports and clubs.",
    tags: ["A* Computer Science", "A Maths", "A Physics", "Deputy head boy"],
  },
  {
    period: "Jul 2023",
    title: "DXC Technology",
    org: "Work Experience",
    body: "Mentored by a Cloud Architect and introduced to public and private cloud infrastructure. Supported the design and implementation of a multi-tier architecture on Azure, focusing on cost optimisation and security practices across VMs and storage.",
    tags: ["Azure", "Multi-tier architecture", "Cloud security"],
  },
  {
    period: "Sep 2023 – Jul 2026",
    title: "University of Birmingham",
    org: "BSc. Computer Science",
    body: "First-Class Honours - 90% in AI 2, 87% in the Team Project module. Developed NoteSpace for the university's Music Department.",
    tags: ["First-Class Honours", "90% AI 2", "87% Team Project"],
    link: { href: "/projects/notespace", label: "Try the NoteSpace demo" },
  },
  {
    period: "Oct 2026 – Present",
    title: "Software Engineer",
    org: "Accenture",
    body: "Joined Accenture as a Software Engineer. I'm on my first project in the Data & AI practice, working in financial services.",
    tags: ["Data & AI", "Financial services"],
    current: true,
  },
];

export const NEXT: NextEntry = {
  label: "Next",
  title: "Forward-deployed engineering",
  // DRAFT COPY: Rowan to review
  body: "Where I'm steering my career: building AI agents and shipping them alongside the people who use them.",
  href: "/fde",
  cta: "Read why",
};

/** Every skill here appears in at least one project's `tech` in src/data/projects.ts. */
export const SKILL_GROUPS: SkillGroup[] = [
  { name: "Languages", skills: ["Java", "Python", "TypeScript", "C"] },
  { name: "Frameworks", skills: ["Spring Boot", "React", "React Native", "Node.js"] },
  { name: "Cloud & DevOps", skills: ["Docker", "GitHub Actions", "Azure", "PostgreSQL"] },
  { name: "AI / ML", skills: ["PyTorch", "Stable-Baselines3", "scikit-learn", "OpenAI API"] },
];

export const HOBBIES: { art: PixelArt; kicker: string; title: string }[] = [
  { art: "flag", kicker: "I follow", title: "F1" },
  { art: "glove", kicker: "I train", title: "Muay Thai" },
  { art: "knight", kicker: "I occasionally lose at", title: "Chess" },
];

export const ASK_ME_ABOUT = [
  { label: "RL bots", href: "/projects" },
  { label: "Full-stack apps", href: "/projects/marketroom" },
  { label: "CI/CD", href: "/projects/notespace" },
  { label: "AI agents", href: "/lab" },
];

export const CONTACT_LEAD = "Want to talk about a project or opportunity? Reach me at";

/** The home page's "Now" block. Shown with an "Updated" date. */
export const NOW_UPDATED = "Nov 2026";
// DRAFT COPY: Rowan to review
export const NOW: { label: string; text: string }[] = [
  { label: "Working", text: "Software Engineer at Accenture, on my first project in Data & AI for financial services." },
  { label: "Learning", text: "Building and learning about AI agents: tools, evals, and getting them into production." },
  { label: "Steering", text: "Towards forward-deployed engineering: embedded with clients, shipping AI to production." },
];

/** "I follow F1, train Muay Thai and occasionally lose at Chess." */
export function hobbiesSentence(): string {
  const parts = HOBBIES.map((h, i) => `${i === 0 ? h.kicker : h.kicker.replace(/^I /, "")} ${h.title}`);
  return `Outside of code ${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}.`;
}

/**
 * The About page as plain-text documents, for the Agent Lab's site.search
 * index. Every sentence comes from the constants above.
 */
export function aboutKnowledge(): { title: string; text: string }[] {
  const docs = [
    { title: "About Rowan", text: `${plainText(INTRO)} ${QUICK_FACTS.join(". ")}.` },
    {
      title: "What Rowan is doing now",
      text: [CURRENTLY.dayJob, CURRENTLY.side, CURRENTLY.heading].map((c) => `${c.kicker}: ${c.title}. ${c.body}`).join(" "),
    },
    {
      title: "What Rowan works with",
      text: SKILL_GROUPS.map((g) => `${g.name}: ${g.skills.join(", ")}.`).join(" "),
    },
    ...[...CAREER].reverse().map((c) => ({
      title: `Rowan's timeline: ${c.current ? c.org : c.title}`,
      text: `${c.period}, ${c.title}${c.current ? ` at ${c.org}` : ` (${c.org})`}. ${c.body}`,
    })),
    { title: "Where Rowan is heading", text: `${NEXT.title}. ${NEXT.body}` },
    { title: "Rowan outside of code", text: `${hobbiesSentence()} ${CONTACT_LEAD} ${EMAIL}.` },
  ];
  return docs;
}
