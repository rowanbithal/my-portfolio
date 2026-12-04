/*
 * Tiny keyword search for the Agent Lab's "site knowledge" tool.
 *
 * TF-IDF-ish scoring over a handful of documents (projects, About copy, blog
 * posts), with a few synonyms so "RL" finds "reinforcement learning". Each
 * hit comes back with the sentence that matched best, so the agent can cite
 * it. No embeddings, no model: you can read exactly why something matched.
 *
 * Import-free so `node --experimental-strip-types` can test it directly.
 */

export type KnowledgeDoc = {
  id: string;
  source: "project" | "about" | "blog";
  title: string;
  /** Where the citation links to (internal path or external URL). */
  href: string;
  /** Extra links, e.g. a live demo or repo. */
  links?: { href: string; label: string }[];
  text: string;
};

export type SearchHit = {
  id: string;
  source: KnowledgeDoc["source"];
  title: string;
  href: string;
  links?: { href: string; label: string }[];
  snippet: string;
  score: number;
  matched: string[];
};

const STOP = new Set(
  (
    "a an and are as at be been by can could did do does for from had has have he her his how i in into is it its " +
    "me my of on or our she so than that the their them then there these they this to was we were what when where " +
    "which who whom why will with would you your about any anything ever some something tell show find give list " +
    "built build building made make making use used using work worked working thing things"
  ).split(" "),
);

/** Query-side expansions: a term on the left also searches the terms on the right. */
const SYNONYMS: Record<string, string[]> = {
  rl: ["reinforcement", "ppo"],
  reinforcement: ["ppo", "rl"],
  ml: ["machine", "learning", "model"],
  ai: ["openai", "intelligence", "ai"],
  llm: ["openai"],
  cloud: ["azure", "aws"],
  devops: ["ci", "cd", "github", "actions", "docker"],
  cicd: ["ci", "cd", "github", "actions"],
  frontend: ["react"],
  backend: ["spring", "api", "server"],
  mobile: ["react", "native"],
  game: ["game", "io"],
  games: ["game"],
  uni: ["university", "birmingham"],
  degree: ["university", "honours"],
  job: ["accenture", "engineer"],
  networking: ["sockets", "network"],
  concurrency: ["concurrent"],
  database: ["postgresql", "postgres"],
  databases: ["postgresql", "postgres"],
};

export function stem(w: string): string {
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

export function tokenize(s: string): string[] {
  return (s.toLowerCase().replace(/[’']/g, "").match(/[a-z0-9][a-z0-9+.#]*/g) ?? [])
    .map((w) => w.replace(/\.+$/, ""))
    .filter(Boolean);
}

export function queryTerms(q: string): string[] {
  const base = tokenize(q).filter((w) => !STOP.has(w));
  const out = new Set<string>();
  for (const w of base) {
    out.add(stem(w));
    for (const s of SYNONYMS[w] ?? []) out.add(stem(s));
  }
  return [...out];
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function search(docs: KnowledgeDoc[], query: string, limit = 3): SearchHit[] {
  const terms = queryTerms(query);
  if (terms.length === 0) return [];
  const docTokens = docs.map((d) => tokenize(`${d.title} ${d.title} ${d.text}`).map(stem));
  const df = new Map<string, number>();
  for (const toks of docTokens) for (const t of new Set(toks)) df.set(t, (df.get(t) ?? 0) + 1);
  const N = docs.length;

  // Bigram bonus: "reinforcement learning" as a phrase beats the two words apart.
  const qTokens = tokenize(query).filter((w) => !STOP.has(w)).map(stem);
  const bigrams = qTokens.slice(1).map((w, i) => `${qTokens[i]} ${w}`);

  const hits: SearchHit[] = [];
  docs.forEach((doc, i) => {
    const toks = docTokens[i];
    const tf = new Map<string, number>();
    for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    const matched: string[] = [];
    for (const term of terms) {
      const f = tf.get(term) ?? 0;
      if (!f) continue;
      const idf = Math.log(1 + N / (df.get(term) ?? 1));
      score += idf * (1 + Math.log(f));
      matched.push(term);
    }
    if (!matched.length) return;
    const joined = toks.join(" ");
    for (const bg of bigrams) if (joined.includes(bg)) score += 2;

    // Best sentence: the one covering the most matched terms.
    let best = "";
    let bestScore = -1;
    for (const s of sentences(doc.text)) {
      const st = new Set(tokenize(s).map(stem));
      const sc = matched.filter((m) => st.has(m)).length;
      if (sc > bestScore) {
        best = s;
        bestScore = sc;
      }
    }
    const snippet = best.length > 240 ? `${best.slice(0, 237).trimEnd()}…` : best;
    hits.push({
      id: doc.id,
      source: doc.source,
      title: doc.title,
      href: doc.href,
      links: doc.links,
      snippet,
      score: Math.round(score * 100) / 100,
      matched,
    });
  });

  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
