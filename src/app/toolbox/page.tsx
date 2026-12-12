import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-metadata";
import { projects } from "@/data/projects";
import { layoutGraph } from "@/components/skills-graph/layout";
import { SkillsExplorer } from "@/components/skills-graph/skills-explorer";
import { categories } from "./tools";

export const metadata: Metadata = pageMeta("/toolbox");

export default function ToolboxPage() {
  // Static radial layout, computed once at build time.
  const layout = layoutGraph(categories, projects);
  return (
    <div className="space-y-8">
      <section>
        <h1 className="font-serif text-3xl font-semibold">Toolbox</h1>
        <p className="mt-3 max-w-prose leading-relaxed text-(--color-muted)">
          Languages, frameworks, and tools I reach for when building things.
          <span className="hidden lg:inline">
            {" "}
            Hover a tool to see which projects it went into.
          </span>
        </p>
      </section>

      <SkillsExplorer categories={categories} layout={layout} />
    </div>
  );
}
