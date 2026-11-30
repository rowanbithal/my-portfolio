import { getDemoUser } from "@/lib/notespace/identity";
import { checkBookingRateLimit, clientIp } from "@/lib/notespace/rate-limit";
import { error, json, rangeFor, toDTO, validateBooking } from "@/lib/notespace/service";
import { BookingConflictError, getStore } from "@/lib/notespace/store";
import { diffDays, isDateString } from "@/lib/notespace/time";

/**
 * GET /api/notespace/bookings?from=YYYY-MM-DD&to=YYYY-MM-DD  -> bookings in range (max 31 days)
 * GET /api/notespace/bookings?mine=1                         -> your upcoming bookings
 */
export async function GET(req: Request) {
  try {
    const [user, store] = await Promise.all([getDemoUser(), getStore()]);
    const params = new URL(req.url).searchParams;

    if (params.get("mine")) {
      const rows = await store.listUserBookings(user.id, new Date());
      return json({ bookings: rows.map((b) => toDTO(b, user.id)) });
    }

    const from = params.get("from");
    const to = params.get("to");
    if (!isDateString(from) || !isDateString(to)) {
      return error("from and to must be YYYY-MM-DD dates.", 400);
    }
    const span = diffDays(to, from);
    if (span < 0 || span > 31) return error("Range must be 0 to 31 days.", 400);

    const range = rangeFor(from, to);
    const rows = await store.listBookings(range.from, range.to);
    return json({ bookings: rows.map((b) => toDTO(b, user.id)) });
  } catch (e) {
    console.error("[notespace] list bookings", e);
    return error("Something went wrong.", 500);
  }
}

/** POST { roomId, date: "YYYY-MM-DD", start: "HH:MM", end: "HH:MM", purpose? } (UK time) */
export async function POST(req: Request) {
  try {
    if (!req.headers.get("content-type")?.includes("application/json")) {
      return error("Expected a JSON body.", 415);
    }
    const body = await req.json().catch(() => null);
    const [user, store] = await Promise.all([getDemoUser(), getStore()]);

    const result = validateBooking(body, await store.listRooms());
    if (!result.ok) return error(result.error, 400);

    const limited = await checkBookingRateLimit(store, user.id, clientIp(req));
    if (limited) return error(limited, 429);

    const v = result.value;
    const row = await store.createBooking({
      id: crypto.randomUUID(),
      roomId: v.roomId,
      userId: user.id,
      userName: user.name,
      purpose: v.purpose,
      startsAt: v.startsAt,
      endsAt: v.endsAt,
      isSeed: false,
    });
    return json({ booking: toDTO(row, user.id) }, 201);
  } catch (e) {
    if (e instanceof BookingConflictError) return error(e.message, 409);
    console.error("[notespace] create booking", e);
    return error("Something went wrong.", 500);
  }
}
