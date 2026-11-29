import { error, json } from "@/lib/notespace/service";
import { getStore } from "@/lib/notespace/store";

export async function GET() {
  try {
    const store = await getStore();
    return json({ rooms: await store.listRooms() });
  } catch (e) {
    console.error("[notespace] rooms", e);
    return error("Something went wrong.", 500);
  }
}
