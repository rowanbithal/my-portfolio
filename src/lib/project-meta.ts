import type { Project } from "@/data/projects";

/*
  Extra, derived facts about a project (slug, short name, categories, which
  live preview to draw). Derived here rather than stored in
  src/data/projects.ts, so the data file stays a plain list of write-ups.
*/

export type Category = "ai-ml" | "full-stack" | "systems" | "games";

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "ai-ml", label: "AI/ML" },
  { id: "full-stack", label: "Full-stack" },
  { id: "systems", label: "Systems" },
  { id: "games", label: "Games" },
];

export function isCategory(v: unknown): v is Category {
  return CATEGORIES.some((c) => c.id === v);
}

export type PreviewKind = "survive" | "marketroom" | "notespace" | "firewall" | "house-prices";

export function projectSlug(project: Project): string {
  return project.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Categories come from the "kind" cue, plus the tech list for ML. */
export function projectCategories(project: Project): Category[] {
  const kind = project.kind.toLowerCase();
  const tech = project.tech.map((t) => t.toLowerCase());
  const out: Category[] = [];
  if (
    kind.includes("learning") ||
    tech.some((t) => ["pytorch", "machine learning", "scikit-learn", "stable-baselines3"].includes(t))
  )
    out.push("ai-ml");
  if (kind.includes("full-stack")) out.push("full-stack");
  if (kind.includes("systems")) out.push("systems");
  if (kind.startsWith("game")) out.push("games");
  return out;
}

/** Which animated preview a project gets (see src/components/previews). */
export function previewKind(project: Project): PreviewKind | undefined {
  const t = project.title.toLowerCase();
  if (t.includes("survive")) return "survive";
  if (t.includes("marketroom")) return "marketroom";
  if (t.includes("music room")) return "notespace";
  if (t.includes("firewall")) return "firewall";
  if (t.includes("house price")) return "house-prices";
  return undefined;
}

/** A short name for tight spots (graph nodes). */
export function shortTitle(project: Project): string {
  const map: Record<PreviewKind, string> = {
    survive: "Survive.io",
    marketroom: "MarketRoom",
    notespace: "Music Room",
    firewall: "Firewall",
    "house-prices": "House prices",
  };
  const k = previewKind(project);
  return k ? map[k] : project.title;
}

/** Where a project "opens": its demo page if it has one, else its entry on /projects. */
export function projectHref(project: Project): string {
  if (project.live?.startsWith("/")) return project.live;
  return `/projects#${projectSlug(project)}`;
}
