import { getDemoUser } from "@/lib/notespace/identity";
import { error, json } from "@/lib/notespace/service";
import { getStore } from "@/lib/notespace/store";
import {
  CLOSE_MIN,
  HORIZON_DAYS,
  londonParts,
  MAX_BOOKING_MIN,
  MIN_BOOKING_MIN,
  OPEN_MIN,
  SLOT_MIN,
} from "@/lib/notespace/time";
import type { MeResponse } from "@/lib/notespace/types";

export async function GET() {
  try {
    const [user, store] = await Promise.all([getDemoUser(), getStore()]);
    const now = londonParts(new Date());
    const body: MeResponse = {
      user: { name: user.name },
      mode: store.mode,
      today: now.date,
      nowMin: now.hour * 60 + now.minute,
      openMin: OPEN_MIN,
      closeMin: CLOSE_MIN,
      slotMin: SLOT_MIN,
      minBookingMin: MIN_BOOKING_MIN,
      maxBookingMin: MAX_BOOKING_MIN,
      horizonDays: HORIZON_DAYS,
    };
    return json(body);
  } catch (e) {
    console.error("[notespace] me", e);
    return error("Something went wrong.", 500);
  }
}
