import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-metadata";
import Link from "next/link";
import { projects } from "@/data/projects";
import { FeaturedProjects } from "@/components/featured-projects";
import { getAllPosts, formatDate } from "@/lib/posts";
import { CardAction, Eyebrow, Icon } from "@/components/ui";
import { LivingGrid } from "@/components/grid/living-grid";
import { NowSection } from "@/components/now-section";
import { LabTeaser } from "@/components/lab-teaser";

export const metadata: Metadata = pageMeta("/");

const D = "https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons";

const toolboxPreview = [
  { name: "Java", src: `${D}/java/java-original.svg` },
  { name: "Python", src: `${D}/python/python-original.svg` },
  { name: "TypeScript", src: `${D}/typescript/typescript-original.svg` },
  { name: "React", src: `${D}/react/react-original.svg` },
  { name: "Spring", src: `${D}/spring/spring-original.svg` },
  { name: "Docker", src: `${D}/docker/docker-original.svg` },
];

function GradientOverlay() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      style={{
        background:
          "radial-gradient(ellipse at 100% 100%, color-mix(in srgb, var(--color-accent) 16%, transparent) 0%, transparent 65%)",
      }}
    />
  );
}

function SectionHeading({
  number,
  title,
  href,
  linkLabel = "View all",
}: {
  number: string;
  title: string;
  href: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-baseline justify-between border-b border-line pb-2">
      <h2 className="flex items-baseline gap-3 font-serif text-2xl font-semibold">
        <span className="font-mono text-sm text-(--color-accent)">{number}</span>
        {title}
      </h2>
      <Link
        href={href}
        className="font-mono text-xs text-(--color-muted) hover:text-(--color-accent)"
      >
        {linkLabel} →
      </Link>
    </div>
  );
}

export default function Home() {
  const featured = projects.filter((p) => p.featured);
  const recentPosts = getAllPosts().slice(0, 3);

  return (
    <div className="flex flex-col gap-16">
      {/* Hero: the headline beside the living grid */}
      <section className="pt-4 md:grid md:grid-cols-[minmax(0,1fr)_19rem] md:items-center md:gap-10 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-16">
        <div>
          <Eyebrow>Hi, I am a</Eyebrow>
          <h1 className="mt-3 font-serif text-2xl font-semibold tracking-tight sm:text-[2.5rem] sm:leading-[1.15] lg:text-5xl lg:leading-[1.1]">
            Software Engineer{" "}
            <span className="whitespace-nowrap text-(--color-accent)">at Accenture</span>
          </h1>
          <p className="mt-5 max-w-prose text-lg leading-relaxed text-(--color-muted)">
            working in Data &amp; AI for financial services, where I build{" "}
            <span className="text-(--color-ink)">AI agents</span>. I graduated from the{" "}
            <span className="text-(--color-ink)">University of Birmingham</span>{" "}
            with First-Class Honours in Computer Science, and I build full-stack
            systems and cloud infrastructure.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/projects"
              className="rounded-md bg-(--color-accent) px-4 py-2 font-mono text-sm text-(--color-on-accent) hover:opacity-90"
            >
              See what I&apos;ve built →
            </Link>
            <Link
              href="/about"
              className="rounded-md border border-line px-4 py-2 font-mono text-sm transition-colors hover:border-(--color-accent) hover:text-(--color-accent) motion-reduce:transition-none"
            >
              About me
            </Link>
          </div>
        </div>
        <LivingGrid className="mt-10 md:mt-0" />
      </section>

      {/* Bento navigation grid, on a light panel band */}
      <section className="rounded-lg border border-line bg-(--color-panel) p-3 sm:p-5">
        <p className="mb-4 px-1 text-sm leading-relaxed text-(--color-muted) sm:mb-5">
          <strong className="font-semibold text-(--color-ink)">Have a look around.</strong>{" "}
          Who I am, the tools I use, what I&apos;ve built, what I&apos;m writing and where I&apos;m heading.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {/* About Me — 2 cols wide */}
          <Link
            href="/about"
            className="group relative col-span-1 flex min-h-44 flex-col justify-between overflow-hidden rounded-lg border border-line bg-surface p-6 transition-colors hover:border-(--color-accent) motion-reduce:transition-none sm:col-span-2"
          >
            <GradientOverlay />
            <div>
              <Icon name="user" className="mb-3 h-6 w-6 text-(--color-accent)" />
              <p className="font-mono text-xs text-(--color-muted)">
                Get to know me
              </p>
              <h2 className="mt-1 font-serif text-xl font-semibold">
                About me
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">
                Software Engineer at Accenture in Data &amp; AI, and a Birmingham
                CS graduate with First-Class Honours. I&apos;m most
                at home in backend systems, CI/CD, and cloud infrastructure.
              </p>
            </div>
            <span className="mt-4">
              <CardAction>Read more</CardAction>
            </span>
          </Link>

          {/* Toolbox */}
          <Link
            href="/toolbox"
            className="group relative col-span-1 flex min-h-44 flex-col overflow-hidden rounded-lg border border-line bg-surface p-6 transition-colors hover:border-(--color-accent) motion-reduce:transition-none"
          >
            <GradientOverlay />
            <div>
              <Icon name="wrench" className="mb-3 h-6 w-6 text-(--color-accent)" />
              <p className="font-mono text-xs text-(--color-muted)">
                What I use & Software I am inspired by
              </p>
              <h2 className="mt-1 font-serif text-xl font-semibold">
                Toolbox
              </h2>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {toolboxPreview.map((tool, i) => (
                <div
                  key={tool.name}
                  className="flex flex-col items-center gap-1"
                >
                  <img
                    src={tool.src}
                    alt={tool.name}
                    className="h-8 w-8 transition-transform duration-200 group-hover:scale-110"
                    style={{ transitionDelay: `${i * 40}ms` }}
                  />
                  <span className="font-mono text-[10px] text-(--color-muted)">
                    {tool.name}
                  </span>
                </div>
              ))}
            </div>
          </Link>

          {/* Projects */}
          <Link
            href="/projects"
            className="group relative col-span-1 flex min-h-44 flex-col justify-between overflow-hidden rounded-lg border border-line bg-surface p-6 transition-colors hover:border-(--color-accent) motion-reduce:transition-none"
          >
            <GradientOverlay />
            <div>
              <Icon name="rocket" className="mb-3 h-6 w-6 text-(--color-accent)" />
              <p className="font-mono text-xs text-(--color-muted)">
                What I&apos;ve built
              </p>
              <h2 className="mt-1 font-serif text-xl font-semibold">
                Projects
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">
                Full-stack systems, ML models, and cloud infrastructure.
              </p>
            </div>
            <span className="mt-4">
              <CardAction>View projects</CardAction>
            </span>
          </Link>

          {/* Writings — 2 cols wide */}
          <Link
            href="/blog"
            className="group relative col-span-1 flex min-h-44 flex-col justify-between overflow-hidden rounded-lg border border-line bg-surface p-6 transition-colors hover:border-(--color-accent) motion-reduce:transition-none sm:col-span-2"
          >
            <GradientOverlay />
            <div>
              <Icon name="newspaper" className="mb-3 h-6 w-6 text-(--color-accent)" />
              <p className="font-mono text-xs text-(--color-muted)">
                My thoughts
              </p>
              <h2 className="mt-1 font-serif text-xl font-semibold">
                Writings
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-(--color-muted)">
                Notes on engineering, tools, my personal life, and anything I&apos;m figuring out.
              </p>
            </div>
            <span className="mt-4">
              <CardAction>Read posts</CardAction>
            </span>
          </Link>

          {/* Where I'm heading: a slim full-width strip */}
          <Link
            href="/fde"
            className="group relative col-span-1 flex flex-col gap-3 overflow-hidden rounded-lg border border-line bg-surface px-6 py-5 transition-colors hover:border-(--color-accent) motion-reduce:transition-none sm:col-span-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <GradientOverlay />
            <div className="flex items-center gap-4">
              <Icon name="compass" className="h-6 w-6 shrink-0 text-(--color-accent)" />
              <div>
                <p className="font-mono text-xs text-(--color-muted)">Where I&apos;m heading</p>
                <h2 className="mt-0.5 font-serif text-lg font-semibold">
                  Why forward-deployed engineering
                </h2>
              </div>
            </div>
            <span className="sm:shrink-0">
              <CardAction>Read the essay</CardAction>
            </span>
          </Link>
        </div>
      </section>

      {/* What I'm doing at the moment */}
      <NowSection />

      {/* Featured projects */}
      <section>
        <SectionHeading number="01" title="Selected work" href="/projects" />
        <FeaturedProjects projects={featured} />
      </section>

      {/* Agent Lab: a live trace that plays when scrolled into view */}
      <section>
        <SectionHeading number="02" title="Agent Lab" href="/lab" linkLabel="Open the lab" />
        <div className="mt-6">
          <LabTeaser eyebrow={false} />
        </div>
      </section>

      {/* Recent writing */}
      {recentPosts.length > 0 && (
        <section>
          <SectionHeading number="03" title="Recent writing" href="/blog" />
          <ul className="mt-6 flex flex-col divide-y divide-line">
            {recentPosts.map((post) => (
              <li key={post.slug} className="py-4">
                <Link href={`/blog/${post.slug}`} className="group block">
                  <span className="font-mono text-xs text-muted">
                    {formatDate(post.date)}
                  </span>
                  <h3 className="font-serif text-lg font-medium group-hover:text-accent">
                    {post.title}
                  </h3>
                  <p className="mt-1 max-w-prose text-sm text-muted">{post.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
