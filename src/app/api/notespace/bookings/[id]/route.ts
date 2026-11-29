import { getDemoUser } from "@/lib/notespace/identity";
import { error, json } from "@/lib/notespace/service";
import { getStore } from "@/lib/notespace/store";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/notespace/bookings/[id]">) {
  try {
    const { id } = await ctx.params;
    if (!id || id.length > 100) return error("Booking not found.", 404);
    const [user, store] = await Promise.all([getDemoUser(), getStore()]);
    const result = await store.cancelBooking(id, user.id, new Date());
    if (result === "not_found") return error("Booking not found.", 404);
    if (result === "forbidden") return error("You can only cancel your own bookings.", 403);
    return json({ ok: true });
  } catch (e) {
    console.error("[notespace] cancel booking", e);
    return error("Something went wrong.", 500);
  }
}
