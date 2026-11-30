import type { BookingDTO, MeResponse, Room, StatsResponse } from "@/lib/notespace/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/notespace${path}`, { cache: "no-store", ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "Something went wrong.", res.status);
  return data as T;
}

export const api = {
  me: () => call<MeResponse>("/me"),
  rooms: () => call<{ rooms: Room[] }>("/rooms").then((d) => d.rooms),
  week: (from: string, to: string) =>
    call<{ bookings: BookingDTO[] }>(`/bookings?from=${from}&to=${to}`).then((d) => d.bookings),
  mine: () => call<{ bookings: BookingDTO[] }>("/bookings?mine=1").then((d) => d.bookings),
  stats: () => call<StatsResponse>("/stats"),
  /** start/end are "HH:MM" UK time on `date`. */
  book: (input: { roomId: string; date: string; start: string; end: string; purpose: string }) =>
    call<{ booking: BookingDTO }>("/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }).then((d) => d.booking),
  cancel: (id: string) =>
    call<{ ok: true }>(`/bookings/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
