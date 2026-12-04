// The palette's searchable items, built from the server-provided data.
// Each item says what it is (for grouping and the right-hand hint) and what
// selecting it does; the component carries the effects out.

import { ACCENTS } from "@/lib/accent";
import type { PaletteData } from "@/lib/palette/types";

export type PaletteGroup = "Pages" | "Projects" | "Writing" | "Actions" | "Theme" | "Accent";

export const GROUP_ORDER: PaletteGroup[] = ["Pages", "Projects", "Writing", "Actions", "Theme", "Accent"];

export type PaletteAction =
  | { kind: "navigate"; href: string }
  /** A full page load (static demo outside the Next app). */
  | { kind: "assign"; href: string }
  | { kind: "external"; href: string }
  | { kind: "copy"; text: string; message: string }
  | { kind: "theme"; value: "light" | "dark" | "system" }
  | { kind: "accent"; value: string }
  | { kind: "terminal" }
  /** The footer's Survive grid game. */
  | { kind: "play" };

export type PaletteItem = {
  id: string;
  group: PaletteGroup;
  title: string;
  subtitle?: string;
  keywords?: string[];
  /** Short right-hand hint: a path, ↗, a key. */
  hint?: string;
  action: PaletteAction;
};

export function buildItems(data: PaletteData): PaletteItem[] {
  const items: PaletteItem[] = [
    { id: "page:/", group: "Pages", title: "Home", hint: "/", action: { kind: "navigate", href: "/" }, keywords: ["index", "start"] },
    { id: "page:/projects", group: "Pages", title: "Projects", hint: "/projects", action: { kind: "navigate", href: "/projects" }, keywords: ["work", "portfolio"] },
    { id: "page:/toolbox", group: "Pages", title: "Toolbox", hint: "/toolbox", action: { kind: "navigate", href: "/toolbox" }, keywords: ["skills", "tools", "stack"] },
    { id: "page:/blog", group: "Pages", title: "Writing", hint: "/blog", action: { kind: "navigate", href: "/blog" }, keywords: ["blog", "posts"] },
    { id: "page:/about", group: "Pages", title: "About", hint: "/about", action: { kind: "navigate", href: "/about" }, keywords: ["bio", "me", "timeline", "cv"] },
    { id: "page:/lab", group: "Pages", title: "Agent Lab", subtitle: "Watch an agent call this site's real APIs", hint: "/lab", action: { kind: "navigate", href: "/lab" }, keywords: ["ai", "agents", "llm", "tools", "demo", "trace"] },
    { id: "page:/fde", group: "Pages", title: "Why FDE", subtitle: "Forward-deployed engineering, an essay", hint: "/fde", action: { kind: "navigate", href: "/fde" }, keywords: ["forward deployed engineering", "essay", "thesis", "career", "ai native"] },
  ];

  for (const p of data.projects) {
    if (p.href === "/projects") continue; // no page of its own (Survive.io): see Actions
    items.push({
      id: `project:${p.slug}`,
      group: "Projects",
      title: p.title,
      subtitle: `${p.kind} · demo`,
      hint: p.href,
      keywords: [p.slug, p.kind, ...p.tech],
      action: { kind: "navigate", href: p.href },
    });
  }

  for (const post of data.posts) {
    items.push({
      id: `post:${post.slug}`,
      group: "Writing",
      title: post.title,
      subtitle: post.summary,
      hint: post.date,
      keywords: [post.slug, "blog", "post"],
      action: { kind: "navigate", href: `/blog/${post.slug}` },
    });
  }

  const { email, github, source, play, marketroomDemo } = data.links;
  items.push(
    { id: "action:terminal", group: "Actions", title: "Open terminal", subtitle: "A shell for this site", hint: ">", keywords: ["shell", "cli", "console", "bash"], action: { kind: "terminal" } },
    { id: "action:copy-email", group: "Actions", title: "Copy email address", subtitle: email, hint: "copy", keywords: ["contact", "mail", "email"], action: { kind: "copy", text: email, message: `Copied ${email}` } },
    { id: "action:github", group: "Actions", title: "Open GitHub", subtitle: github.replace("https://", ""), hint: "↗", keywords: ["code", "repos"], action: { kind: "external", href: github } },
    { id: "action:skills-graph", group: "Actions", title: "Explore the skills graph", subtitle: "The toolbox as a radial graph", hint: "/toolbox", keywords: ["skills", "tools", "graph", "stack", "toolbox"], action: { kind: "navigate", href: "/toolbox" } },
    { id: "action:grid-game", group: "Actions", title: "Play the grid game", subtitle: "Survive: one pixel, some bots", hint: "↵", keywords: ["game", "easter egg", "survive", "konami", "play", "pixel"], action: { kind: "play" } },
    { id: "action:play", group: "Actions", title: "Play Survive.io", subtitle: play.replace("https://", ""), hint: "↗", keywords: ["game", "io", "survive", "reinforcement learning"], action: { kind: "external", href: play } },
    { id: "action:marketroom-demo", group: "Actions", title: "Open the MarketRoom demo", subtitle: marketroomDemo, hint: "↵", keywords: ["app", "mobile", "demo"], action: { kind: "assign", href: marketroomDemo } },
    { id: "action:source", group: "Actions", title: "View source", subtitle: source.replace("https://", ""), hint: "↗", keywords: ["repo", "github", "code", "this site"], action: { kind: "external", href: source } },
  );

  items.push(
    { id: "theme:light", group: "Theme", title: "Theme: Light", keywords: ["mode", "light"], action: { kind: "theme", value: "light" } },
    { id: "theme:dark", group: "Theme", title: "Theme: Dark", keywords: ["mode", "dark", "night"], action: { kind: "theme", value: "dark" } },
    { id: "theme:system", group: "Theme", title: "Theme: System", keywords: ["mode", "auto", "follow system"], action: { kind: "theme", value: "system" } },
  );

  for (const a of ACCENTS) {
    items.push({
      id: `accent:${a.id}`,
      group: "Accent",
      title: `Accent: ${a.label}`,
      keywords: ["colour", "color", a.id],
      action: { kind: "accent", value: a.id },
    });
  }

  return items;
}
