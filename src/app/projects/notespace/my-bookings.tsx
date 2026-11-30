"use client";

import { useState } from "react";
import { durationLabel, formatDayLabel, rangeLabel } from "@/lib/notespace/time";
import type { BookingDTO, Room } from "@/lib/notespace/types";

type Props = {
  bookings: BookingDTO[];
  rooms: Room[];
  onCancel: (b: BookingDTO) => Promise<void>;
  onBrowse: () => void;
};

export function MyBookings({ bookings, rooms, onCancel, onBrowse }: Props) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  if (bookings.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-(--color-line) p-8 text-center">
        <p className="text-(--color-muted)">You have no upcoming bookings.</p>
        <button
          onClick={onBrowse}
          className="mt-3 font-mono text-sm text-(--color-accent) hover:underline"
        >
          Find a free room →
        </button>
      </div>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-(--color-line) rounded-lg border border-(--color-line) bg-(--color-surface)">
      {bookings.map((b) => {
        const room = rooms.find((r) => r.id === b.roomId);
        const started = new Date(b.start) <= new Date();
        return (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium">{room?.name ?? b.roomId}</p>
              <p className="mt-0.5 font-mono text-xs text-(--color-muted)">
                {formatDayLabel(b.date)} · {rangeLabel(b.startMin, b.endMin)} ({durationLabel(b.endMin - b.startMin)})
                {b.purpose && ` · ${b.purpose}`}
                {started && " · in progress"}
              </p>
            </div>
            {confirming === b.id ? (
              <div className="flex gap-2 font-mono text-xs">
                <button
                  onClick={() => setConfirming(null)}
                  className="rounded-md px-2.5 py-1.5 text-(--color-muted) hover:text-(--color-ink)"
                >
                  Keep
                </button>
                <button
                  disabled={busy === b.id}
                  onClick={async () => {
                    setBusy(b.id);
                    await onCancel(b);
                    setBusy(null);
                    setConfirming(null);
                  }}
                  className="rounded-md bg-(--color-accent) px-2.5 py-1.5 font-bold text-(--color-on-accent) disabled:opacity-50"
                >
                  {busy === b.id ? "Cancelling…" : "Yes, cancel"}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirming(b.id)}
                className="rounded-md border border-(--color-line) px-2.5 py-1.5 font-mono text-xs transition-colors hover:border-(--color-accent) hover:text-(--color-accent)"
              >
                Cancel booking
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
