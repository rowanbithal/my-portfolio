import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-metadata";
import { projects } from "@/data/projects";
import { ProjectsExplorer } from "./projects-explorer";

export const metadata: Metadata = pageMeta("/projects");

export default function ProjectsPage() {
  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold tracking-tight">
        Projects
      </h1>
      <p className="mt-3 max-w-prose text-(--color-muted)">
        A few things I&apos;ve built. Each one taught me something I
        couldn&apos;t have learned from a tutorial.
      </p>

      <ProjectsExplorer projects={projects} />
    </div>
  );
}
