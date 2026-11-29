// Deterministic synthetic price history for the MarketRoom web demo.
// Every value depends only on (symbol, calendar day), so charts are stable
// across reloads and between users, and nothing is fetched from a market-data API.

export type AssetInfo = {
  symbol: string;
  name: string;
  type: "SHARE" | "ETF" | "INDEX";
  industry: string;
  /** Approximate price on the anchor date; the generated series is scaled to hit it. */
  anchorPrice: number;
  /** Expected annual log-return. */
  drift: number;
  /** Daily volatility (stdev of daily log-return). */
  vol: number;
};

export const ASSETS: AssetInfo[] = [
  { symbol: "AAPL", name: "Apple Inc.", type: "SHARE", industry: "Technology", anchorPrice: 228, drift: 0.14, vol: 0.016 },
  { symbol: "NVDA", name: "NVIDIA Corporation", type: "SHARE", industry: "Technology", anchorPrice: 172, drift: 0.38, vol: 0.029 },
  { symbol: "MSFT", name: "Microsoft Corporation", type: "SHARE", industry: "Technology", anchorPrice: 431, drift: 0.16, vol: 0.015 },
  { symbol: "GOOGL", name: "Alphabet Inc. Class A", type: "SHARE", industry: "Technology", anchorPrice: 181, drift: 0.15, vol: 0.018 },
  { symbol: "AMZN", name: "Amazon.com, Inc.", type: "SHARE", industry: "Consumer Cyclical", anchorPrice: 214, drift: 0.17, vol: 0.019 },
  { symbol: "META", name: "Meta Platforms, Inc.", type: "SHARE", industry: "Technology", anchorPrice: 612, drift: 0.24, vol: 0.022 },
  { symbol: "TSLA", name: "Tesla, Inc.", type: "SHARE", industry: "Consumer Cyclical", anchorPrice: 287, drift: 0.12, vol: 0.034 },
  { symbol: "AMD", name: "Advanced Micro Devices, Inc.", type: "SHARE", industry: "Technology", anchorPrice: 158, drift: 0.2, vol: 0.028 },
  { symbol: "NFLX", name: "Netflix, Inc.", type: "SHARE", industry: "Communication Services", anchorPrice: 905, drift: 0.22, vol: 0.021 },
  { symbol: "PLTR", name: "Palantir Technologies Inc.", type: "SHARE", industry: "Technology", anchorPrice: 84, drift: 0.45, vol: 0.038 },
  { symbol: "INTC", name: "Intel Corporation", type: "SHARE", industry: "Technology", anchorPrice: 22, drift: -0.08, vol: 0.026 },
  { symbol: "ORCL", name: "Oracle Corporation", type: "SHARE", industry: "Technology", anchorPrice: 176, drift: 0.2, vol: 0.02 },
  { symbol: "CRM", name: "Salesforce, Inc.", type: "SHARE", industry: "Technology", anchorPrice: 289, drift: 0.1, vol: 0.02 },
  { symbol: "UBER", name: "Uber Technologies, Inc.", type: "SHARE", industry: "Technology", anchorPrice: 76, drift: 0.18, vol: 0.024 },
  { symbol: "SHOP", name: "Shopify Inc.", type: "SHARE", industry: "Technology", anchorPrice: 104, drift: 0.16, vol: 0.031 },
  { symbol: "COIN", name: "Coinbase Global, Inc.", type: "SHARE", industry: "Finance", anchorPrice: 247, drift: 0.2, vol: 0.042 },
  { symbol: "JPM", name: "JPMorgan Chase & Co.", type: "SHARE", industry: "Finance", anchorPrice: 243, drift: 0.13, vol: 0.013 },
  { symbol: "BAC", name: "Bank of America Corporation", type: "SHARE", industry: "Finance", anchorPrice: 45, drift: 0.08, vol: 0.016 },
  { symbol: "GS", name: "The Goldman Sachs Group, Inc.", type: "SHARE", industry: "Finance", anchorPrice: 567, drift: 0.14, vol: 0.016 },
  { symbol: "V", name: "Visa Inc.", type: "SHARE", industry: "Finance", anchorPrice: 312, drift: 0.12, vol: 0.011 },
  { symbol: "MA", name: "Mastercard Incorporated", type: "SHARE", industry: "Finance", anchorPrice: 528, drift: 0.12, vol: 0.012 },
  { symbol: "BRK.B", name: "Berkshire Hathaway Inc. Class B", type: "SHARE", industry: "Finance", anchorPrice: 472, drift: 0.11, vol: 0.009 },
  { symbol: "XOM", name: "Exxon Mobil Corporation", type: "SHARE", industry: "Energy", anchorPrice: 116, drift: 0.05, vol: 0.015 },
  { symbol: "CVX", name: "Chevron Corporation", type: "SHARE", industry: "Energy", anchorPrice: 154, drift: 0.04, vol: 0.015 },
  { symbol: "JNJ", name: "Johnson & Johnson", type: "SHARE", industry: "Healthcare", anchorPrice: 158, drift: 0.03, vol: 0.01 },
  { symbol: "PFE", name: "Pfizer Inc.", type: "SHARE", industry: "Healthcare", anchorPrice: 27, drift: -0.05, vol: 0.016 },
  { symbol: "UNH", name: "UnitedHealth Group Incorporated", type: "SHARE", industry: "Healthcare", anchorPrice: 512, drift: 0.04, vol: 0.017 },
  { symbol: "LLY", name: "Eli Lilly and Company", type: "SHARE", industry: "Healthcare", anchorPrice: 812, drift: 0.3, vol: 0.02 },
  { symbol: "KO", name: "The Coca-Cola Company", type: "SHARE", industry: "Consumer Defensive", anchorPrice: 69, drift: 0.05, vol: 0.009 },
  { symbol: "PEP", name: "PepsiCo, Inc.", type: "SHARE", industry: "Consumer Defensive", anchorPrice: 158, drift: 0.02, vol: 0.01 },
  { symbol: "DIS", name: "The Walt Disney Company", type: "SHARE", industry: "Communication Services", anchorPrice: 112, drift: 0.04, vol: 0.017 },
  { symbol: "NKE", name: "NIKE, Inc.", type: "SHARE", industry: "Consumer Cyclical", anchorPrice: 74, drift: -0.04, vol: 0.019 },
  { symbol: "SPY", name: "SPDR S&P 500 ETF Trust", type: "ETF", industry: "Finance", anchorPrice: 584, drift: 0.11, vol: 0.009 },
  { symbol: "QQQ", name: "Invesco QQQ Trust", type: "ETF", industry: "Technology", anchorPrice: 505, drift: 0.14, vol: 0.012 },
  { symbol: "VUSA", name: "Vanguard S&P 500 UCITS ETF", type: "ETF", industry: "Finance", anchorPrice: 85.4, drift: 0.11, vol: 0.009 },
  { symbol: "VWRL", name: "Vanguard FTSE All-World UCITS ETF", type: "ETF", industry: "Finance", anchorPrice: 102.2, drift: 0.09, vol: 0.008 },
  { symbol: "EQQQ", name: "Invesco EQQQ Nasdaq-100 UCITS ETF", type: "ETF", industry: "Technology", anchorPrice: 42.6, drift: 0.14, vol: 0.012 },
];

const ASSET_BY_SYMBOL = new Map(ASSETS.map((a) => [a.symbol, a]));

/** Fallback for symbols that are not in the catalogue (e.g. typed into an asset tag). */
export function assetInfo(symbol: string): AssetInfo {
  const sym = symbol.toUpperCase();
  const known = ASSET_BY_SYMBOL.get(sym);
  if (known) return known;
  const h = hashString(sym);
  return {
    symbol: sym,
    name: sym,
    type: "SHARE",
    industry: "Other",
    anchorPrice: 20 + (h % 380),
    drift: ((h >> 3) % 25) / 100 - 0.05,
    vol: 0.014 + ((h >> 7) % 20) / 1000,
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number) {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const DAY_MS = 86_400_000;
const START_UTC = Date.UTC(2022, 0, 3); // first trading day of the synthetic history
const ANCHOR_UTC = Date.UTC(2026, 2, 2); // series is scaled so the close here == anchorPrice
// US session in UTC (ignoring DST, close enough for a demo): 14:30 -> 21:00
const OPEN_MIN = 14 * 60 + 30;
const CLOSE_MIN = 21 * 60;
const INTRADAY_STEP_MIN = 5;

function dayStart(ms: number) {
  return Math.floor(ms / DAY_MS) * DAY_MS;
}
function isTradingDay(dayMs: number) {
  const dow = new Date(dayMs).getUTCDay();
  return dow !== 0 && dow !== 6;
}

type Daily = { days: number[]; closes: number[]; index: Map<number, number> };
const dailyCache = new Map<string, Daily>();

/** Daily closes for every trading day from START up to (and including) today. */
function daily(symbol: string): Daily {
  const today = dayStart(Date.now());
  const key = `${symbol}:${today}`;
  const hit = dailyCache.get(key);
  if (hit) return hit;

  const info = assetInfo(symbol);
  const rand = mulberry32(hashString(`daily:${info.symbol}`));
  const mu = info.drift / 252 - (info.vol * info.vol) / 2;

  const days: number[] = [];
  const logs: number[] = [];
  let lp = 0;
  let anchorLog = 0;
  // Add a slow "regime" component so charts have visible trends, not just noise.
  let regime = 0;
  const end = Math.max(today, ANCHOR_UTC);
  for (let d = START_UTC; d <= end; d += DAY_MS) {
    if (!isTradingDay(d)) continue;
    regime = regime * 0.985 + gaussian(rand) * info.vol * 0.012;
    lp += mu + regime + gaussian(rand) * info.vol;
    if (d <= ANCHOR_UTC) anchorLog = lp;
    if (d <= today) {
      days.push(d);
      logs.push(lp);
    }
  }
  const scale = Math.log(info.anchorPrice) - anchorLog;
  const closes = logs.map((l) => round2(Math.exp(l + scale)));
  const index = new Map(days.map((d, i) => [d, i]));
  const out = { days, closes, index };
  dailyCache.set(key, out);
  return out;
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export type Point = { t: number; value: number };

/** 5-minute bars for one trading day, bridging previous close -> that day's close. */
function intraday(symbol: string, dayMs: number, upToMs = Infinity): Point[] {
  const d = daily(symbol);
  const i = d.index.get(dayMs);
  if (i == null) return [];
  const prev = i > 0 ? d.closes[i - 1] : d.closes[i];
  const close = d.closes[i];
  const info = assetInfo(symbol);
  const rand = mulberry32(hashString(`intra:${info.symbol}:${dayMs}`));
  const n = (CLOSE_MIN - OPEN_MIN) / INTRADAY_STEP_MIN;
  // random walk, then pin both ends (Brownian bridge)
  const walk: number[] = [0];
  const stepVol = info.vol / Math.sqrt(n);
  for (let k = 1; k <= n; k++) walk.push(walk[k - 1] + gaussian(rand) * stepVol);
  const a = Math.log(prev);
  const b = Math.log(close);
  const pts: Point[] = [];
  for (let k = 0; k <= n; k++) {
    const frac = k / n;
    const bridged = walk[k] - frac * walk[n];
    const t = dayMs + (OPEN_MIN + k * INTRADAY_STEP_MIN) * 60_000;
    if (t > upToMs) break;
    pts.push({ t, value: round2(Math.exp(a + (b - a) * frac + bridged)) });
  }
  return pts;
}

/** The trading day whose session the "1D" view shows (today if it has opened, else the previous one). */
function sessionDay(now = Date.now()): number {
  let d = dayStart(now);
  const minutes = (now - d) / 60_000;
  if (!isTradingDay(d) || minutes < OPEN_MIN) {
    do d -= DAY_MS;
    while (!isTradingDay(d));
  }
  return d;
}

export type Period = "1D" | "1W" | "1M" | "3M" | "1Y" | "All";

export function series(symbol: string, period: Period): Point[] {
  const now = Date.now();
  const sym = symbol.toUpperCase();
  const d = daily(sym);
  if (period === "1D") return intraday(sym, sessionDay(now), now);
  if (period === "1W") {
    const out: Point[] = [];
    const last = sessionDay(now);
    const idx = d.index.get(last) ?? d.days.length - 1;
    for (let i = Math.max(0, idx - 4); i <= idx; i++) {
      const bars = intraday(sym, d.days[i], now);
      for (let k = 0; k < bars.length; k += 6) out.push(bars[k]); // ~30 min
      if (bars.length) out.push(bars[bars.length - 1]);
    }
    return out;
  }
  const spanDays = period === "1M" ? 31 : period === "3M" ? 92 : period === "1Y" ? 366 : Infinity;
  const from = now - spanDays * DAY_MS;
  const out: Point[] = [];
  const step = period === "All" ? 5 : 1; // weekly for All
  for (let i = 0; i < d.days.length; i++) {
    if (d.days[i] < from) continue;
    if (step > 1 && i % step !== 0 && i !== d.days.length - 1) continue;
    out.push({ t: d.days[i] + CLOSE_MIN * 60_000, value: d.closes[i] });
  }
  // make the last point the live price so all periods agree
  const live = currentPrice(sym);
  if (out.length) out[out.length - 1] = { t: Math.min(now, out[out.length - 1].t), value: live };
  return out;
}

/** Latest price (last 5-minute bar of the current/most recent session). */
export function currentPrice(symbol: string): number {
  const bars = intraday(symbol.toUpperCase(), sessionDay(), Date.now());
  if (bars.length) return bars[bars.length - 1].value;
  const d = daily(symbol.toUpperCase());
  return d.closes[d.closes.length - 1];
}

export function previousClose(symbol: string): number {
  const d = daily(symbol.toUpperCase());
  const idx = d.index.get(sessionDay()) ?? d.days.length - 1;
  return d.closes[Math.max(0, idx - 1)];
}

/** Close on (or the last trading day before) a given timestamp. */
export function priceAt(symbol: string, ms: number): number {
  const d = daily(symbol.toUpperCase());
  let day = dayStart(ms);
  for (let guard = 0; guard < 10; guard++) {
    const i = d.index.get(day);
    if (i != null) return d.closes[i];
    day -= DAY_MS;
  }
  return d.closes[0];
}
