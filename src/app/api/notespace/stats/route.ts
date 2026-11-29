import { getDemoUser } from "@/lib/notespace/identity";
import { computeStats, error, json, rangeFor } from "@/lib/notespace/service";
import { getStore } from "@/lib/notespace/store";
import { addDays, HORIZON_DAYS, londonToday } from "@/lib/notespace/time";

export async function GET() {
  try {
    const [user, store] = await Promise.all([getDemoUser(), getStore()]);
    const now = new Date();
    const today = londonToday(now);
    const range = rangeFor(today, addDays(today, HORIZON_DAYS - 1));
    const [rooms, bookings] = await Promise.all([
      store.listRooms(),
      store.listBookings(range.from, range.to),
    ]);
    return json(computeStats(rooms, bookings, user.id, now));
  } catch (e) {
    console.error("[notespace] stats", e);
    return error("Something went wrong.", 500);
  }
}
