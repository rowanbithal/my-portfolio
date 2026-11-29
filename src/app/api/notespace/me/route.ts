import { getDemoUser } from "@/lib/notespace/identity";
import { error, json } from "@/lib/notespace/service";
import { getStore } from "@/lib/notespace/store";
import {
  CLOSE_HOUR,
  HORIZON_DAYS,
  londonParts,
  MAX_HOURS,
  OPEN_HOUR,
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
      nowHour: now.hour,
      openHour: OPEN_HOUR,
      closeHour: CLOSE_HOUR,
      maxHours: MAX_HOURS,
      horizonDays: HORIZON_DAYS,
    };
    return json(body);
  } catch (e) {
    console.error("[notespace] me", e);
    return error("Something went wrong.", 500);
  }
}
