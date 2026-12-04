/*
 * The Agent Lab's real tools. Every call here hits the same code the demos
 * use: the NoteSpace REST API, the exported house-price Random Forest and
 * the firewall engine. Runs in the browser.
 */

import { emptyState, execute, type FirewallState } from "@/app/projects/firewall/lib/firewall";
import { displayBorough, predict, type HousePriceModel } from "@/app/projects/house-prices/model";
import type { Args, Json, ToolResult, Tools } from "./planner";
import { search, type KnowledgeDoc } from "./search";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });
/** Same rounding as the estimator page. */
function roundPrice(n: number) {
  const step = n >= 1_000_000 ? 10_000 : 5_000;
  return Math.round(n / step) * step;
}

async function http(method: "GET" | "POST", url: string, body?: Args): Promise<{ status: number; data: Json }> {
  const res = await fetch(url, {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json().catch(() => ({ error: `Non-JSON response (HTTP ${res.status})` }))) as Json;
  return { status: res.status, data };
}

const errorOf = (d: Json) =>
  d && typeof d === "object" && !Array.isArray(d) && typeof d.error === "string" ? d.error : "Request failed";

let modelPromise: Promise<HousePriceModel> | null = null;
function loadModel(): Promise<HousePriceModel> {
  modelPromise ??= fetch("/models/house-prices.json").then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json() as Promise<HousePriceModel>;
  });
  modelPromise.catch(() => (modelPromise = null));
  return modelPromise;
}

let indexPromise: Promise<KnowledgeDoc[]> | null = null;
function loadIndex(): Promise<KnowledgeDoc[]> {
  indexPromise ??= fetch("/lab/knowledge").then(async (r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return ((await r.json()) as { docs: KnowledgeDoc[] }).docs;
  });
  indexPromise.catch(() => (indexPromise = null));
  return indexPromise;
}

/** A fresh tool set per run (the firewall table starts empty each time). */
export function createTools(): Tools {
  let fw: FirewallState = emptyState();

  return {
    "notespace.get_context": {
      name: "notespace.get_context",
      description: "Today's date and time in London, opening hours and booking limits.",
      endpoint: "GET /api/notespace/me",
      effect: "read",
      async run() {
        const { status, data } = await http("GET", "/api/notespace/me");
        const ok = status === 200;
        const d = data as { today?: string; nowMin?: number };
        return { ok, status, data, summary: ok ? `Today is ${d.today}` : errorOf(data) };
      },
    },
    "notespace.list_rooms": {
      name: "notespace.list_rooms",
      description: "Every practice room with its capacity and equipment.",
      endpoint: "GET /api/notespace/rooms",
      effect: "read",
      async run() {
        const { status, data } = await http("GET", "/api/notespace/rooms");
        const ok = status === 200;
        const n = ok ? (data as { rooms: unknown[] }).rooms.length : 0;
        return { ok, status, data, summary: ok ? `${n} rooms` : errorOf(data) };
      },
    },
    "notespace.list_bookings": {
      name: "notespace.list_bookings",
      description: "Bookings between two dates (inclusive, max 31 days).",
      endpoint: "GET /api/notespace/bookings?from=&to=",
      effect: "read",
      async run(args) {
        const q = new URLSearchParams({ from: String(args.from), to: String(args.to) });
        const { status, data } = await http("GET", `/api/notespace/bookings?${q}`);
        const ok = status === 200;
        // Trim each booking to the fields the planner reads, so the trace stays legible.
        const slim = ok
          ? {
              bookings: (data as { bookings: Record<string, Json>[] }).bookings.map((b) => ({
                roomId: b.roomId,
                date: b.date,
                startMin: b.startMin,
                endMin: b.endMin,
                mine: b.mine,
              })),
            }
          : data;
        const n = ok ? (slim as { bookings: unknown[] }).bookings.length : 0;
        return { ok, status, data: slim, summary: ok ? `${n} booking${n === 1 ? "" : "s"}` : errorOf(data) };
      },
    },
    "notespace.create_booking": {
      name: "notespace.create_booking",
      description: "Create a booking for you. Changes real data, so it needs your approval.",
      endpoint: "POST /api/notespace/bookings",
      effect: "write",
      async run(args) {
        const { status, data } = await http("POST", "/api/notespace/bookings", args);
        const ok = status === 201;
        return { ok, status, data, summary: ok ? "Booking created" : errorOf(data) };
      },
    },
    "house_prices.describe_model": {
      name: "house_prices.describe_model",
      description: "Load the Random Forest and list what it can see.",
      endpoint: "GET /models/house-prices.json",
      effect: "read",
      async run(args) {
        const m = await loadModel();
        const features = [
          ...m.preprocessing.categorical.map((c) => c.name),
          m.preprocessing.postcode.name,
          ...m.preprocessing.numeric.map((n) => n.name),
        ];
        const data: Record<string, Json> = {
          features,
          trained_rows: m.meta.trained_rows,
          data_period: m.meta.data_period,
          n_estimators: m.meta.n_estimators,
          metrics: {
            median_ae: m.metrics.median_ae,
            mape_median: m.metrics.mape_median,
            within_20pct: m.metrics.within_20pct,
          },
          boroughs: Object.keys(m.meta.borough_districts),
        };
        if (typeof args.borough === "string") data.districts = m.meta.borough_districts[args.borough] ?? [];
        if (typeof args.district === "string") {
          const d = args.district;
          data.district_boroughs = Object.entries(m.meta.borough_districts)
            .filter(([, ds]) => ds.includes(d))
            .map(([b]) => b);
        }
        return { ok: true, status: 200, data, summary: `${features.length} features, ${m.trees.length} trees` };
      },
    },
    "house_prices.predict": {
      name: "house_prices.predict",
      description: "Run the forest in the browser (same code as the estimator page).",
      endpoint: "in-browser · model.ts predict()",
      effect: "read",
      async run(args) {
        const m = await loadModel();
        const r = predict(m, {
          borough: args.borough as string,
          property_type: args.property_type as string,
          tenure: args.tenure as string,
          new_build: args.new_build as string,
          postcode_district: (args.postcode_district as string | null) ?? null,
          month: args.month as number,
        });
        const display = gbp.format(roundPrice(r.price));
        return {
          ok: true,
          status: null,
          data: {
            price: Math.round(r.price),
            display,
            low_display: gbp.format(roundPrice(r.low)),
            high_display: gbp.format(roundPrice(r.high)),
            trees: r.perTree.length,
            postcode_bucket: r.postcodeBucket,
            borough: displayBorough(String(args.borough)),
          },
          summary: display,
        };
      },
    },
    "firewall.execute": {
      name: "firewall.execute",
      description: "Send one protocol line (A / C / D / L) to the firewall engine.",
      endpoint: "in-browser · firewall.ts execute()",
      effect: "read",
      async run(args) {
        const r = execute(fw, String(args.request));
        fw = r.state;
        const rules = fw.rules.map((e) => e.rule.text);
        return {
          ok: true,
          status: null,
          data: { request: String(args.request), response: r.output || "(empty table)", rules },
          summary: r.output.split("\n")[0] || "(empty table)",
        };
      },
    },
    "site.search": {
      name: "site.search",
      description: "Keyword search over projects, the About page and blog posts.",
      endpoint: "GET /lab/knowledge + in-browser ranking",
      effect: "read",
      async run(args) {
        const docs = await loadIndex();
        const hits = search(docs, String(args.query), Number(args.limit) || 3);
        return {
          ok: true,
          status: 200,
          data: { indexed: docs.length, hits: hits as unknown as Json },
          summary: `${hits.length} hit${hits.length === 1 ? "" : "s"} of ${docs.length} docs`,
        };
      },
    },
  };
}

/** Tool metadata for the UI (no closures). */
export const TOOL_INFO = Object.values(createTools()).map(({ name, description, endpoint, effect }) => ({
  name,
  description,
  endpoint,
  effect,
}));
