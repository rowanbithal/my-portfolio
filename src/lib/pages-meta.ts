import { SITE_DESCRIPTION } from "@/lib/site";

/*
  Title and description for every static page, in one place. Each page's
  metadata, its link-preview image and the sitemap all read from here, so a
  new page needs one entry below plus the two-line opengraph-image.tsx.
  Blog posts take theirs from front matter instead.
*/

export type PageMeta = {
  /** Browser-tab title; omitted for the home page (the site name). */
  title?: string;
  /** Headline on the link-preview image. */
  ogTitle: string;
  /** Small label at the top right of the preview image. */
  eyebrow: string;
  description: string;
  /** Sitemap priority, 0 to 1. */
  priority: number;
};

export const PAGES = {
  "/": {
    ogTitle: "Software engineer building end-to-end, lately with AI agents",
    eyebrow: "Portfolio",
    description: SITE_DESCRIPTION,
    priority: 1,
  },
  "/about": {
    title: "About",
    ogTitle: "About",
    eyebrow: "About",
    description:
      "Software engineer in Data & AI at Accenture with a First-Class Computer Science degree from the University of Birmingham: career, skills and what I'm working towards.",
    priority: 0.8,
  },
  "/projects": {
    title: "Projects",
    ogTitle: "Projects",
    eyebrow: "Projects",
    description:
      "Things I've built across AI/ML, full-stack, systems and games, with write-ups and live demos you can try in the browser.",
    priority: 0.9,
  },
  "/projects/house-prices": {
    title: "London House Price Model",
    ogTitle: "London House Price Model",
    eyebrow: "Project",
    description:
      "A Random Forest trained on HM Land Registry sales, running entirely in your browser.",
    priority: 0.7,
  },
  "/projects/notespace": {
    title: "NoteSpace",
    ogTitle: "NoteSpace",
    eyebrow: "Project",
    description:
      "A live rebuild of the Music Room Booking System: book practice rooms, manage your bookings and see usage stats.",
    priority: 0.7,
  },
  "/projects/firewall": {
    title: "Firewall Configuration Manager",
    ogTitle: "Firewall Configuration Manager",
    eyebrow: "Project",
    description:
      "Interactive, in-browser simulation of a concurrent C firewall rule server: add, check, delete and list rules, and watch a mutex keep shared state consistent.",
    priority: 0.7,
  },
  "/projects/marketroom": {
    title: "MarketRoom",
    ogTitle: "MarketRoom",
    eyebrow: "Project",
    description:
      "A social-first financial intelligence app: personalised market news, portfolio tracking and asset-linked discussion, with AI daily debriefs.",
    priority: 0.7,
  },
  "/lab": {
    title: "Agent Lab",
    ogTitle: "Agent Lab",
    eyebrow: "Lab",
    description:
      "Live, transparent AI-agent demos running against this site's real APIs: the loop, the tool calls, and a human approval before anything is written.",
    priority: 0.8,
  },
  "/fde": {
    title: "Forward-deployed engineering",
    ogTitle: "Forward-deployed engineering",
    eyebrow: "Essay",
    description:
      "Why I'm steering my career towards forward-deployed engineering, and why I think AI agents make it the future of software engineering and tech consulting.",
    priority: 0.7,
  },
  "/toolbox": {
    title: "Toolbox",
    ogTitle: "Toolbox",
    eyebrow: "Toolbox",
    description:
      "The languages, frameworks and tools I reach for, mapped to the projects each one went into.",
    priority: 0.6,
  },
  "/blog": {
    title: "Writing",
    ogTitle: "Writing",
    eyebrow: "Writing",
    description: "Notes on things I'm building, learning and thinking about.",
    priority: 0.8,
  },
} satisfies Record<string, PageMeta>;

export type PagePath = keyof typeof PAGES;
