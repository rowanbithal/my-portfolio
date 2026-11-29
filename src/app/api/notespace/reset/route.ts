import { createHash, timingSafeEqual } from "node:crypto";
import { error, json } from "@/lib/notespace/service";
import { getStore } from "@/lib/notespace/store";

const digest = (s: string) => createHash("sha256").update(s).digest();

/**
 * POST /api/notespace/reset[?mode=full]
 * Authorization: Bearer $NOTESPACE_RESET_TOKEN
 *
 * Default (prune): removes finished seed bookings and visitor bookings that
 * ended over a day ago, then tops up seed data. mode=full wipes all bookings
 * and reseeds. Point a daily cron at it to keep the demo fresh.
 */
export async function POST(req: Request) {
  const token = process.env.NOTESPACE_RESET_TOKEN;
  if (!token) return error("Reset is disabled.", 404);

  const auth = req.headers.get("authorization") ?? "";
  const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!given || !timingSafeEqual(digest(given), digest(token))) {
    return error("Unauthorised.", 401);
  }

  try {
    const mode = new URL(req.url).searchParams.get("mode") === "full" ? "full" : "prune";
    const store = await getStore();
    const result = await store.reset(mode);
    return json({ mode, store: store.mode, ...result });
  } catch (e) {
    console.error("[notespace] reset", e);
    return error("Something went wrong.", 500);
  }
}
