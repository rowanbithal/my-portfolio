import type { NoteSpaceStore } from "./store";

// Two layers of spam protection for booking creation:
//  1. Per demo user (cookie), counted from the bookings table itself, so it
//     holds across serverless instances.
//  2. Per IP, best-effort in-memory sliding window, which catches clients
//     that drop the cookie to get a fresh identity.

export const USER_LIMIT_PER_HOUR = 10;
export const USER_MAX_UPCOMING = 6;
const IP_LIMIT_PER_HOUR = 30;
const HOUR = 60 * 60 * 1000;

const g = globalThis as unknown as { __notespaceIpHits?: Map<string, number[]> };
const ipHits: Map<string, number[]> = (g.__notespaceIpHits ??= new Map());

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] || req.headers.get("x-real-ip") || "local").trim();
}

function hitIp(ip: string, now: number): boolean {
  const recent = (ipHits.get(ip) ?? []).filter((t) => now - t < HOUR);
  if (recent.length >= IP_LIMIT_PER_HOUR) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  if (ipHits.size > 5000) {
    for (const [k, v] of ipHits) if (!v.some((t) => now - t < HOUR)) ipHits.delete(k);
  }
  return true;
}

/** Returns an error message if the request should be rejected, else null. */
export async function checkBookingRateLimit(
  store: NoteSpaceStore,
  userId: string,
  ip: string,
  now = new Date(),
): Promise<string | null> {
  const [created, upcoming] = await Promise.all([
    store.countCreatedSince(userId, new Date(now.getTime() - HOUR)),
    store.countUpcoming(userId, now),
  ]);
  if (upcoming >= USER_MAX_UPCOMING) {
    return `Demo users can hold up to ${USER_MAX_UPCOMING} upcoming bookings. Cancel one to book another.`;
  }
  if (created >= USER_LIMIT_PER_HOUR) {
    return "You're booking a little fast. Try again later.";
  }
  if (!hitIp(ip, now.getTime())) {
    return "Too many bookings from this network. Try again later.";
  }
  return null;
}
