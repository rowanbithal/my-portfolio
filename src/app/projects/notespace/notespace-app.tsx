"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { addDays, formatDayLabel, mondayOf, rangeLabel, timeLabel } from "@/lib/notespace/time";
import type { BookingDTO, MeResponse, Room, StatsResponse } from "@/lib/notespace/types";
import { api } from "./api";
import { BookingDialog, type PendingSlot } from "./booking-dialog";
import { MyBookings } from "./my-bookings";
import { StatsPanel } from "./stats-panel";
import { WeekGrid } from "./week-grid";

type Tab = "calendar" | "mine" | "stats";

const TABS: { id: Tab; label: string }[] = [
  { id: "calendar", label: "Calendar" },
  { id: "mine", label: "My bookings" },
  { id: "stats", label: "Stats" },
];

export function NoteSpaceApp() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomId, setRoomId] = useState<string>("");
  const [weekStart, setWeekStart] = useState<string>("");
  const [week, setWeek] = useState<BookingDTO[]>([]);
  const [mine, setMine] = useState<BookingDTO[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [tab, setTab] = useState<Tab>("calendar");
  const [pending, setPending] = useState<PendingSlot | null>(null);
  const [notice, setNotice] = useState<string>("");
  const [loadError, setLoadError] = useState<string>("");

  // Initial load.
  useEffect(() => {
    let cancelled = false;
    Promise.all([api.me(), api.rooms()])
      .then(([m, r]) => {
        if (cancelled) return;
        setMe(m);
        setRooms(r);
        setRoomId((id) => id || r[0]?.id || "");
        setWeekStart(mondayOf(m.today));
      })
      .catch((e: Error) => !cancelled && setLoadError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshWeek = useCallback(async () => {
    if (!weekStart) return;
    const [m, w] = await Promise.all([api.me(), api.week(weekStart, addDays(weekStart, 6))]);
    setMe(m);
    setWeek(w);
  }, [weekStart]);

  const refreshMine = useCallback(async () => setMine(await api.mine()), []);
  const refreshStats = useCallback(async () => setStats(await api.stats()), []);

  const refreshAll = useCallback(() => {
    return Promise.all([refreshWeek(), refreshMine(), refreshStats()]).catch((e: Error) =>
      setNotice(e.message),
    );
  }, [refreshWeek, refreshMine, refreshStats]);

  useEffect(() => {
    if (!weekStart) return;
    refreshAll();
    // Poll so other visitors' bookings show up, and past slots grey out.
    const t = setInterval(() => {
      if (document.visibilityState === "visible") refreshWeek().catch(() => {});
    }, 30_000);
    const onFocus = () => refreshWeek().catch(() => {});
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [weekStart, refreshAll, refreshWeek]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const room = rooms.find((r) => r.id === roomId);
  const roomWeek = useMemo(() => week.filter((b) => b.roomId === roomId), [week, roomId]);

  if (loadError) {
    return (
      <p className="mt-10 rounded-lg border border-(--color-line) bg-(--color-surface) p-4 text-sm">
        Couldn&apos;t load NoteSpace: {loadError}
      </p>
    );
  }

  if (!me || !room || !weekStart) {
    return (
      <p className="mt-10 font-mono text-sm text-(--color-muted)" aria-live="polite">
        Loading rooms…
      </p>
    );
  }

  const firstWeek = mondayOf(me.today);
  const lastWeek = mondayOf(addDays(me.today, me.horizonDays - 1));

  return (
    <section className="mt-10" aria-label="NoteSpace room booking demo">
      <div className="flex flex-col gap-2 rounded-lg border border-(--color-line) bg-(--color-surface) p-4 font-mono text-xs text-(--color-muted) sm:flex-row sm:items-center sm:justify-between">
        <p>
          You&apos;re booking as <strong className="text-(--color-ink)">{me.user.name}</strong>, an
          anonymous demo identity stored in a cookie.
        </p>
        {me.mode === "memory" && (
          <p className="shrink-0 self-start sm:self-auto rounded-full bg-(--color-accent-soft) px-3 py-1 text-(--color-accent)">
            Demo mode: in-memory data
          </p>
        )}
      </div>

      <div role="tablist" aria-label="Views" className="mt-6 flex gap-1 border-b border-(--color-line)">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-3 py-2 font-mono text-sm transition-colors ${
              tab === t.id
                ? "border-(--color-accent) text-(--color-ink)"
                : "border-transparent text-(--color-muted) hover:text-(--color-accent)"
            }`}
          >
            {t.label}
            {t.id === "mine" && mine.length > 0 && (
              <span className="ml-1.5 text-(--color-accent)">{mine.length}</span>
            )}
          </button>
        ))}
      </div>

      {notice && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-(--color-line) bg-(--color-surface) px-4 py-3 font-mono text-sm"
        >
          {notice}
        </p>
      )}

      {tab === "calendar" && (
        <div id="panel-calendar" role="tabpanel" aria-labelledby="tab-calendar" className="mt-6">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Rooms">
            {rooms.map((r) => (
              <button
                key={r.id}
                onClick={() => setRoomId(r.id)}
                aria-pressed={r.id === roomId}
                className={`rounded-full border px-3 py-1.5 font-mono text-xs transition-colors ${
                  r.id === roomId
                    ? "border-(--color-accent) bg-(--color-accent) text-(--color-on-accent)"
                    : "border-(--color-line) bg-(--color-surface) text-(--color-ink) hover:border-(--color-accent) hover:text-(--color-accent)"
                }`}
              >
                {r.name}
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-(--color-line) bg-(--color-surface) p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-lg font-medium">{room.name}</h2>
              <span className="font-mono text-xs text-(--color-muted)">
                Fits {room.capacity} {room.capacity === 1 ? "person" : "people"}
              </span>
            </div>
            <p className="mt-1 text-sm text-(--color-muted)">{room.description}</p>
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Equipment">
              {room.equipment.map((e) => (
                <li
                  key={e}
                  className="rounded-full bg-(--color-accent-soft) px-2.5 py-0.5 font-mono text-[11px] text-(--color-accent)"
                >
                  {e}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex items-center justify-between gap-2 font-mono text-sm">
            <button
              onClick={() => setWeekStart(addDays(weekStart, -7))}
              disabled={weekStart <= firstWeek}
              className="shrink-0 whitespace-nowrap rounded-md border border-(--color-line) px-3 py-1.5 transition-colors enabled:hover:border-(--color-accent) enabled:hover:text-(--color-accent) disabled:opacity-40"
            >
              ← Prev
            </button>
            <span className="text-center text-xs text-(--color-muted) sm:text-sm">
              {formatDayLabel(weekStart)} – {formatDayLabel(addDays(weekStart, 6))}
            </span>
            <button
              onClick={() => setWeekStart(addDays(weekStart, 7))}
              disabled={weekStart >= lastWeek}
              className="shrink-0 whitespace-nowrap rounded-md border border-(--color-line) px-3 py-1.5 transition-colors enabled:hover:border-(--color-accent) enabled:hover:text-(--color-accent) disabled:opacity-40"
            >
              Next →
            </button>
          </div>

          <WeekGrid
            key={`${roomId}:${weekStart}`}
            me={me}
            room={room}
            weekStart={weekStart}
            bookings={roomWeek}
            onPick={(date, startMin, endMin) => setPending({ room, date, startMin, endMin })}
          />

          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs text-(--color-muted)">
            <Legend className="border border-(--color-line) bg-(--color-surface)" label="Free" />
            <Legend className="bg-(--color-accent)" label="Yours" />
            <Legend className="bg-(--color-line)" label="Booked" />
            <Legend className="ns-hatch border border-(--color-line)" label="Unavailable" />
          </ul>
          <p className="mt-2 font-mono text-xs text-(--color-muted)">
            Open {timeLabel(me.openMin)}–{timeLabel(me.closeMin)} (UK time) in {me.slotMin}-minute
            slots. Bookings are {me.minBookingMin} minutes to {me.maxBookingMin / 60} hours long,
            up to {me.horizonDays} days ahead.
          </p>
        </div>
      )}

      {tab === "mine" && (
        <div id="panel-mine" role="tabpanel" aria-labelledby="tab-mine" className="mt-6">
          <MyBookings
            bookings={mine}
            rooms={rooms}
            onCancel={async (b) => {
              try {
                await api.cancel(b.id);
                setNotice("Booking cancelled.");
              } catch (e) {
                setNotice((e as Error).message);
              }
              await refreshAll();
            }}
            onBrowse={() => setTab("calendar")}
          />
        </div>
      )}

      {tab === "stats" && (
        <div id="panel-stats" role="tabpanel" aria-labelledby="tab-stats" className="mt-6">
          {stats ? (
            <StatsPanel stats={stats} />
          ) : (
            <p className="font-mono text-sm text-(--color-muted)">Loading stats…</p>
          )}
        </div>
      )}

      <BookingDialog
        slot={pending}
        me={me}
        bookings={roomWeek}
        onClose={() => setPending(null)}
        onBooked={async (b) => {
          setPending(null);
          setNotice(
            `Booked ${rooms.find((r) => r.id === b.roomId)?.name}, ${formatDayLabel(b.date)} ${rangeLabel(b.startMin, b.endMin)}.`,
          );
          await refreshAll();
        }}
        onConflict={refreshAll}
      />

      <style>{`
        .ns-hatch {
          background-image: repeating-linear-gradient(
            -45deg,
            transparent 0 5px,
            color-mix(in srgb, var(--color-line) 70%, transparent) 5px 6px
          );
        }
      `}</style>
    </section>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden className={`inline-block size-3 rounded-sm ${className}`} />
      {label}
    </li>
  );
}
