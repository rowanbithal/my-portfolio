// The palette's terminal mode: a tiny shell over the site's own data.
// Pure functions only (no DOM, no React, type-only imports), so the unit
// tests load it straight from Node. The component applies the effects.

import type { PaletteData, PaletteProject } from "./types";

/** A piece of a line: plain text, or a link. */
export type Seg = string | { text: string; href: string; external?: boolean };

export type Line = {
  segs: Seg[];
  tone?: "muted" | "accent" | "error";
};

export type ThemeValue = "light" | "dark" | "system";

export type Effect =
  | { kind: "navigate"; href: string }
  | { kind: "open"; href: string }
  | { kind: "theme"; value: ThemeValue }
  | { kind: "accent"; value: string }
  | { kind: "play" }
  | { kind: "clear" }
  | { kind: "exit" };

export type RunResult = { lines: Line[]; effect?: Effect };

export type TerminalContext = {
  data: PaletteData;
  /** Previous commands, oldest first (not including this one). */
  history: string[];
  /** Current virtual directory, e.g. ["projects", "marketroom"]. */
  cwd: string[];
  accents: readonly string[];
};

export const COMMANDS: { name: string; usage: string; help: string }[] = [
  { name: "help", usage: "help", help: "list commands" },
  { name: "whoami", usage: "whoami", help: "who is Rowan?" },
  { name: "ls", usage: "ls [projects|writing]", help: "list a directory" },
  { name: "cat", usage: "cat about.txt", help: "print a file" },
  { name: "cd", usage: "cd lab|fde|projects/<slug>", help: "go to a page" },
  { name: "open", usage: "open <project>|lab|fde", help: "open a project's demo, a site or a page" },
  { name: "theme", usage: "theme dark|light|system", help: "switch theme" },
  { name: "accent", usage: "accent <name>", help: "set the accent colour" },
  { name: "contact", usage: "contact", help: "how to reach me" },
  { name: "skills", usage: "skills", help: "the toolbox" },
  { name: "now", usage: "now", help: "what I'm doing now" },
  { name: "fde", usage: "fde", help: "where I'm heading" },
  { name: "lab", usage: "lab", help: "the Agent Lab: watch an agent work" },
  { name: "play", usage: "play", help: "a tiny grid game" },
  { name: "sudo", usage: "sudo hire-me", help: "you know you want to" },
  { name: "history", usage: "history", help: "previous commands (↑ recalls)" },
  { name: "clear", usage: "clear", help: "clear the screen" },
  { name: "exit", usage: "exit", help: "back to the palette" },
];

const line = (segs: Seg[] | string, tone?: Line["tone"]): Line => ({
  segs: typeof segs === "string" ? [segs] : segs,
  tone,
});

/** Split on whitespace; quotes are not needed for anything here. */
export function tokenize(input: string): string[] {
  return input.trim().split(/\s+/).filter(Boolean);
}

/** "/" → [], "/projects/marketroom" → ["projects","marketroom"], "/blog/x" → ["writing","x"]. */
export function cwdFromPathname(pathname: string): string[] {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] === "blog") parts[0] = "writing";
  return parts;
}

export function promptFor(cwd: string[]): string {
  return `rowan@bithal:${["~", ...cwd].join("/")}$`;
}

/** Resolve a path argument against the cwd. "blog" is an alias of "writing". */
export function resolvePath(arg: string, cwd: string[]): string[] {
  let parts = arg.startsWith("/") || arg.startsWith("~") ? [] : [...cwd];
  for (const seg of arg.replace(/^~/, "").split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") parts.pop();
    else parts.push(seg);
  }
  parts = parts.map((p, i) => (i === 0 && p === "blog" ? "writing" : p));
  return parts;
}

const TOP_LEVEL = ["projects", "writing", "blog", "toolbox", "about", "about.txt", "lab", "fde"];

/** Top-level pages with no subdirectories. */
const PAGES: Record<string, string> = {
  toolbox: "/toolbox",
  about: "/about",
  lab: "/lab",
  fde: "/fde",
};

/**
 * Like resolvePath, but a path that starts with a top-level name
 * ("projects", "writing", "about.txt"…) and doesn't exist relative to the
 * cwd is taken from ~, so `ls projects` works from anywhere.
 */
export function resolveLoose(arg: string, cwd: string[], data: PaletteData): string[] {
  const rel = resolvePath(arg, cwd);
  if (!cwd.length || routeFor(rel, data) || rel.join("/") === "about.txt") return rel;
  const first = arg.replace(/^\.\//, "").split("/")[0];
  return TOP_LEVEL.includes(first) ? resolvePath(`~/${arg}`, cwd) : rel;
}

function findProject(data: PaletteData, name: string): PaletteProject | undefined {
  const n = name.toLowerCase().replace(/\/$/, "");
  return (
    data.projects.find((p) => p.slug === n) ??
    data.projects.find((p) => p.title.toLowerCase() === n) ??
    data.projects.find((p) => p.slug.startsWith(n) || p.title.toLowerCase().startsWith(n))
  );
}

/** The page a virtual path stands for, or null when there is none. */
export function routeFor(parts: string[], data: PaletteData): string | null {
  const [top, sub, ...rest] = parts;
  if (rest.length) return null;
  if (!top) return "/";
  if (top === "projects") {
    if (!sub) return "/projects";
    const p = data.projects.find((x) => x.slug === sub);
    return p ? p.href : null;
  }
  if (top === "writing") {
    if (!sub) return "/blog";
    return data.posts.some((x) => x.slug === sub) ? `/blog/${sub}` : null;
  }
  if (sub) return null;
  return PAGES[top] ?? null;
}

function ls(parts: string[], data: PaletteData): Line[] | null {
  if (parts.length > 2) return null;
  const [top, sub] = parts;
  if (!top) {
    return [line("about.txt  projects/  writing/  toolbox/  about/  lab/  fde/")];
  }
  if (top === "projects" && !sub) {
    return data.projects.map((p) =>
      line([{ text: `${p.slug}/`, href: p.href }, `  ${p.kind}`]),
    );
  }
  if (top === "projects" && sub) {
    const p = data.projects.find((x) => x.slug === sub);
    if (!p) return null;
    return [line(p.summary), line(p.tech.join("  "), "muted")];
  }
  if (top === "writing" && !sub) {
    if (!data.posts.length) return [line("(empty)", "muted")];
    return data.posts.map((p) => line([{ text: p.slug, href: `/blog/${p.slug}` }, `  ${p.date}`]));
  }
  if (top === "toolbox" && !sub) {
    return data.skills.map((s) => line(`${s.category.toLowerCase().replace(/[^a-z]+/g, "-")}/`));
  }
  if (top === "about" && !sub) return [line("about.txt")];
  if (top === "lab" && !sub) {
    return [
      line([{ text: "index", href: "/lab" }, "  Agent Lab: live agent demos over this site's APIs"]),
      line([{ text: "knowledge", href: "/lab/knowledge" }, "  the search index the agent reads (JSON)"]),
    ];
  }
  if (top === "fde" && !sub) {
    return [line([{ text: "index", href: "/fde" }, "  Why forward-deployed engineering: an essay"])];
  }
  return null;
}

function cat(arg: string, ctx: TerminalContext): Line[] {
  const parts = resolveLoose(arg, ctx.cwd, ctx.data);
  const file = parts.join("/");
  if (file === "about.txt" || file === "about/about.txt") {
    return ctx.data.about.map((p) => line(p));
  }
  if (parts[0] === "projects" && parts.length === 2) {
    const p = ctx.data.projects.find((x) => x.slug === parts[1].replace(/\.txt$/, ""));
    if (p) return [line(p.title, "accent"), line(p.description)];
  }
  if (parts[0] === "writing" && parts.length === 2) {
    const p = ctx.data.posts.find((x) => x.slug === parts[1]);
    if (p) return [line(p.title, "accent"), line(p.summary), line([{ text: "Read it →", href: `/blog/${p.slug}` }])];
  }
  if (routeFor(parts, ctx.data)) return [line(`cat: ${arg}: Is a directory`, "error")];
  return [line(`cat: ${arg}: No such file. Try: cat about.txt`, "error")];
}

function openTarget(href: string): Effect {
  return href.startsWith("/") ? { kind: "navigate", href } : { kind: "open", href };
}

/** Run one command line. */
export function run(input: string, ctx: TerminalContext): RunResult {
  const [rawCmd, ...args] = tokenize(input);
  if (!rawCmd) return { lines: [] };
  const cmd = rawCmd.toLowerCase();
  const arg = args.join(" ");
  const { data } = ctx;

  switch (cmd) {
    case "help":
    case "?": {
      const width = Math.max(...COMMANDS.map((c) => c.usage.length)) + 2;
      return {
        lines: [
          ...COMMANDS.map((c) => line([c.usage.padEnd(width), c.help])),
          line("Tab completes, ↑/↓ walk the history, Esc closes.", "muted"),
        ],
      };
    }

    case "whoami":
      return { lines: data.whoami.map((l, i) => line(l, i === 0 ? undefined : "muted")) };

    case "ls": {
      const parts = arg ? resolveLoose(arg, ctx.cwd, data) : ctx.cwd;
      const out = ls(parts, data);
      return out
        ? { lines: out }
        : { lines: [line(`ls: ${arg || parts.join("/")}: No such directory`, "error")] };
    }

    case "cat":
      if (!arg) return { lines: [line("usage: cat about.txt", "error")] };
      return { lines: cat(arg, ctx) };

    case "cd": {
      const parts = resolveLoose(arg || "~", ctx.cwd, data);
      // Let "cd survive" find projects/survive-io from anywhere.
      let href = routeFor(parts, data);
      let shown = ["~", ...parts].join("/");
      if (!href && parts.length >= 1 && arg && !arg.includes("/")) {
        const p = findProject(data, arg);
        if (p) {
          href = p.href;
          shown = `~/projects/${p.slug}`;
        }
      }
      if (!href) return { lines: [line(`cd: ${arg}: No such directory. Try: ls projects`, "error")] };
      const note =
        parts[0] === "projects" && parts[1] && href === "/projects"
          ? [line("No page of its own: it's listed on /projects.", "muted")]
          : [];
      return { lines: [line(`→ ${shown}`, "muted"), ...note], effect: { kind: "navigate", href } };
    }

    case "open": {
      if (!arg) return { lines: [line("usage: open <project>  (try: ls projects)", "error")] };
      const a = arg.toLowerCase();
      if (a === "github") {
        return { lines: [line([{ text: data.links.github, href: data.links.github, external: true }])], effect: { kind: "open", href: data.links.github } };
      }
      const page = PAGES[a.replace(/\/$/, "")];
      if (page) {
        return { lines: [line(`→ ${page}`, "muted")], effect: { kind: "navigate", href: page } };
      }
      if (a === "source" || a === "repo") {
        return { lines: [line([{ text: data.links.source, href: data.links.source, external: true }])], effect: { kind: "open", href: data.links.source } };
      }
      const p = findProject(data, a.replace(/^projects\//, ""));
      if (!p) return { lines: [line(`open: ${arg}: No such project. Try: ls projects`, "error")] };
      const href = p.live ?? p.repo ?? p.href;
      const external = !href.startsWith("/");
      const verb = p.isGame ? "Launching" : "Opening";
      return {
        lines: [line([`${verb} ${p.title} `, { text: href, href, external }])],
        effect: openTarget(href),
      };
    }

    case "theme": {
      const v = arg.toLowerCase();
      if (v === "light" || v === "dark" || v === "system") {
        return { lines: [line(`Theme set to ${v}.`, "accent")], effect: { kind: "theme", value: v } };
      }
      return { lines: [line("usage: theme dark|light|system", "error")] };
    }

    case "accent": {
      const v = arg.toLowerCase();
      if (ctx.accents.includes(v)) {
        return { lines: [line(`Accent set to ${v}.`, "accent")], effect: { kind: "accent", value: v } };
      }
      return { lines: [line(`usage: accent ${ctx.accents.join("|")}`, "error")] };
    }

    case "contact": {
      const { email, github, linkedin } = data.links;
      return {
        lines: [
          line(["email     ", { text: email, href: `mailto:${email}` }]),
          line(["github    ", { text: github.replace("https://", ""), href: github, external: true }]),
          line(["linkedin  ", { text: linkedin.replace("https://", ""), href: linkedin, external: true }]),
        ],
      };
    }

    case "skills":
      return {
        lines: [
          ...data.skills.map((s) => line([`${s.category.padEnd(24)}`, s.items.join(", ")])),
          line([{ text: "Explore the skills graph → /toolbox", href: "/toolbox" }], "muted"),
        ],
      };

    case "now":
      return {
        lines: [
          ...data.now.map((l) => line(l)),
          line([{ text: "Why forward-deployed engineering → /fde", href: data.links.fde }]),
        ],
      };

    case "fde":
      return {
        lines: [
          line("I'm steering towards forward-deployed engineering."),
          line([{ text: "Read the essay → /fde", href: data.links.fde }]),
          line([{ text: "See it in practice → /lab", href: data.links.lab }], "muted"),
        ],
      };

    case "lab":
      return {
        lines: [
          line("Agent Lab: watch an agent think, call this site's real APIs and ask before it writes."),
          line([{ text: "Open the Agent Lab → /lab", href: data.links.lab }]),
        ],
      };

    case "play":
      return { lines: [line("Starting the grid game. Collect, don't get caught.", "accent")], effect: { kind: "play" } };

    case "sudo": {
      if (arg.toLowerCase() === "hire-me" || arg.toLowerCase() === "hire me") {
        const { email } = data.links;
        return {
          lines: [
            line("[sudo] password for visitor: ********", "muted"),
            line("Permission granted. Excellent judgement.", "accent"),
            line(["Next step: ", { text: `mail ${email}`, href: `mailto:${email}?subject=Let's%20talk` }]),
          ],
        };
      }
      return { lines: [line("visitor is not in the sudoers file. This incident will be reported.", "error")] };
    }

    case "history":
      if (!ctx.history.length) return { lines: [line("(no history yet)", "muted")] };
      return {
        lines: ctx.history.map((h, i) => line(`${String(i + 1).padStart(4)}  ${h}`)),
      };

    case "clear":
      return { lines: [], effect: { kind: "clear" } };

    case "exit":
    case "quit":
      return { lines: [], effect: { kind: "exit" } };

    case "pwd":
      return { lines: [line(["~", ...ctx.cwd].join("/"))] };

    case "echo":
      return { lines: [line(arg)] };

    default: {
      const near = COMMANDS.find((c) => c.name.startsWith(cmd.slice(0, 2)));
      return {
        lines: [
          line(
            `command not found: ${rawCmd}. ${near ? `Did you mean ${near.name}? ` : ""}Type help.`,
            "error",
          ),
        ],
      };
    }
  }
}

// ── Tab completion ──────────────────────────────────────────────────

function argCandidates(cmd: string, ctx: TerminalContext): string[] {
  const { data } = ctx;
  const slugs = data.projects.map((p) => p.slug);
  switch (cmd) {
    case "cd":
      return [
        "~",
        "projects/",
        ...slugs.map((s) => `projects/${s}`),
        "writing/",
        ...data.posts.map((p) => `writing/${p.slug}`),
        "toolbox",
        "about",
        "lab",
        "fde",
        ...(ctx.cwd[0] === "projects" && !ctx.cwd[1] ? slugs : []),
      ];
    case "ls":
      return ["projects/", "writing/", "toolbox/", "lab/", "fde/", ...slugs.map((s) => `projects/${s}`)];
    case "cat":
      return ["about.txt", ...slugs.map((s) => `projects/${s}`), ...data.posts.map((p) => `writing/${p.slug}`)];
    case "open":
      return [...slugs, "lab", "fde", "github", "source"];
    case "theme":
      return ["dark", "light", "system"];
    case "accent":
      return [...ctx.accents];
    case "sudo":
      return ["hire-me"];
    default:
      return [];
  }
}

function commonPrefix(xs: string[]): string {
  if (!xs.length) return "";
  let p = xs[0];
  for (const x of xs) while (!x.startsWith(p)) p = p.slice(0, -1);
  return p;
}

export type Completion = { value: string; options: string[] };

/**
 * Complete the last word. One match: fill it in (plus a space, unless it is
 * a directory ending in "/"). Several: fill in their common prefix and
 * return them as options to show.
 */
export function complete(input: string, ctx: TerminalContext): Completion {
  const lead = input.replace(/^\s+/, "");
  const spaced = /\s/.test(lead);
  if (!spaced) {
    const names = COMMANDS.map((c) => c.name).filter((n) => n.startsWith(lead.toLowerCase()));
    if (names.length === 1) return { value: `${names[0]} `, options: [] };
    const pre = commonPrefix(names);
    return { value: pre.length > lead.length ? pre : input, options: names.length > 1 ? names : [] };
  }
  const cmd = lead.split(/\s+/)[0].toLowerCase();
  const head = input.slice(0, input.lastIndexOf(" ") + 1);
  const partial = input.slice(head.length);
  const matches = argCandidates(cmd, ctx).filter((c) => c.toLowerCase().startsWith(partial.toLowerCase()));
  if (matches.length === 1) {
    const m = matches[0];
    return { value: head + m + (m.endsWith("/") ? "" : " "), options: [] };
  }
  const pre = commonPrefix(matches);
  return {
    value: pre.length > partial.length ? head + pre : input,
    options: matches.length > 1 ? matches : [],
  };
}
