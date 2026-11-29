// In-browser mock of the MarketRoom Spring Boot API.
//
// It is installed as an axios adapter (see api.tsx), so every screen keeps calling
// the same endpoints with the same request/response shapes as the real backend
// (controllers + DTOs in backend/src/main/java/com/example/demo), but nothing leaves
// the browser. Writes go into an in-memory database that is mirrored to
// sessionStorage, so they survive reloads for the length of the browser session.

import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import {
  ASSETS,
  assetInfo,
  currentPrice,
  hashString,
  previousClose,
  priceAt,
  series,
  type Period,
  type Point,
} from "./prices";
import {
  ALLOCATIONS,
  ARTICLE_COMMENTS,
  ARTICLES,
  DEMO_USER_ID,
  FOLDERS,
  FOLLOWS,
  POST_COMMENTS,
  POSTS,
  SAVED_ARTICLES,
  TAGS,
  TRANSACTIONS,
  USERS,
  WATCHLIST,
  type SeedArticle,
} from "./seed";

// ---------------------------------------------------------------------------
// Database
// ---------------------------------------------------------------------------

type User = {
  id: number;
  email: string;
  username: string;
  name: string;
  portfolioEntryMode: "actual" | "percentage";
  holdingsPublic: boolean;
  tradesPublic: boolean;
  avatar?: string | null;
};
type Tx = {
  id: number;
  userId: number;
  symbol: string;
  side: "BUY" | "SELL";
  quantity: number;
  pricePerUnit: number;
  executedAt: string;
  createdAt: string;
};
type Post = {
  id: number;
  userId: number;
  title: string;
  body: string;
  createdAt: string;
  tags: string[];
  assetTags: string[];
  baseLikes: number;
  likedBy: number[];
};
type PostComment = {
  id: number;
  postId: number;
  userId: number;
  body: string;
  parentId: number | null;
  createdAt: string;
  baseLikes: number;
  likedBy: number[];
};
type ArticleComment = {
  id: number;
  uuid: string;
  userId: number;
  body: string;
  parentId: number | null;
  createdAt: string;
};
type SavedArticle = {
  id: number;
  userId: number;
  uuid: string;
  url: string;
  title: string;
  imageUrl: string | null;
  savedAt: string;
  folderIds: number[];
};
type Folder = { id: number; userId: number; name: string; icon: string };
type WatchItem = { id: number; userId: number; ticker: string; savedAt: string };
type Snapshot = { id: number; userId: number; createdAt: string; items: { symbol: string; allocationPercent: number }[] };

type DB = {
  version: number;
  nextId: number;
  sessionUserId: number | null;
  users: User[];
  follows: [number, number][];
  txs: Tx[];
  allocations: Record<number, { symbol: string; allocationPercent: number }[]>;
  snapshots: Snapshot[];
  tags: { id: number; name: string; slug: string }[];
  assetTags: { id: number; assetName: string | null; symbol: string }[];
  posts: Post[];
  postComments: PostComment[];
  articleComments: ArticleComment[];
  articleTimes: Record<string, string>;
  folders: Folder[];
  saved: SavedArticle[];
  watchlist: WatchItem[];
};

const DB_VERSION = 1;
const STORAGE_KEY = "marketroom-demo-db";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const iso = (ms: number) => new Date(ms).toISOString();

function seed(): DB {
  const now = Date.now();
  let id = 1000;
  const next = () => ++id;

  const users: User[] = USERS.map((u) => ({ ...u, avatar: null }));

  const txs: Tx[] = TRANSACTIONS.map(([userId, symbol, side, quantity, _p, daysAgo]) => {
    const at = now - daysAgo * DAY;
    return {
      id: next(),
      userId,
      symbol,
      side,
      quantity,
      pricePerUnit: priceAt(symbol, at),
      executedAt: iso(at),
      createdAt: iso(at),
    };
  });

  const allocations: DB["allocations"] = {};
  const snapshots: Snapshot[] = [];
  for (const [uid, alloc] of Object.entries(ALLOCATIONS)) {
    const items = Object.entries(alloc).map(([symbol, allocationPercent]) => ({ symbol, allocationPercent }));
    allocations[Number(uid)] = items;
    snapshots.push({ id: next(), userId: Number(uid), createdAt: iso(now - 40 * DAY), items });
  }

  const tags = TAGS.map((name, i) => ({ id: i + 1, name, slug: name.toLowerCase() }));
  const assetTags = ASSETS.map((a, i) => ({ id: i + 1, assetName: a.name, symbol: a.symbol }));

  // like sets: spread fake likers so likedByCurrentUser is false for the demo user by default
  const posts: Post[] = POSTS.map(([userId, hoursAgo, title, body, t, a, likes], i) => ({
    id: i + 1,
    userId,
    title,
    body,
    createdAt: iso(now - hoursAgo * HOUR),
    tags: t,
    assetTags: a,
    baseLikes: likes,
    likedBy: i % 3 === 1 ? [DEMO_USER_ID] : [],
  }));

  const postComments: PostComment[] = [];
  const perPost: Record<number, number[]> = {};
  for (const [pIdx, userId, hoursAfter, body, parentLocal, likes] of POST_COMMENTS) {
    const post = posts[pIdx];
    const cid = next();
    perPost[pIdx] = perPost[pIdx] ?? [];
    const parentId = parentLocal != null ? perPost[pIdx][parentLocal] ?? null : null;
    perPost[pIdx].push(cid);
    postComments.push({
      id: cid,
      postId: post.id,
      userId,
      body,
      parentId,
      createdAt: iso(Math.min(now, Date.parse(post.createdAt) + hoursAfter * HOUR)),
      baseLikes: likes,
      likedBy: [],
    });
  }

  const articleTimes: Record<string, string> = {};
  for (const a of ARTICLES) articleTimes[a.uuid] = iso(now - a.hoursAgo * HOUR);

  const articleComments: ArticleComment[] = ARTICLE_COMMENTS.map(([uuid, userId, hoursAfter, body]) => ({
    id: next(),
    uuid,
    userId,
    body,
    parentId: null,
    createdAt: iso(Math.min(now, Date.parse(articleTimes[uuid]) + hoursAfter * HOUR)),
  }));

  const folders: Folder[] = FOLDERS.map((f) => ({ ...f, userId: DEMO_USER_ID }));
  const saved: SavedArticle[] = SAVED_ARTICLES.map(([uuid, folderIds, hoursAgo]) => {
    const a = ARTICLES.find((x) => x.uuid === uuid)!;
    return {
      id: next(),
      userId: DEMO_USER_ID,
      uuid,
      url: articleUrl(uuid),
      title: a.title,
      imageUrl: articleImage(uuid),
      savedAt: iso(now - hoursAgo * HOUR),
      folderIds,
    };
  });

  const watchlist: WatchItem[] = WATCHLIST.map((ticker, i) => ({
    id: next(),
    userId: DEMO_USER_ID,
    ticker,
    savedAt: iso(now - (i + 1) * 3 * DAY),
  }));

  return {
    version: DB_VERSION,
    nextId: id,
    sessionUserId: null,
    users,
    follows: FOLLOWS.map(([a, b]) => [a, b]),
    txs,
    allocations,
    snapshots,
    tags,
    assetTags,
    posts,
    postComments,
    articleComments,
    articleTimes,
    folders,
    saved,
    watchlist,
  };
}

function storage(): Storage | null {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) return window.sessionStorage;
  } catch {
    /* storage blocked */
  }
  return null;
}

let db: DB = load();

function load(): DB {
  const s = storage();
  if (s) {
    try {
      const raw = s.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DB;
        if (parsed?.version === DB_VERSION) return parsed;
      }
    } catch {
      /* corrupt or blocked: fall through to a fresh seed */
    }
  }
  return seed();
}

function persist() {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* quota (e.g. a large avatar data URL) - keep going in memory */
  }
}

function newId() {
  db.nextId += 1;
  return db.nextId;
}

// ---------------------------------------------------------------------------
// Helpers / DTO builders
// ---------------------------------------------------------------------------

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function me(): User {
  const u = db.users.find((x) => x.id === db.sessionUserId);
  if (!u) throw new HttpError(401, "Unauthorized");
  return u;
}
function meOrNull(): User | null {
  return db.users.find((x) => x.id === db.sessionUserId) ?? null;
}
function userById(id: number): User {
  const u = db.users.find((x) => x.id === id);
  if (!u) throw new HttpError(404, "User not found");
  return u;
}

function articleUrl(uuid: string) {
  return `https://example.com/marketroom-demo/news/${uuid}`;
}
function articleImage(uuid: string) {
  return `https://picsum.photos/seed/${encodeURIComponent(uuid)}/800/450`;
}

function tagDto(name: string) {
  let t = db.tags.find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (!t) {
    t = { id: newId(), name, slug: name.toLowerCase().replace(/\s+/g, "-") };
    db.tags.push(t);
  }
  return t;
}
function assetTagDto(symbol: string) {
  const sym = symbol.toUpperCase();
  let t = db.assetTags.find((x) => x.symbol === sym);
  if (!t) {
    const info = assetInfo(sym);
    t = { id: newId(), assetName: info.name === sym ? null : info.name, symbol: sym };
    db.assetTags.push(t);
  }
  return t;
}

function postDto(p: Post) {
  const u = userById(p.userId);
  const viewer = db.sessionUserId;
  return {
    id: p.id,
    title: p.title,
    body: p.body,
    likes: p.baseLikes + p.likedBy.length,
    comments: db.postComments.filter((c) => c.postId === p.id).length,
    createdAt: p.createdAt,
    userId: u.id,
    username: u.username,
    name: u.name,
    tags: p.tags.map(tagDto),
    assetTags: p.assetTags.map(assetTagDto),
    likedByCurrentUser: viewer != null && p.likedBy.includes(viewer),
  };
}

function page<T>(all: T[], pageNo: number, size: number) {
  const totalElements = all.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / size));
  const content = all.slice(pageNo * size, pageNo * size + size);
  return {
    content,
    totalElements,
    totalPages,
    number: pageNo,
    size,
    numberOfElements: content.length,
    first: pageNo === 0,
    last: pageNo >= totalPages - 1,
    empty: content.length === 0,
  };
}

function followingIds(userId: number) {
  return db.follows.filter(([a]) => a === userId).map(([, b]) => b);
}

function postsFiltered(params: any, opts: { days?: number } = {}) {
  let list = [...db.posts];
  const now = Date.now();
  if (opts.days != null) list = list.filter((p) => now - Date.parse(p.createdAt) <= opts.days! * DAY);
  if (String(params?.followingOnly) === "true") {
    const viewer = meOrNull();
    const ids = viewer ? followingIds(viewer.id) : [];
    list = list.filter((p) => ids.includes(p.userId));
  }
  return list;
}

const likesOf = (p: Post) => p.baseLikes + p.likedBy.length;
function trendingScore(p: Post) {
  const hours = (Date.now() - Date.parse(p.createdAt)) / HOUR;
  return (likesOf(p) + 1) / Math.pow(hours + 2, 1.2);
}

// ---------- portfolio ----------

function holdingsQty(userId: number, atMs = Infinity) {
  const q = new Map<string, number>();
  for (const t of db.txs) {
    if (t.userId !== userId) continue;
    if (Date.parse(t.executedAt) > atMs) continue;
    q.set(t.symbol, (q.get(t.symbol) ?? 0) + (t.side === "BUY" ? t.quantity : -t.quantity));
  }
  return q;
}

function summaryFor(user: User) {
  if (user.portfolioEntryMode === "percentage") {
    return (db.allocations[user.id] ?? []).map(({ symbol, allocationPercent }) => {
      const info = assetInfo(symbol);
      return {
        symbol,
        assetName: info.name,
        assetType: info.type,
        quantity: null,
        price: currentPrice(symbol),
        totalValue: allocationPercent,
        currency: "USD",
        allocationPercent,
      };
    });
  }
  const out: any[] = [];
  for (const [symbol, qty] of holdingsQty(user.id)) {
    if (qty <= 1e-9) continue;
    const info = assetInfo(symbol);
    const price = currentPrice(symbol);
    out.push({
      symbol,
      assetName: info.name,
      assetType: info.type,
      quantity: round(qty, 6),
      price,
      totalValue: round(qty * price, 2),
      currency: "USD",
      allocationPercent: null,
    });
  }
  return out.sort((a, b) => b.totalValue - a.totalValue);
}

function round(n: number, dp: number) {
  const f = Math.pow(10, dp);
  return Math.round(n * f) / f;
}

function portfolioSeries(user: User, period: Period): Point[] {
  if (user.portfolioEntryMode === "percentage") {
    const alloc = db.allocations[user.id] ?? [];
    if (!alloc.length) return [];
    const per = alloc.map((a) => ({ w: a.allocationPercent, s: series(a.symbol, period) }));
    const base = per[0].s;
    return base.map((pt, i) => ({
      t: pt.t,
      value: round(
        per.reduce((sum, { w, s }) => {
          const p = s[i]?.value ?? s[s.length - 1]?.value ?? 0;
          const last = s[s.length - 1]?.value || 1;
          return sum + (w * p) / last;
        }, 0),
        2,
      ),
    }));
  }
  const symbols = [...new Set(db.txs.filter((t) => t.userId === user.id).map((t) => t.symbol))];
  if (!symbols.length) return [];
  const per = symbols.map((s) => ({ sym: s, s: series(s, period) }));
  const base = per[0].s;
  const out: Point[] = base.map((pt, i) => {
    const qty = holdingsQty(user.id, pt.t);
    let v = 0;
    for (const { sym, s } of per) {
      const q = qty.get(sym) ?? 0;
      if (q > 0) v += q * (s[i]?.value ?? priceAt(sym, pt.t));
    }
    return { t: pt.t, value: round(v, 2) };
  });
  const firstNonZero = out.findIndex((p) => p.value > 0);
  return firstNonZero <= 0 ? out : out.slice(firstNonZero);
}

// ---------- news ----------

type ArticleDto = {
  uuid: string;
  title: string;
  description: string;
  keywords: string;
  snippet: string;
  url: string;
  imageUrl: string;
  language: string;
  publishedAt: string;
  source: string;
  relevanceScore: number | null;
  entities: any[];
  similar: any[];
};

function articleDto(a: SeedArticle): ArticleDto {
  return {
    uuid: a.uuid,
    title: a.title,
    description: a.description,
    keywords: a.keywords,
    snippet: a.snippet,
    url: articleUrl(a.uuid),
    imageUrl: articleImage(a.uuid),
    language: "en",
    publishedAt: db.articleTimes[a.uuid] ?? iso(Date.now() - a.hoursAgo * HOUR),
    source: a.source,
    relevanceScore: null,
    entities: a.entities.map((e) => ({
      symbol: e.symbol,
      name: e.name,
      exchange: null,
      exchangeLong: null,
      country: "us",
      type: "equity",
      industry: e.industry,
      matchScore: 1,
      sentimentScore: e.sentimentScore,
      highlights: [],
    })),
    similar: [],
  };
}

const GENERATED_SOURCES = ["Market Desk", "The Ledger", "Capital Brief", "Northbridge Business"];

/** Template articles for assets that have no hand-written news. */
function generatedArticles(symbol: string): SeedArticle[] {
  const info = assetInfo(symbol);
  const h = hashString(symbol);
  const sent = ((h % 70) - 25) / 100;
  const nm = info.name;
  const tpl = [
    {
      title: `${nm} shares in focus as analysts update price targets`,
      description: `Several analysts revised their price targets on ${nm} following the company's latest update.`,
      summary: `Analysts updated their price targets on ${nm} (${info.symbol}).\n\n• Revisions were mixed, reflecting different views on growth and valuation.\n• The shares moved modestly on the news.\n• For holders: worth checking whether the consensus change alters your thesis.`,
    },
    {
      title: `What investors are watching in ${info.industry.toLowerCase()} this week`,
      description: `${nm} is among the names investors are monitoring as sector data and earnings updates arrive.`,
      summary: `Investors are watching upcoming ${info.industry.toLowerCase()} data, with ${info.symbol} among the names in focus.\n\n• Sector-wide newsflow could drive short-term moves.\n• No company-specific catalyst has been announced.\n• For holders: expect the stock to trade with its sector.`,
    },
    {
      title: `${info.symbol}: options activity picks up ahead of next catalyst`,
      description: `Options volume in ${nm} rose above its recent average, suggesting traders are positioning for a move.`,
      summary: `Options activity in ${nm} has increased.\n\n• Elevated volume can signal expectations of a larger move.\n• Direction is unclear from positioning alone.\n• For holders: consider whether your position size suits higher volatility.`,
    },
  ];
  return tpl.map((t, i) => ({
    uuid: `gen-${info.symbol}-${i}`,
    title: t.title,
    description: t.description,
    snippet: t.description,
    source: GENERATED_SOURCES[(h + i) % GENERATED_SOURCES.length],
    hoursAgo: 6 + i * 19 + (h % 5),
    tabs: [],
    industry: info.industry,
    keywords: `${info.symbol}, ${info.industry}`,
    entities: [{ symbol: info.symbol, name: nm, industry: info.industry, sentimentScore: round(sent - i * 0.07, 2) }],
    summary: t.summary,
  }));
}

function findArticle(uuid: string): SeedArticle | null {
  const a = ARTICLES.find((x) => x.uuid === uuid);
  if (a) return a;
  const m = /^gen-(.+)-(\d)$/.exec(uuid);
  if (m) return generatedArticles(m[1])[Number(m[2])] ?? null;
  return null;
}

function interests(user: User) {
  const held = summaryFor(user).map((h: any) => h.symbol as string);
  const watched = db.watchlist.filter((w) => w.userId === user.id).map((w) => w.ticker);
  return { held, watched };
}

function rankedNews(user: User, limit?: number) {
  const { held, watched } = interests(user);
  const now = Date.now();
  const scored = ARTICLES.map((a) => {
    const syms = a.entities.map((e) => e.symbol);
    const heldHits = syms.filter((s) => held.includes(s));
    const watchHits = syms.filter((s) => watched.includes(s));
    const relevance = Math.min(1, heldHits.length * 0.55 + watchHits.length * 0.3 + (a.tabs.includes("economy") ? 0.15 : 0));
    const ageH = (now - Date.parse(db.articleTimes[a.uuid] ?? iso(now))) / HOUR;
    const importance = Math.max(0.2, 0.95 - ageH / 120 + Math.abs(a.entities[0]?.sentimentScore ?? 0) * 0.2);
    const explanation = heldHits.length
      ? `Mentions ${heldHits.join(", ")}, which you hold.`
      : watchHits.length
        ? `Mentions ${watchHits.join(", ")} on your watchlist.`
        : "Broad market story that may affect your portfolio.";
    return { a, relevance, importance, explanation, score: relevance * 0.65 + importance * 0.35 };
  }).sort((x, y) => y.score - x.score);

  const items = scored.slice(0, limit ?? scored.length).map((s, i) => ({
    article: { ...articleDto(s.a), relevanceScore: round(s.relevance, 2) },
    importanceScore: round(s.importance, 2),
    relevanceScore: round(s.relevance, 2),
    rank: i + 1,
    explanation: s.explanation,
  }));
  return { dailyDebrief: debrief(user, scored.map((s) => s.a)), items };
}

function debrief(user: User, ranked: SeedArticle[]) {
  const holdings = summaryFor(user);
  const movers = holdings
    .map((h: any) => {
      const prev = previousClose(h.symbol);
      const pct = prev ? ((h.price - prev) / prev) * 100 : 0;
      return { symbol: h.symbol as string, pct };
    })
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));
  const fmt = (m: { symbol: string; pct: number }) => `${m.symbol} ${m.pct >= 0 ? "+" : ""}${m.pct.toFixed(1)}%`;
  const top = ranked.slice(0, 4);
  const topics = [...new Set(top.map((a) => a.keywords.split(",")[0].trim()))]
    .slice(0, 3)
    .map((t) => t.charAt(0).toUpperCase() + t.slice(1));
  const moverLine = movers.length
    ? `Your biggest movers since the last close: ${movers.slice(0, 3).map(fmt).join(", ")}.`
    : "Add some holdings to see how today's news affects your portfolio.";
  // keep this short: the home-screen card has a fixed height
  const shortSummary = movers.length
    ? `${topics[0] ?? "Markets"} lead the news. Your movers: ${movers.slice(0, 2).map(fmt).join(", ")}.`
    : `${topics[0] ?? "Markets"} lead today's news.`;
  const summary = [
    moverLine,
    ...top.map((a) => `${a.title}. ${a.summary.split("\n")[0]}`),
    "This debrief is generated from sample data for the MarketRoom demo. In the full app it is written by an LLM from your ranked news feed.",
  ].join("\n\n");
  return {
    title: "Your Daily Debrief",
    topics,
    shortSummary,
    summary,
    date: new Date().toISOString().slice(0, 10),
  };
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

type Req = { method: string; path: string; params: any; body: any };
type Handler = (req: Req, m: RegExpMatchArray) => any;
const routes: [string, RegExp, Handler][] = [];
const route = (method: string, pattern: string, h: Handler) => {
  const re = new RegExp("^" + pattern.replace(/:(\w+)/g, "([^/]+)") + "$");
  routes.push([method, re, h]);
};

const num = (v: any, d: number) => (v == null || v === "" || Number.isNaN(Number(v)) ? d : Number(v));
const authResponse = (u: User) => ({ token: `demo-token-${u.id}`, id: u.id, email: u.email, username: u.username, name: u.name, role: "USER" });

// ---- auth ----
route("POST", "/api/auth/login", ({ body }) => {
  const email = String(body?.email ?? "").trim().toLowerCase();
  const u = db.users.find((x) => x.email.toLowerCase() === email) ?? userById(DEMO_USER_ID);
  db.sessionUserId = u.id;
  return authResponse(u);
});
route("POST", "/api/auth/register", ({ body }) => {
  const u = userById(DEMO_USER_ID);
  if (body?.name) u.name = String(body.name).trim() || u.name;
  if (body?.username) u.username = String(body.username).trim().replace(/^@/, "") || u.username;
  db.sessionUserId = u.id;
  return authResponse(u);
});

// ---- posts ----
route("GET", "/api/posts/recent", ({ params }) => {
  const list = postsFiltered(params, { days: num(params?.days, 10) }).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return page(list.map(postDto), num(params?.page, 0), num(params?.size, 10));
});
route("GET", "/api/posts/trending", ({ params }) => {
  const list = postsFiltered(params, { days: num(params?.days, 7) }).sort((a, b) => trendingScore(b) - trendingScore(a));
  return page(list.map(postDto), num(params?.page, 0), num(params?.size, 10));
});
route("GET", "/api/posts/most-popular", ({ params }) => {
  const list = postsFiltered(params).sort((a, b) => likesOf(b) - likesOf(a));
  return page(list.map(postDto), num(params?.page, 0), num(params?.size, 10));
});
route("GET", "/api/posts/search", ({ params }) => {
  const q = String(params?.q ?? "").trim().toLowerCase();
  const list = postsFiltered(params)
    .filter((p) => !q || p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q) || p.assetTags.some((s) => s.toLowerCase() === q))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return page(list.map(postDto), num(params?.page, 0), num(params?.size, 10));
});
route("GET", "/api/posts/trending-asset", ({ params }) => {
  const sym = String(params?.symbol ?? "").toUpperCase();
  const days = num(params?.days, 7);
  let list = db.posts.filter((p) => p.assetTags.includes(sym));
  const recent = list.filter((p) => Date.now() - Date.parse(p.createdAt) <= days * DAY);
  if (recent.length) list = recent;
  list.sort((a, b) => trendingScore(b) - trendingScore(a));
  return page(list.map(postDto), 0, 20);
});
route("POST", "/api/posts", ({ body }) => {
  const u = me();
  const title = String(body?.title ?? "").trim();
  if (!title) throw new HttpError(400, "Title is required");
  const p: Post = {
    id: newId(),
    userId: u.id,
    title,
    body: String(body?.body ?? ""),
    createdAt: iso(Date.now()),
    tags: (body?.tags ?? []).map((t: string) => tagDto(t).name),
    assetTags: (body?.assetTags ?? []).map((s: string) => assetTagDto(s).symbol),
    baseLikes: 0,
    likedBy: [],
  };
  db.posts.push(p);
  return postDto(p);
});
route("GET", "/api/posts/:id", (_r, m) => {
  const p = db.posts.find((x) => x.id === Number(m[1]));
  if (!p) throw new HttpError(404, "Post not found");
  return postDto(p);
});
route("DELETE", "/api/posts/:id", (_r, m) => {
  const u = me();
  const p = db.posts.find((x) => x.id === Number(m[1]));
  if (!p) throw new HttpError(404, "Post not found");
  if (p.userId !== u.id) throw new HttpError(403, "You can only delete your own posts");
  db.posts = db.posts.filter((x) => x !== p);
  db.postComments = db.postComments.filter((c) => c.postId !== p.id);
  return null;
});
route("POST", "/api/posts/:id/like", (_r, m) => {
  const u = me();
  const p = db.posts.find((x) => x.id === Number(m[1]));
  if (!p) throw new HttpError(404, "Post not found");
  if (!p.likedBy.includes(u.id)) p.likedBy.push(u.id);
  return null;
});
route("DELETE", "/api/posts/:id/like", (_r, m) => {
  const u = me();
  const p = db.posts.find((x) => x.id === Number(m[1]));
  if (p) p.likedBy = p.likedBy.filter((x) => x !== u.id);
  return null;
});

// ---- post comments ----
function postCommentDto(c: PostComment) {
  const u = userById(c.userId);
  const viewer = db.sessionUserId;
  return {
    id: c.id,
    body: c.body,
    parentCommentId: c.parentId,
    createdAt: c.createdAt,
    userId: u.id,
    username: u.username,
    name: u.name || u.username,
    likeCount: c.baseLikes + c.likedBy.length,
    likedByCurrentUser: viewer != null && c.likedBy.includes(viewer),
    replyCount: db.postComments.filter((x) => x.parentId === c.id).length,
  };
}
route("GET", "/api/posts/:id/comments", (_r, m) =>
  db.postComments
    .filter((c) => c.postId === Number(m[1]))
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .map(postCommentDto),
);
route("POST", "/api/posts/:id/comments", ({ body }, m) => {
  const u = me();
  const text = String(body?.body ?? "").trim();
  if (!text) throw new HttpError(400, "Comment cannot be empty");
  const c: PostComment = {
    id: newId(),
    postId: Number(m[1]),
    userId: u.id,
    body: text,
    parentId: body?.parentCommentId ?? null,
    createdAt: iso(Date.now()),
    baseLikes: 0,
    likedBy: [],
  };
  db.postComments.push(c);
  return postCommentDto(c);
});
route("POST", "/api/posts/:id/comments/:cid/like", (_r, m) => {
  const u = me();
  const c = db.postComments.find((x) => x.id === Number(m[2]));
  if (c && !c.likedBy.includes(u.id)) c.likedBy.push(u.id);
  return null;
});
route("DELETE", "/api/posts/:id/comments/:cid/like", (_r, m) => {
  const u = me();
  const c = db.postComments.find((x) => x.id === Number(m[2]));
  if (c) c.likedBy = c.likedBy.filter((x) => x !== u.id);
  return null;
});

// ---- tags ----
route("GET", "/api/tags", () => db.tags);
route("POST", "/api/tags", ({ body }) => tagDto(String(body?.name ?? "").trim() || "Untitled"));
route("GET", "/api/asset-tags", () => db.assetTags);
route("POST", "/api/asset-tags", ({ body }) => {
  const t = assetTagDto(String(body?.symbol ?? "").trim() || "???");
  if (body?.assetName && !t.assetName) t.assetName = body.assetName;
  return t;
});

// ---- news ----
route("GET", "/api/news/user", ({ params }) => {
  const u = db.users.find((x) => x.id === Number(params?.userId)) ?? me();
  const limit = params?.limit != null ? num(params.limit, 30) : undefined;
  return rankedNews(u, limit);
});
route("GET", "/api/news/asset", ({ params }) => {
  const sym = String(params?.symbol ?? "").toUpperCase();
  const hand = ARTICLES.filter((a) => a.entities.some((e) => e.symbol === sym));
  const list = [...hand, ...generatedArticles(sym)].slice(0, Math.max(4, hand.length));
  return list.map(articleDto).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
});
route("GET", "/api/news/tab", ({ params }) => {
  const tab = String(params?.tab ?? "").toLowerCase();
  const industry = String(params?.industry ?? "").toLowerCase();
  const limit = num(params?.limit, 30);
  const list =
    tab === "industries"
      ? ARTICLES.filter((a) => !industry || a.industry.toLowerCase() === industry)
      : ARTICLES.filter((a) => (a.tabs as string[]).includes(tab));
  return list.slice(0, limit).map(articleDto);
});

// ---- articles ----
route("GET", "/api/articles/:uuid/summary", (_r, m) => {
  const uuid = decodeURIComponent(m[1]);
  const a = findArticle(uuid);
  if (!a) throw new HttpError(404, "Article not found");
  const dto = articleDto(a);
  const scores = a.entities.map((e) => e.sentimentScore);
  return {
    uuid,
    title: a.title,
    url: dto.url,
    summary: a.summary,
    source: a.source,
    publishedAt: dto.publishedAt,
    imageUrl: dto.imageUrl,
    sentimentScore: scores.length ? round(scores.reduce((x, y) => x + y, 0) / scores.length, 3) : null,
  };
});
function articleCommentDto(c: ArticleComment) {
  const u = userById(c.userId);
  return {
    id: c.id,
    body: c.body,
    parentCommentId: c.parentId,
    createdAt: c.createdAt,
    email: u.email,
    // extra fields (not in the real DTO) so the UI can show a name instead of "User"
    userId: u.id,
    username: u.username,
    name: u.name,
  };
}
route("GET", "/api/articles/:uuid/comments", (_r, m) => {
  const uuid = decodeURIComponent(m[1]);
  return db.articleComments
    .filter((c) => c.uuid === uuid)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .map(articleCommentDto);
});
route("POST", "/api/articles/:uuid/comments", ({ body }, m) => {
  const u = me();
  const text = String(body?.body ?? "").trim();
  if (!text) throw new HttpError(400, "Comment cannot be empty");
  const c: ArticleComment = {
    id: newId(),
    uuid: decodeURIComponent(m[1]),
    userId: u.id,
    body: text,
    parentId: body?.parentCommentId ?? null,
    createdAt: iso(Date.now()),
  };
  db.articleComments.push(c);
  return articleCommentDto(c);
});

// ---- saved articles & folders ----
function savedDto(s: SavedArticle) {
  const folders = s.folderIds.map((id) => db.folders.find((f) => f.id === id)).filter(Boolean) as Folder[];
  const a = findArticle(s.uuid);
  return {
    id: s.id,
    uuid: s.uuid,
    url: s.url,
    title: s.title,
    savedAt: s.savedAt,
    imageUrl: s.imageUrl,
    folderId: folders[0]?.id ?? null,
    folderName: folders[0]?.name ?? null,
    folderIcon: folders[0]?.icon ?? null,
    folderIds: folders.map((f) => f.id),
    source: a?.source,
  };
}
const mySaved = () => db.saved.filter((s) => s.userId === me().id);
route("GET", "/api/saved-articles", () => mySaved().sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt)).map(savedDto));
route("POST", "/api/saved-articles", ({ body }) => {
  const u = me();
  const uuid = String(body?.uuid ?? "");
  let s = db.saved.find((x) => x.userId === u.id && x.uuid === uuid);
  if (!s) {
    s = {
      id: newId(),
      userId: u.id,
      uuid,
      url: body?.url ?? articleUrl(uuid),
      title: body?.title ?? findArticle(uuid)?.title ?? "Saved article",
      imageUrl: body?.imageUrl || articleImage(uuid),
      savedAt: iso(Date.now()),
      folderIds: [],
    };
    db.saved.push(s);
  }
  if (body?.folderId != null && !s.folderIds.includes(body.folderId)) s.folderIds.push(body.folderId);
  return null;
});
route("DELETE", "/api/saved-articles/:uuid", (_r, m) => {
  const u = me();
  const uuid = decodeURIComponent(m[1]);
  db.saved = db.saved.filter((x) => !(x.userId === u.id && x.uuid === uuid));
  return null;
});
const savedOrThrow = (uuid: string) => {
  const s = mySaved().find((x) => x.uuid === decodeURIComponent(uuid));
  if (!s) throw new HttpError(404, "Article is not saved");
  return s;
};
route("PATCH", "/api/saved-articles/:uuid/folder", ({ body }, m) => {
  const s = savedOrThrow(m[1]);
  s.folderIds = body?.folderId != null ? [body.folderId] : [];
  return null;
});
route("POST", "/api/saved-articles/:uuid/folders", ({ body }, m) => {
  const s = savedOrThrow(m[1]);
  for (const id of body?.folderIds ?? []) if (!s.folderIds.includes(id)) s.folderIds.push(id);
  return null;
});
route("DELETE", "/api/saved-articles/:uuid/folders", ({ body }, m) => {
  const s = savedOrThrow(m[1]);
  const rm: number[] = body?.folderIds ?? [];
  s.folderIds = s.folderIds.filter((id) => !rm.includes(id));
  return null;
});
route("GET", "/api/saved-folders", () => db.folders.filter((f) => f.userId === me().id).map(({ id, name, icon }) => ({ id, name, icon })));
route("POST", "/api/saved-folders", ({ body }) => {
  const f: Folder = { id: newId(), userId: me().id, name: String(body?.name ?? "New folder"), icon: body?.icon || "gray" };
  db.folders.push(f);
  return { id: f.id, name: f.name, icon: f.icon };
});
route("DELETE", "/api/saved-folders/:id", (_r, m) => {
  const id = Number(m[1]);
  const u = me();
  db.folders = db.folders.filter((f) => !(f.id === id && f.userId === u.id));
  for (const s of db.saved) s.folderIds = s.folderIds.filter((x) => x !== id);
  return null;
});

// ---- watchlist ----
route("GET", "/api/saved-assets", () =>
  db.watchlist
    .filter((w) => w.userId === me().id)
    .map((w) => ({ id: w.id, ticker: w.ticker, assetName: assetInfo(w.ticker).name, savedAt: w.savedAt })),
);
route("POST", "/api/saved-assets", ({ body }) => {
  const u = me();
  const ticker = String(body?.ticker ?? "").toUpperCase();
  if (ticker && !db.watchlist.some((w) => w.userId === u.id && w.ticker === ticker))
    db.watchlist.push({ id: newId(), userId: u.id, ticker, savedAt: iso(Date.now()) });
  return null;
});
route("DELETE", "/api/saved-assets/:ticker", (_r, m) => {
  const u = me();
  const t = decodeURIComponent(m[1]).toUpperCase();
  db.watchlist = db.watchlist.filter((w) => !(w.userId === u.id && w.ticker === t));
  return null;
});

// ---- assets ----
const PERIODS: Period[] = ["1D", "1W", "1M", "3M", "1Y", "All"];
const periodOf = (p: any): Period => (PERIODS.includes(p) ? p : "1D");
route("GET", "/api/asset/value", ({ params }) => series(String(params?.symbol ?? ""), periodOf(params?.period)));
route("POST", "/api/asset/prices", ({ body }) =>
  (Array.isArray(body) ? body : []).map((s: string) => {
    const sym = String(s).toUpperCase();
    const cur = currentPrice(sym);
    const prev = previousClose(sym);
    return { symbol: sym, currentPrice: cur, price1dAgo: prev, pctChange1d: prev ? round(((cur - prev) / prev) * 100, 2) : null };
  }),
);
route("GET", "/api/asset/search", ({ params }) => {
  const q = String(params?.q ?? "").trim().toLowerCase();
  if (!q) return [];
  return ASSETS.filter((a) => a.symbol.toLowerCase().startsWith(q) || a.name.toLowerCase().includes(q))
    .sort((a, b) => Number(b.symbol.toLowerCase().startsWith(q)) - Number(a.symbol.toLowerCase().startsWith(q)))
    .slice(0, 15)
    .map((a) => ({ symbol: a.symbol, name: a.name }));
});

// ---- portfolio ----
route("GET", "/api/portfolio/summary", ({ params }) => summaryFor(userById(Number(params?.userId))));
route("GET", "/api/portfolio/value", ({ params }) => portfolioSeries(userById(Number(params?.userId)), periodOf(params?.period)));
route("POST", "/api/portfolio/allocation", ({ body }) => {
  const u = me();
  const items = (body?.allocations ?? [])
    .map((a: any) => ({ symbol: String(a.symbol).toUpperCase(), allocationPercent: Number(a.allocationPercent) }))
    .filter((a: any) => a.allocationPercent > 0);
  db.allocations[u.id] = items;
  db.snapshots.push({ id: newId(), userId: u.id, createdAt: iso(Date.now()), items });
  return null;
});
route("GET", "/api/portfolio/allocation-history", ({ params }) => {
  const uid = Number(params?.userId);
  const list = db.snapshots.filter((s) => s.userId === uid).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const p = num(params?.page, 0);
  const size = num(params?.size, 20);
  return list.slice(p * size, p * size + size).map(({ id, createdAt, items }) => ({ id, createdAt, items }));
});

// ---- transactions ----
const txDto = ({ userId: _u, ...t }: Tx) => t;
route("POST", "/api/transactions", ({ body }) => {
  const u = me();
  const symbol = String(body?.symbol ?? "").toUpperCase();
  const side = body?.side === "SELL" ? "SELL" : "BUY";
  const quantity = Number(body?.quantity);
  const pricePerUnit = Number(body?.pricePerUnit);
  if (!symbol || !(quantity > 0) || !(pricePerUnit > 0)) throw new HttpError(400, "Symbol, quantity and price are required");
  const executedAt = body?.executedAt ? iso(Math.min(Date.parse(body.executedAt), Date.now())) : iso(Date.now());
  if (side === "SELL") {
    const held = holdingsQty(u.id).get(symbol) ?? 0;
    if (quantity > held + 1e-9) throw new HttpError(400, `You only hold ${round(held, 4)} ${symbol}`);
  }
  const t: Tx = { id: newId(), userId: u.id, symbol, side, quantity, pricePerUnit, executedAt, createdAt: iso(Date.now()) };
  db.txs.push(t);
  return txDto(t);
});
route("GET", "/api/transactions", ({ params }) => {
  const uid = Number(params?.userId);
  const target = userById(uid);
  const viewer = meOrNull();
  if (viewer?.id !== uid && !target.tradesPublic) return [];
  return db.txs
    .filter((t) => t.userId === uid)
    .sort((a, b) => Date.parse(b.executedAt) - Date.parse(a.executedAt))
    .map(txDto);
});

// ---- users ----
route("GET", "/api/user/profile", ({ params }) => {
  const u = userById(Number(params?.userId));
  const viewer = meOrNull();
  const own = viewer?.id === u.id;
  const posts = db.posts.filter((p) => p.userId === u.id).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const pg = page(posts.map(postDto), num(params?.page, 0), num(params?.size, 10));
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    holdings: own || u.holdingsPublic ? summaryFor(u) : [],
    posts: pg.content,
    totalPosts: pg.totalElements,
    totalPages: pg.totalPages,
    followerCount: db.follows.filter(([, b]) => b === u.id).length,
    followingCount: db.follows.filter(([a]) => a === u.id).length,
    followedByCurrentUser: viewer != null && db.follows.some(([a, b]) => a === viewer.id && b === u.id),
    portfolioEntryMode: u.portfolioEntryMode,
    holdingsPublic: u.holdingsPublic,
    tradesPublic: u.tradesPublic,
  };
});
route("GET", "/api/user/privacy", () => {
  const u = me();
  return { holdingsPublic: u.holdingsPublic, tradesPublic: u.tradesPublic };
});
route("PUT", "/api/user/privacy", ({ body }) => {
  const u = me();
  if (body?.holdingsPublic != null) u.holdingsPublic = !!body.holdingsPublic;
  if (body?.tradesPublic != null) u.tradesPublic = !!body.tradesPublic;
  return { holdingsPublic: u.holdingsPublic, tradesPublic: u.tradesPublic };
});
route("GET", "/api/user/portfolio-entry-mode", ({ params }) => ({ portfolioEntryMode: userById(Number(params?.userId)).portfolioEntryMode }));
route("PUT", "/api/user/portfolio-entry-mode", ({ body }) => {
  const u = me();
  const mode = body?.portfolioEntryMode === "percentage" ? "percentage" : "actual";
  if (mode === "percentage" && !(db.allocations[u.id]?.length)) {
    // first switch: derive weights from current holdings so the screens aren't empty
    const actual = summaryFor({ ...u, portfolioEntryMode: "actual" });
    const total = actual.reduce((s: number, h: any) => s + h.totalValue, 0) || 1;
    db.allocations[u.id] = actual.map((h: any) => ({ symbol: h.symbol, allocationPercent: Math.round((h.totalValue / total) * 100) }));
  }
  u.portfolioEntryMode = mode;
  return { portfolioEntryMode: mode };
});
route("POST", "/api/user/follow", ({ params }) => {
  const u = me();
  const target = userById(Number(params?.userId));
  if (target.id !== u.id && !db.follows.some(([a, b]) => a === u.id && b === target.id)) db.follows.push([u.id, target.id]);
  return null;
});
route("DELETE", "/api/user/follow", ({ params }) => {
  const u = me();
  const t = Number(params?.userId);
  db.follows = db.follows.filter(([a, b]) => !(a === u.id && b === t));
  return null;
});
const summaryUser = (u: User) => ({ id: u.id, username: u.username, name: u.name });
route("GET", "/api/user/following", ({ params }) => followingIds(Number(params?.userId)).map((id) => summaryUser(userById(id))));
route("GET", "/api/user/followers", ({ params }) =>
  db.follows.filter(([, b]) => b === Number(params?.userId)).map(([a]) => summaryUser(userById(a))),
);

// ---- profile pictures (S3 in the real app) ----
route("GET", "/api/s3/upload-url", ({ params }) => `mock-upload://${Number(params?.userId)}`);
route("GET", "/api/s3/profile-url", ({ params }) => db.users.find((u) => u.id === Number(params?.userId))?.avatar ?? "");

/** Called by api.tsx instead of PUTting to S3. */
export function setMockAvatar(userId: number, dataUrl: string) {
  const u = db.users.find((x) => x.id === userId);
  if (u) {
    u.avatar = dataUrl;
    persist();
  }
}

/** Called by api.tsx at startup when a demo token survived a reload. */
export function mockRestoreSession(token: string | null) {
  const m = /^demo-token-(\d+)$/.exec(token ?? "");
  const id = m ? Number(m[1]) : null;
  if (id != null && db.users.some((u) => u.id === id)) {
    db.sessionUserId = id;
    persist();
    return true;
  }
  return false;
}

/** Called by api.tsx on logout so the session is cleared but the demo data is kept. */
export function mockLogout() {
  db.sessionUserId = null;
  persist();
}

// ---------------------------------------------------------------------------
// axios adapter
// ---------------------------------------------------------------------------

function parseBody(data: any) {
  if (data == null || data === "") return undefined;
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }
  return data;
}

export async function mockAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const method = (config.method ?? "get").toUpperCase();
  const rawUrl = config.url ?? "";
  const [pathPart, qs] = rawUrl.replace(/^https?:\/\/[^/]+/, "").split("?");
  const params = { ...Object.fromEntries(new URLSearchParams(qs ?? "")), ...(config.params ?? {}) };
  const body = parseBody(config.data);

  // a little latency so loading states are visible, like the real app
  await new Promise((r) => setTimeout(r, 120 + (hashString(pathPart) % 180)));

  const respond = (status: number, data: any): AxiosResponse => ({
    data,
    status,
    statusText: status < 400 ? "OK" : "Error",
    headers: { "content-type": "application/json", "x-marketroom-mock": "1" },
    config,
    request: { mock: true },
  });

  for (const [m, re, h] of routes) {
    if (m !== method) continue;
    const match = pathPart.match(re);
    if (!match) continue;
    try {
      const data = h({ method, path: pathPart, params, body }, match);
      if (method !== "GET") persist();
      // round-trip through JSON so callers can't mutate the database by reference
      return respond(200, data == null ? "" : JSON.parse(JSON.stringify(data)));
    } catch (e: any) {
      const status = e instanceof HttpError ? e.status : 500;
      const res = respond(status, { message: e?.message ?? "Mock server error" });
      throw new AxiosError(e?.message, String(status), config, res.request, res);
    }
  }
  const res = respond(404, { message: `No mock for ${method} ${pathPart}` });
  throw new AxiosError(res.data.message, "404", config, res.request, res);
}
