// Run with: node --experimental-strip-types --test src/lib/agents/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { queryTerms, search } from "./search.ts";

const root = path.resolve(import.meta.dirname, "../../..");

const DOCS = [
  { id: "p1", source: "project", title: "Survive.io", href: "/projects", text: "Game · Reinforcement learning. Bots trained with recurrent PPO. Built with PyTorch, TypeScript." },
  { id: "p2", source: "project", title: "House Price Prediction Model", href: "/projects/house-prices", text: "Machine learning · Python. A Random Forest that predicts London house prices." },
  { id: "p3", source: "project", title: "NoteSpace", href: "/projects/notespace", text: "Full-stack. Spring Boot REST API, PostgreSQL, deployed to Azure via GitHub Actions." },
  { id: "a1", source: "about", title: "About Rowan", href: "/about", text: "I'm a Software Engineer at Accenture, working in Data & AI." },
];

test("synonyms expand RL and ML", () => {
  assert.ok(queryTerms("RL").includes("reinforcement"));
  assert.ok(queryTerms("ML projects").includes("machine"));
});

test("reinforcement learning ranks Survive.io first with a cited snippet", () => {
  const hits = search(DOCS, "What has Rowan built with reinforcement learning?");
  assert.equal(hits[0].title, "Survive.io");
  assert.equal(hits[0].href, "/projects");
  assert.match(hits[0].snippet, /Reinforcement learning/);
});

test("other queries", () => {
  assert.equal(search(DOCS, "Where does Rowan work?")[0].href, "/about");
  assert.equal(search(DOCS, "anything on Azure or CI/CD?")[0].title, "NoteSpace");
  assert.deepEqual(search(DOCS, "the and of"), []);
  assert.deepEqual(search(DOCS, "kubernetes"), []);
});

test("ABOUT_COPY in knowledge.ts still matches the About page word for word", () => {
  const norm = (s) =>
    s
      .replace(/\{" "\}/g, " ")
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ");
  const about = norm(fs.readFileSync(path.join(root, "src/app/about/page.tsx"), "utf8"));
  const src = fs.readFileSync(path.join(root, "src/lib/agents/knowledge.ts"), "utf8");
  const texts = [...src.matchAll(/text:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
  assert.ok(texts.length >= 6);
  for (const t of texts) assert.ok(about.includes(norm(t)), `drifted from about/page.tsx: ${t.slice(0, 60)}…`);
});
