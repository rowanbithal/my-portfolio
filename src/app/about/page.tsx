import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CardAction, Eyebrow, Icon } from "@/components/ui";
import { PixelGrid } from "@/components/pixel-grid";
import { Avatar } from "@/components/about/avatar";
import { CareerTimeline } from "@/components/about/career-timeline";
import type { CareerEntry, NextEntry } from "@/components/about/career-timeline";
import { SkillExplorer } from "@/components/about/skill-explorer";
import type { SkillGroup } from "@/components/about/skill-explorer";
import { PixelIcon } from "@/components/about/pixel-icon";
import type { PixelArt } from "@/components/about/pixel-icon";

export const metadata: Metadata = { title: "About" };

const EMAIL = "rowan@bithal.net";
// Same links as src/components/footer.tsx.
const GITHUB = "https://github.com/rowanbithal";
const LINKEDIN = "https://linkedin.com/in/rowanbithal";

/** Oldest first, so the rail fills forwards in time towards "Next". */
const career: CareerEntry[] = [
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

const next: NextEntry = {
  label: "Next",
  title: "Forward-deployed engineering",
  // DRAFT COPY: Rowan to review
  body: "Where I'm steering my career: building AI agents and shipping them alongside the people who use them.",
  href: "/fde",
  cta: "Read why",
};

/** Every skill here appears in at least one project's `tech` in src/data/projects.ts. */
const skillGroups: SkillGroup[] = [
  { name: "Languages", skills: ["Java", "Python", "TypeScript", "C"] },
  { name: "Frameworks", skills: ["Spring Boot", "React", "React Native", "Node.js"] },
  { name: "Cloud & DevOps", skills: ["Docker", "GitHub Actions", "Azure", "PostgreSQL"] },
  { name: "AI / ML", skills: ["PyTorch", "Stable-Baselines3", "scikit-learn", "OpenAI API"] },
];

const hobbies: { art: PixelArt; kicker: string; title: string }[] = [
  { art: "flag", kicker: "I follow", title: "F1" },
  { art: "glove", kicker: "I train", title: "Muay Thai" },
  { art: "knight", kicker: "I occasionally lose at", title: "Chess" },
];

const askMeAbout = [
  { label: "RL bots", href: "/projects" },
  { label: "Full-stack apps", href: "/projects/marketroom" },
  { label: "CI/CD", href: "/projects/notespace" },
  { label: "AI agents", href: "/fde" },
];

const quickFacts = [
  "Data & AI · Financial services",
  "BSc CS · First-Class",
  "Java · Spring Boot · React",
  "Building AI agents",
];

function SectionHeading({
  number,
  title,
  aside,
}: {
  number: string;
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line pb-2">
      <h2 className="flex items-baseline gap-3 font-serif text-2xl font-semibold">
        <span className="font-mono text-sm text-(--color-accent)">{number}</span>
        {title}
      </h2>
      {aside}
    </div>
  );
}

function ExternalLabel({ children }: { children: ReactNode }) {
  return (
    <>
      {children} <span aria-hidden>↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </>
  );
}

const secondaryBtn =
  "inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line bg-(--color-surface) px-4 py-2 font-mono text-sm transition-colors hover:border-(--color-accent) hover:text-(--color-accent) motion-reduce:transition-none";

export default function AboutPage() {
  return (
    <div className="flex flex-col gap-16">
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-6 pt-4 md:grid-cols-[minmax(0,1fr)_15rem] md:gap-x-12 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Photo over the pixel grid: on phones a small avatar beside the name. */}
        <div className="row-start-1 md:col-start-2 md:row-span-2 md:row-start-1">
          <div className="relative md:aspect-square">
            <PixelGrid cols={10} rows={10} seed={11} className="absolute inset-0 hidden md:grid" />
            <div className="md:absolute md:inset-0 md:flex md:items-center md:justify-center">
              <Avatar className="h-20 w-20 sm:h-24 sm:w-24 md:h-[68%] md:w-[68%] md:shadow-lg md:ring-[6px] md:ring-(--color-bg)" />
            </div>
          </div>
        </div>

        <div className="row-start-1 md:col-start-1">
          <Eyebrow>About me</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight sm:mt-3 sm:text-[2.5rem] sm:leading-[1.15]">
            Rowan Bithal
          </h1>
          <p className="mt-1 font-serif text-base font-semibold sm:text-xl">
            Software Engineer{" "}
            <span className="whitespace-nowrap text-(--color-accent)">at Accenture</span>
          </p>
        </div>

        <div className="col-span-2 md:col-span-1 md:col-start-1 md:row-start-2">
          <p className="max-w-prose text-base leading-relaxed text-(--color-muted) sm:text-lg">
            I work in Data &amp; AI for financial services, after graduating from the{" "}
            <span className="text-(--color-ink)">University of Birmingham</span> with
            First-Class Honours in Computer Science. I like building things
            end-to-end, from the backend API to the CI/CD pipeline that ships it.{" "}
            {/* DRAFT COPY: Rowan to review */}
            Lately I&apos;m building AI agents, and steering towards{" "}
            <Link href="/fde" className="text-(--color-accent) underline underline-offset-2">
              forward-deployed engineering
            </Link>
            .
          </p>

          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Quick facts">
            {quickFacts.map((f) => (
              <li
                key={f}
                className="flex items-center gap-2 rounded-md border border-line bg-(--color-surface) px-2.5 py-1 font-mono text-xs text-(--color-muted)"
              >
                <span aria-hidden className="h-1.5 w-1.5 rounded-[1px] bg-(--color-accent)" />
                {f}
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`mailto:${EMAIL}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-(--color-accent) px-4 py-2 font-mono text-sm text-(--color-on-accent) transition-opacity hover:opacity-90 motion-reduce:transition-none"
            >
              Email me <span aria-hidden>→</span>
            </a>
            <a href={GITHUB} target="_blank" rel="noopener noreferrer" className={secondaryBtn}>
              <ExternalLabel>GitHub</ExternalLabel>
            </a>
            <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className={secondaryBtn}>
              <ExternalLabel>LinkedIn</ExternalLabel>
            </a>
          </div>
        </div>
      </section>

      {/* ── Currently (the page's one panel band) ────────── */}
      <section aria-labelledby="currently" className="rounded-lg border border-line bg-(--color-panel) p-3 sm:p-5">
        <p id="currently" className="mb-4 px-1 text-sm leading-relaxed text-(--color-muted) sm:mb-5">
          <strong className="font-semibold text-(--color-ink)">Currently.</strong>{" "}
          {/* DRAFT COPY: Rowan to review */}
          What I&apos;m doing now, and where I&apos;m heading.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <div className="flex flex-col rounded-lg border border-line bg-surface p-6">
            <Icon name="user" className="mb-3 h-6 w-6 text-(--color-accent)" />
            <p className="font-mono text-xs text-(--color-muted)">Day job</p>
            <h3 className="mt-1 font-serif text-xl font-semibold">Accenture, Data &amp; AI</h3>
            <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">
              Software Engineer on my first project, working in financial services.
            </p>
          </div>
          <div className="flex flex-col rounded-lg border border-line bg-surface p-6">
            <Icon name="wrench" className="mb-3 h-6 w-6 text-(--color-accent)" />
            <p className="font-mono text-xs text-(--color-muted)">On the side</p>
            <h3 className="mt-1 font-serif text-xl font-semibold">Building AI agents</h3>
            <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">
              {/* DRAFT COPY: Rowan to review */}
              Learning what it takes to make an agent genuinely useful, not just a demo.
            </p>
          </div>
          <Link
            href="/fde"
            className="group relative flex flex-col justify-between overflow-hidden rounded-lg border border-line bg-surface p-6 transition-colors hover:border-(--color-accent) motion-reduce:transition-none"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none"
              style={{
                background:
                  "radial-gradient(ellipse at 100% 100%, color-mix(in srgb, var(--color-accent) 16%, transparent) 0%, transparent 65%)",
              }}
            />
            <div className="relative">
              <Icon name="rocket" className="mb-3 h-6 w-6 text-(--color-accent)" />
              <p className="font-mono text-xs text-(--color-muted)">Heading towards</p>
              <h3 className="mt-1 font-serif text-xl font-semibold">Forward-deployed engineering</h3>
              <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">
                {/* DRAFT COPY: Rowan to review */}
                Why I&apos;m steering my career this way, in an essay.
              </p>
            </div>
            <span className="relative mt-4">
              <CardAction>Read the essay</CardAction>
            </span>
          </Link>
        </div>
      </section>

      {/* ── Career ───────────────────────────────────────── */}
      <section aria-labelledby="career-heading">
        <div id="career-heading">
          <SectionHeading number="01" title="Career so far" />
        </div>
        <div className="mt-6">
          <CareerTimeline entries={career} next={next} />
        </div>
      </section>

      {/* ── Skills ───────────────────────────────────────── */}
      <section>
        <SectionHeading
          number="02"
          title="What I work with"
          aside={
            <Link
              href="/toolbox"
              className="font-mono text-xs whitespace-nowrap text-(--color-muted) hover:text-(--color-accent)"
            >
              Full toolbox →
            </Link>
          }
        />
        <div className="mt-6">
          <SkillExplorer groups={skillGroups} />
        </div>
      </section>

      {/* ── Outside of code + ask me about ───────────────── */}
      <section>
        <SectionHeading number="03" title="Outside of code" />
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <ul className="grid grid-cols-3 gap-3 sm:gap-4">
            {hobbies.map((h) => (
              <li
                key={h.title}
                className="group flex flex-col justify-between gap-4 rounded-lg border border-line bg-surface p-4 transition-colors hover:border-(--color-accent) motion-reduce:transition-none sm:p-6"
              >
                <PixelIcon art={h.art} className="w-12 sm:w-16" />
                <div>
                  <p className="font-mono text-[11px] leading-snug text-(--color-muted) sm:text-xs">
                    {h.kicker}
                  </p>
                  <h3 className="mt-1 font-serif text-base font-semibold sm:text-xl">{h.title}</h3>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-col justify-between gap-5 rounded-lg border border-line bg-surface p-6">
            <div>
              <Eyebrow>Ask me about</Eyebrow>
              <ul className="mt-4 flex flex-wrap gap-2">
                {askMeAbout.map((a) => (
                  <li key={a.label}>
                    <Link
                      href={a.href}
                      className="inline-flex min-h-8 items-center gap-1 rounded-md bg-(--color-accent-soft) px-3 py-1 font-mono text-xs text-(--color-accent) outline-offset-2 transition-shadow hover:shadow-[inset_0_0_0_1px_var(--color-accent)] motion-reduce:transition-none"
                    >
                      {a.label} <span aria-hidden>→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-sm leading-relaxed text-(--color-muted)">
              Want to talk about a project or opportunity? Reach me at{" "}
              <a
                href={`mailto:${EMAIL}`}
                className="text-(--color-accent) underline underline-offset-2"
              >
                {EMAIL}
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
