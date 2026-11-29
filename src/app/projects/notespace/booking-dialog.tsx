"use client";

import { useEffect, useRef, useState } from "react";
import { formatDayLabel, hourLabel } from "@/lib/notespace/time";
import type { BookingDTO, MeResponse, Room } from "@/lib/notespace/types";
import { api, ApiError } from "./api";

export type PendingSlot = { room: Room; date: string; hour: number };

type Props = {
  slot: PendingSlot | null;
  me: MeResponse;
  /** Bookings for the slot's room this week, used to limit the length options. */
  bookings: BookingDTO[];
  onClose: () => void;
  onBooked: (b: BookingDTO) => void;
  onConflict: () => void;
};

export function BookingDialog({ slot, me, bookings, onClose, onBooked, onConflict }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [hours, setHours] = useState(1);
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (slot && !d.open) {
      setHours(1);
      setPurpose("");
      setErr("");
      d.showModal();
    } else if (!slot && d.open) {
      d.close();
    }
  }, [slot]);

  // Longest booking that fits before the next booking, closing time and the cap.
  let maxLen = 0;
  if (slot) {
    for (let h = slot.hour; h < me.closeHour && maxLen < me.maxHours; h++) {
      const taken = bookings.some(
        (b) => b.date === slot.date && b.startHour <= h && b.endHour > h,
      );
      if (taken) break;
      maxLen++;
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!slot) return;
    setBusy(true);
    setErr("");
    try {
      const b = await api.book({
        roomId: slot.room.id,
        date: slot.date,
        startHour: slot.hour,
        hours,
        purpose,
      });
      onBooked(b);
    } catch (e) {
      setErr((e as Error).message);
      if (e instanceof ApiError && e.status === 409) onConflict();
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="ns-dialog-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-(--color-line) bg-(--color-surface) p-0 text-(--color-ink) backdrop:bg-black/50"
    >
      {slot && (
        <form onSubmit={submit} className="p-5">
          <h2 id="ns-dialog-title" className="font-serif text-lg font-medium">
            Book {slot.room.name}
          </h2>
          <p className="mt-1 font-mono text-sm text-(--color-muted)">
            {formatDayLabel(slot.date)}, {hourLabel(slot.hour)}–{hourLabel(slot.hour + hours)}
          </p>

          <fieldset className="mt-5">
            <legend className="font-mono text-xs text-(--color-muted)">Length</legend>
            <div className="mt-2 flex gap-2">
              {Array.from({ length: me.maxHours }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={n > maxLen}
                  aria-pressed={hours === n}
                  onClick={() => setHours(n)}
                  className={`flex-1 rounded-md border px-3 py-1.5 font-mono text-sm transition-colors disabled:opacity-35 ${
                    hours === n
                      ? "border-(--color-accent) bg-(--color-accent) text-white"
                      : "border-(--color-line) enabled:hover:border-(--color-accent)"
                  }`}
                >
                  {n}h
                </button>
              ))}
            </div>
          </fieldset>

          <label className="mt-4 block">
            <span className="font-mono text-xs text-(--color-muted)">What for? (optional)</span>
            <input
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              maxLength={60}
              placeholder="e.g. Grade 8 prep"
              className="mt-2 w-full rounded-md border border-(--color-line) bg-(--color-bg) px-3 py-2 text-sm placeholder:text-(--color-muted)"
            />
          </label>

          {err && (
            <p role="alert" className="mt-4 text-sm text-(--color-accent)">
              {err}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-2 font-mono text-sm">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-3 py-2 text-(--color-muted) hover:text-(--color-ink)"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || maxLen === 0}
              className="rounded-md bg-(--color-accent) px-4 py-2 font-bold text-white transition-opacity disabled:opacity-50"
            >
              {busy ? "Booking…" : "Confirm booking"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
