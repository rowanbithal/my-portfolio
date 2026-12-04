// Run with: node --experimental-strip-types --test src/lib/agents/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { queryTerms, search } from "./search.ts";
import { aboutKnowledge, plainText, INTRO, CAREER, NEXT, SKILL_GROUPS } from "../../data/about.ts";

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

test("the Lab's About knowledge comes from the same module as the About page", () => {
  // Both read src/data/about.ts, so they can't drift: check the wiring, and
  // that the knowledge docs carry the page's copy.
  const about = fs.readFileSync(path.join(root, "src/app/about/page.tsx"), "utf8");
  const knowledge = fs.readFileSync(path.join(root, "src/lib/agents/knowledge.ts"), "utf8");
  assert.match(about, /from "@\/data\/about"/);
  assert.match(about, /<Spans spans=\{INTRO\} \/>/);
  assert.match(about, /entries=\{CAREER\}/);
  assert.match(knowledge, /ABOUT_COPY[^=]*= aboutKnowledge\(\)/);

  const texts = aboutKnowledge().map((d) => d.text).join("\n");
  assert.ok(aboutKnowledge().length >= 6);
  assert.ok(texts.includes(plainText(INTRO)));
  for (const c of CAREER) assert.ok(texts.includes(c.body), `missing career entry: ${c.title}`);
  assert.ok(texts.includes(NEXT.body));
  for (const g of SKILL_GROUPS) for (const sk of g.skills) assert.ok(texts.includes(sk), `missing skill ${sk}`);
});
