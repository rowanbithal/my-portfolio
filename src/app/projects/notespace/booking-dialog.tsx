"use client";

import { useEffect, useRef, useState } from "react";
import { durationLabel, formatDayLabel, rangeLabel, timeLabel } from "@/lib/notespace/time";
import type { BookingDTO, MeResponse, Room } from "@/lib/notespace/types";
import { api, ApiError } from "./api";
import { dayStates, freeRun, maxSlots, slotStart } from "./availability";

/** A pre-selected range from the grid, in minutes since midnight (UK time). */
export type PendingSlot = { room: Room; date: string; startMin: number; endMin: number };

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
  const [startMin, setStartMin] = useState(slot?.startMin ?? 0);
  const [length, setLength] = useState(slot ? slot.endMin - slot.startMin : 0);
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // Reset the form during render when a new selection arrives, so the dialog
  // never shows the previous booking's times, even for a frame.
  const [shownSlot, setShownSlot] = useState(slot);
  if (slot !== shownSlot) {
    setShownSlot(slot);
    if (slot) {
      setStartMin(slot.startMin);
      setLength(slot.endMin - slot.startMin);
      setPurpose("");
      setErr("");
    }
  }

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (slot && !d.open) {
      d.showModal();
    } else if (!slot && d.open) {
      d.close();
    }
  }, [slot]);

  // Free start times that day, and the longest booking that fits from the
  // chosen start before the next booking, closing time and the 3-hour cap.
  const states = slot ? dayStates(me, bookings, slot.date) : [];
  const startSlot = slot ? (startMin - me.openMin) / me.slotMin : 0;
  const maxLen = freeRun(states, startSlot, maxSlots(me)) * me.slotMin;
  const starts = states.flatMap((st, i) => (st.kind === "free" ? [slotStart(me, i)] : []));
  const lengths: number[] = [];
  for (let m = me.minBookingMin; m <= me.maxBookingMin; m += me.slotMin) lengths.push(m);
  const endMin = startMin + length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!slot) return;
    setBusy(true);
    setErr("");
    try {
      const b = await api.book({
        roomId: slot.room.id,
        date: slot.date,
        start: timeLabel(startMin),
        end: timeLabel(endMin),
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
          <p className="mt-1 font-mono text-sm text-(--color-muted)" data-testid="ns-dialog-range" aria-live="polite">
            {formatDayLabel(slot.date)}, {rangeLabel(startMin, endMin)} · {durationLabel(length)}
          </p>

          <label className="mt-5 block">
            <span className="font-mono text-xs text-(--color-muted)">Start</span>
            <select
              value={startMin}
              onChange={(e) => {
                const next = Number(e.target.value);
                const fit = freeRun(states, (next - me.openMin) / me.slotMin, maxSlots(me)) * me.slotMin;
                setStartMin(next);
                setLength((l) => Math.max(me.minBookingMin, Math.min(l, fit)));
              }}
              className="mt-2 w-full rounded-md border border-(--color-line) bg-(--color-bg) px-3 py-2 font-mono text-sm"
            >
              {starts.map((m) => (
                <option key={m} value={m}>
                  {timeLabel(m)}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="mt-4">
            <legend className="font-mono text-xs text-(--color-muted)">Length</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {lengths.map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={m > maxLen}
                  aria-pressed={length === m}
                  onClick={() => setLength(m)}
                  className={`rounded-md border px-2 py-1.5 font-mono text-sm transition-colors disabled:opacity-35 ${
                    length === m
                      ? "border-(--color-accent) bg-(--color-accent) text-(--color-on-accent)"
                      : "border-(--color-line) enabled:hover:border-(--color-accent)"
                  }`}
                >
                  {durationLabel(m)}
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
              disabled={busy || maxLen === 0 || length > maxLen}
              className="rounded-md bg-(--color-accent) px-4 py-2 font-bold text-(--color-on-accent) transition-opacity disabled:opacity-50"
            >
              {busy ? "Booking…" : "Confirm booking"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
