// Run with:
//   node --experimental-strip-types --test src/lib/palette/palette.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { fuzzyMatch, fuzzyFilter } from "./fuzzy.ts";
import {
  complete,
  cwdFromPathname,
  promptFor,
  resolvePath,
  routeFor,
  run,
  tokenize,
} from "./terminal.ts";

// ── Fuzzy matcher ───────────────────────────────────────────────────

test("fuzzyMatch: empty query matches with score 0", () => {
  assert.deepEqual(fuzzyMatch("", "Projects"), { score: 0, indices: [] });
});

test("fuzzyMatch: subsequence required, case-insensitive", () => {
  assert.ok(fuzzyMatch("prj", "Projects"));
  assert.ok(fuzzyMatch("PROJ", "projects"));
  assert.equal(fuzzyMatch("xyz", "Projects"), null);
  assert.equal(fuzzyMatch("stcejorp", "Projects"), null);
});

test("fuzzyMatch: returns matched indices", () => {
  assert.deepEqual(fuzzyMatch("proj", "Projects").indices, [0, 1, 2, 3]);
  assert.deepEqual(fuzzyMatch("mr", "MarketRoom").indices, [0, 6]);
});

test("fuzzyMatch: spaces in the query are ignored", () => {
  assert.ok(fuzzyMatch("market room", "MarketRoom"));
});

test("fuzzyMatch: prefix beats a later substring, word start beats mid-word", () => {
  const prefix = fuzzyMatch("pro", "Projects").score;
  const later = fuzzyMatch("pro", "Open GitHub profile").score;
  assert.ok(prefix > later);
  const wordStart = fuzzyMatch("dark", "Theme: Dark").score;
  const midWord = fuzzyMatch("ark", "Theme: Dark").score;
  assert.ok(wordStart > midWord);
});

test("fuzzyMatch: word-start initials beat scattered letters", () => {
  const initials = fuzzyMatch("hpm", "House Price Model").score;
  const scattered = fuzzyMatch("hpm", "the sharp mouse").score;
  assert.ok(initials > scattered);
});

test("fuzzyMatch: falls back when a word-start choice would starve the rest", () => {
  // "ab" in "a-xb": the only "b" comes after the first "a".
  assert.deepEqual(fuzzyMatch("ab", "xa-b").indices, [1, 3]);
});

test("fuzzyFilter: ranks, drops misses and searches keywords", () => {
  const items = [
    { title: "House Price Prediction Model" },
    { title: "Projects", keywords: ["work"] },
    { title: "Toolbox", keywords: ["skills"] },
  ];
  const r = fuzzyFilter(items, "proj");
  assert.equal(r[0].item.title, "Projects");
  assert.equal(r.length, 1);
  const k = fuzzyFilter(items, "skills");
  assert.equal(k.length, 1);
  assert.equal(k[0].item.title, "Toolbox");
  assert.deepEqual(k[0].indices, []);
  assert.equal(fuzzyFilter(items, "").length, 3);
});

// ── Terminal ────────────────────────────────────────────────────────

const data = {
  projects: [
    { slug: "survive-io", title: "Survive.io", kind: "Game · Reinforcement learning", summary: "s", description: "d", tech: ["Python"], href: "/projects", live: "https://play.bithal.net", repo: "https://github.com/rowanbithal/io-game", isGame: true },
    { slug: "marketroom", title: "MarketRoom", kind: "Full-stack · Mobile app", summary: "s", description: "MarketRoom description", tech: ["Java"], href: "/projects/marketroom", live: "/projects/marketroom", isGame: false },
    { slug: "notespace", title: "Music Room Booking System", kind: "Full-stack · Web app", summary: "s", description: "d", tech: ["Java"], href: "/projects/notespace", live: "/projects/notespace", isGame: false },
  ],
  posts: [{ slug: "hello-world", title: "Hello, world", date: "2026-06-13", summary: "Why" }],
  skills: [{ category: "Languages", items: ["Java", "Python"] }],
  whoami: ["Rowan Bithal. Software Engineer at Accenture.", "more"],
  about: ["About paragraph one.", "About paragraph two."],
  now: ["Now line.", "I'm steering towards forward-deployed engineering."],
  links: {
    email: "rowan@bithal.net",
    github: "https://github.com/rowanbithal",
    linkedin: "https://linkedin.com/in/rowanbithal",
    source: "https://github.com/rowanbithal/my-portfolio",
    play: "https://play.bithal.net",
    marketroomDemo: "/demos/marketroom",
    fde: "/fde",
    lab: "/lab",
  },
};
const accents = ["teal", "pink", "blue", "amber", "purple"];
const ctx = (over = {}) => ({ data, history: [], cwd: [], accents, ...over });
const text = (r) => r.lines.map((l) => l.segs.map((s) => (typeof s === "string" ? s : s.text)).join("")).join("\n");
const links = (r) => r.lines.flatMap((l) => l.segs.filter((s) => typeof s !== "string").map((s) => s.href));

test("tokenize and paths", () => {
  assert.deepEqual(tokenize("  cd   projects/x  "), ["cd", "projects/x"]);
  assert.deepEqual(cwdFromPathname("/blog/hello-world"), ["writing", "hello-world"]);
  assert.equal(promptFor([]), "rowan@bithal:~$");
  assert.equal(promptFor(["projects"]), "rowan@bithal:~/projects$");
  assert.deepEqual(resolvePath("../about", ["projects"]), ["about"]);
  assert.deepEqual(resolvePath("~/blog", ["projects"]), ["writing"]);
  assert.deepEqual(resolvePath("marketroom", ["projects"]), ["projects", "marketroom"]);
  assert.equal(routeFor(["projects", "marketroom"], data), "/projects/marketroom");
  assert.equal(routeFor(["writing", "hello-world"], data), "/blog/hello-world");
  assert.equal(routeFor(["nope"], data), null);
});

test("help lists every command", () => {
  const out = text(run("help", ctx()));
  for (const c of ["whoami", "ls", "cat", "cd", "open", "theme", "accent", "contact", "skills", "now", "fde", "lab", "play", "sudo", "history", "clear", "exit"]) {
    assert.match(out, new RegExp(`^${c}`, "m"));
  }
});

test("whoami, cat about.txt, skills, contact come from the data", () => {
  assert.match(text(run("whoami", ctx())), /Software Engineer at Accenture/);
  assert.equal(text(run("cat about.txt", ctx())), "About paragraph one.\nAbout paragraph two.");
  assert.match(text(run("cat projects/marketroom", ctx())), /MarketRoom description/);
  assert.match(text(run("cat nope", ctx())), /No such file/);
  assert.match(text(run("skills", ctx())), /Languages\s+Java, Python/);
  assert.ok(links(run("contact", ctx())).includes("mailto:rowan@bithal.net"));
});

test("ls and ls projects", () => {
  assert.match(text(run("ls", ctx())), /about\.txt\s+projects\//);
  const r = run("ls projects", ctx());
  assert.match(text(r), /marketroom\//);
  assert.ok(links(r).includes("/projects/marketroom"));
  assert.match(text(run("ls nowhere", ctx())), /No such directory/);
  // Top-level names work from anywhere; relative paths still resolve.
  assert.match(text(run("ls projects", ctx({ cwd: ["projects", "marketroom"] }))), /notespace\//);
  assert.match(text(run("cat about.txt", ctx({ cwd: ["projects", "marketroom"] }))), /About paragraph one/);
  assert.deepEqual(run("cd projects/notespace", ctx({ cwd: ["projects", "marketroom"] })).effect, { kind: "navigate", href: "/projects/notespace" });
  assert.match(text(run("ls a/b/c", ctx())), /No such directory/);
  // Relative to the cwd.
  assert.match(text(run("ls", ctx({ cwd: ["projects"] }))), /survive-io\//);
});

test("cd navigates", () => {
  assert.deepEqual(run("cd projects/marketroom", ctx()).effect, { kind: "navigate", href: "/projects/marketroom" });
  assert.deepEqual(run("cd", ctx({ cwd: ["about"] })).effect, { kind: "navigate", href: "/" });
  assert.deepEqual(run("cd ..", ctx({ cwd: ["projects", "marketroom"] })).effect, { kind: "navigate", href: "/projects" });
  assert.deepEqual(run("cd notespace", ctx({ cwd: ["projects"] })).effect, { kind: "navigate", href: "/projects/notespace" });
  assert.deepEqual(run("cd blog/hello-world", ctx()).effect, { kind: "navigate", href: "/blog/hello-world" });
  // Project without its own page lands on /projects with a note.
  const s = run("cd projects/survive-io", ctx());
  assert.deepEqual(s.effect, { kind: "navigate", href: "/projects" });
  assert.match(text(s), /listed on \/projects/);
  const bad = run("cd projects/nope", ctx());
  assert.equal(bad.effect, undefined);
  assert.match(text(bad), /No such directory/);
});

test("open: internal demo navigates, external opens", () => {
  assert.deepEqual(run("open marketroom", ctx()).effect, { kind: "navigate", href: "/projects/marketroom" });
  assert.deepEqual(run("open survive", ctx()).effect, { kind: "open", href: "https://play.bithal.net" });
  assert.deepEqual(run("open github", ctx()).effect, { kind: "open", href: "https://github.com/rowanbithal" });
  assert.match(text(run("open nothing-here", ctx())), /No such project/);
});

test("theme and accent", () => {
  assert.deepEqual(run("theme dark", ctx()).effect, { kind: "theme", value: "dark" });
  assert.deepEqual(run("theme SYSTEM", ctx()).effect, { kind: "theme", value: "system" });
  assert.equal(run("theme blue", ctx()).effect, undefined);
  assert.deepEqual(run("accent purple", ctx()).effect, { kind: "accent", value: "purple" });
  assert.match(text(run("accent red", ctx())), /usage: accent teal\|pink/);
});

test("now, fde link to /fde; sudo hire-me is playful", () => {
  assert.ok(links(run("now", ctx())).includes("/fde"));
  const f = run("fde", ctx());
  assert.match(text(f), /forward-deployed engineering/);
  assert.ok(links(f).includes("/fde"));
  const h = run("sudo hire-me", ctx());
  assert.match(text(h), /Permission granted/);
  assert.ok(links(h).some((l) => l.startsWith("mailto:rowan@bithal.net")));
  assert.match(text(run("sudo rm -rf /", ctx())), /sudoers/);
});

test("lab and fde are pages: cd, open, ls, and the lab/play commands", () => {
  assert.deepEqual(run("cd lab", ctx()).effect, { kind: "navigate", href: "/lab" });
  assert.deepEqual(run("cd fde", ctx()).effect, { kind: "navigate", href: "/fde" });
  assert.deepEqual(run("cd ../lab", ctx({ cwd: ["projects"] })).effect, { kind: "navigate", href: "/lab" });
  assert.deepEqual(run("cd lab", ctx({ cwd: ["projects", "marketroom"] })).effect, { kind: "navigate", href: "/lab" });
  assert.deepEqual(run("open lab", ctx()).effect, { kind: "navigate", href: "/lab" });
  assert.deepEqual(run("open fde", ctx()).effect, { kind: "navigate", href: "/fde" });
  assert.equal(routeFor(["lab"], data), "/lab");
  assert.equal(routeFor(["fde"], data), "/fde");
  assert.match(text(run("ls", ctx())), /lab\/\s+fde\//);
  assert.ok(links(run("ls lab", ctx())).includes("/lab"));
  assert.ok(links(run("ls fde", ctx())).includes("/fde"));
  assert.ok(links(run("lab", ctx())).includes("/lab"));
  assert.ok(links(run("fde", ctx())).includes("/lab"));
  assert.match(text(run("now", ctx())), /^Now line\.\n.*engineering\.\nWhy forward-deployed/);
  assert.ok(links(run("skills", ctx())).includes("/toolbox"));
  assert.deepEqual(run("play", ctx()).effect, { kind: "play" });
  assert.deepEqual(complete("cd l", ctx()), { value: "cd lab ", options: [] });
  assert.deepEqual(complete("open f", ctx()), { value: "open fde ", options: [] });
});

test("history, clear, exit, unknown", () => {
  assert.match(text(run("history", ctx({ history: ["ls", "whoami"] }))), /1 {2}ls\n\s+2 {2}whoami/);
  assert.deepEqual(run("clear", ctx()).effect, { kind: "clear" });
  assert.deepEqual(run("exit", ctx()).effect, { kind: "exit" });
  assert.match(text(run("hlep", ctx())), /command not found: hlep/);
  assert.deepEqual(run("   ", ctx()), { lines: [] });
});

test("tab completion: commands, slugs, options", () => {
  assert.deepEqual(complete("wh", ctx()), { value: "whoami ", options: [] });
  const c = complete("c", ctx());
  assert.equal(c.value, "c");
  assert.deepEqual(c.options.sort(), ["cat", "cd", "clear", "contact"]);
  assert.deepEqual(complete("cd projects/m", ctx()), { value: "cd projects/marketroom ", options: [] });
  assert.deepEqual(complete("open sur", ctx()), { value: "open survive-io ", options: [] });
  assert.deepEqual(complete("theme d", ctx()), { value: "theme dark ", options: [] });
  assert.deepEqual(complete("accent pu", ctx()), { value: "accent purple ", options: [] });
  assert.deepEqual(complete("sudo h", ctx()), { value: "sudo hire-me ", options: [] });
  const p = complete("cd pro", ctx());
  assert.equal(p.value, "cd projects/");
  assert.ok(p.options.includes("projects/marketroom"));
  assert.deepEqual(complete("cat ab", ctx()), { value: "cat about.txt ", options: [] });
});
