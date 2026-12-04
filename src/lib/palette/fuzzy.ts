// A small fuzzy matcher for the command palette. No dependencies, and no
// imports, so the unit tests can load it straight from Node
// (node --experimental-strip-types).
//
// The query's characters must appear in the text in order (a subsequence),
// case-insensitively. Spaces in the query are ignored. Scoring rewards:
//   - a match at the very start of the text,
//   - matches at the start of a word (after a space, "-", "/", ".", or a
//     lower-to-upper case change),
//   - runs of consecutive characters,
// and gently penalises gaps and long texts, so "proj" ranks "Projects" above
// "House Price Prediction Model".

export type FuzzyMatch = {
  score: number;
  /** Indices into the text of each matched character, for highlighting. */
  indices: number[];
};

const WORD_BREAK = /[\s\-_/.:·(),]/;

function isWordStart(text: string, i: number): boolean {
  if (i === 0) return true;
  const prev = text[i - 1];
  if (WORD_BREAK.test(prev)) return true;
  const cur = text[i];
  return prev === prev.toLowerCase() && cur !== cur.toLowerCase();
}

/**
 * Score `text` against `query`. Returns null when the query is not a
 * subsequence of the text. An empty query matches everything with score 0.
 */
export function fuzzyMatch(query: string, text: string): FuzzyMatch | null {
  const q = query.toLowerCase().replace(/\s+/g, "");
  if (!q) return { score: 0, indices: [] };
  const t = text.toLowerCase();

  // Exact substring gets a strong, simple score: earlier is better, and a
  // substring starting on a word boundary is better still.
  const sub = t.indexOf(q);
  if (sub !== -1) {
    const indices = Array.from({ length: q.length }, (_, k) => sub + k);
    let score = 100 + q.length * 10 - sub;
    if (sub === 0) score += 50;
    else if (isWordStart(text, sub)) score += 30;
    if (q.length === t.length) score += 40;
    return { score, indices };
  }

  // Otherwise a greedy subsequence scan that prefers word starts: for each
  // query character, take the next word-start occurrence if one exists
  // before the next plain occurrence would leave us stuck; keep it simple
  // and look ahead for a word start first, then fall back to the first hit.
  const indices: number[] = [];
  let from = 0;
  for (let qi = 0; qi < q.length; qi++) {
    const ch = q[qi];
    let found = -1;
    // Prefer continuing a run.
    if (indices.length && t[from] === ch) {
      found = from;
    } else {
      for (let i = from; i < t.length; i++) {
        if (t[i] === ch && isWordStart(text, i)) {
          found = i;
          break;
        }
      }
      if (found === -1) found = t.indexOf(ch, from);
    }
    if (found === -1) return null;
    // Taking a word start further on must not starve later characters;
    // check the rest still fits, else fall back to the earliest hit.
    if (!fits(q, qi + 1, t, found + 1)) {
      const earliest = t.indexOf(ch, from);
      if (earliest === -1 || !fits(q, qi + 1, t, earliest + 1)) return null;
      found = earliest;
    }
    indices.push(found);
    from = found + 1;
  }

  let score = 0;
  for (let k = 0; k < indices.length; k++) {
    const i = indices[k];
    if (isWordStart(text, i)) score += 8;
    if (k > 0 && indices[k - 1] === i - 1) score += 5;
    if (k > 0) score -= Math.min(3, i - indices[k - 1] - 1);
  }
  if (indices[0] === 0) score += 10;
  score -= Math.floor(t.length / 20);
  return { score, indices };
}

function fits(q: string, qi: number, t: string, from: number): boolean {
  let i = from;
  for (let k = qi; k < q.length; k++) {
    i = t.indexOf(q[k], i);
    if (i === -1) return false;
    i++;
  }
  return true;
}

export type Searchable = {
  title: string;
  /** Extra words that should find the item but are not shown. */
  keywords?: string[];
};

export type Ranked<T> = { item: T; score: number; indices: number[] };

/**
 * Filter and rank items. The title counts in full; a keyword hit counts at
 * a discount and highlights nothing in the title. Ties keep input order.
 */
export function fuzzyFilter<T extends Searchable>(items: readonly T[], query: string): Ranked<T>[] {
  const out: (Ranked<T> & { order: number })[] = [];
  items.forEach((item, order) => {
    const title = fuzzyMatch(query, item.title);
    let best: Ranked<T> | null = title ? { item, score: title.score, indices: title.indices } : null;
    for (const kw of item.keywords ?? []) {
      const m = fuzzyMatch(query, kw);
      if (m && (!best || m.score - 15 > best.score)) {
        best = { item, score: m.score - 15, indices: [] };
      }
    }
    if (best) out.push({ ...best, order });
  });
  out.sort((a, b) => b.score - a.score || a.order - b.order);
  return out.map(({ order: _order, ...r }) => r);
}
