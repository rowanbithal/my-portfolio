import { formatDayLabel, rangeLabel, timeLabel } from "@/lib/notespace/time";
import type { StatsResponse } from "@/lib/notespace/types";

export function StatsPanel({ stats }: { stats: StatsResponse }) {
  const rooms = [...stats.rooms].sort((a, b) => b.utilisation - a.utilisation);
  const maxRoom = Math.max(1, ...rooms.map((r) => r.utilisation));
  const slotLen = stats.slots.length > 1 ? stats.slots[1].startMin - stats.slots[0].startMin : 30;
  const maxSlot = Math.max(1, ...stats.slots.map((s) => s.utilisation));
  const peak = stats.slots.reduce((a, b) => (b.count > a.count ? b : a), stats.slots[0]);
  const slotText = (s: { startMin: number; count: number; utilisation: number }) =>
    `${rangeLabel(s.startMin, s.startMin + slotLen)}: ${s.utilisation}% booked (${s.count} room-slots)`;
  const maxDay = Math.max(1, ...stats.weekdays.map((d) => d.count));

  return (
    <div className="flex flex-col gap-8">
      <p className="font-mono text-xs text-(--color-muted)">
        {formatDayLabel(stats.from)} – {formatDayLabel(stats.to)}, all rooms.
      </p>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Bookings" value={stats.totalBookings} />
        <Tile label="Hours booked" value={stats.totalHours} />
        <Tile label="Utilisation" value={`${stats.utilisation}%`} />
        <Tile label="Yours" value={stats.myBookings} />
      </dl>

      <section>
        <h3 className="font-serif text-lg font-medium">Utilisation by room</h3>
        <p className="mt-1 text-sm text-(--color-muted)">Share of opening hours (09:00–18:00) that are booked.</p>
        <ul className="mt-4 flex flex-col gap-3">
          {rooms.map((r) => (
            <li key={r.roomId} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 sm:grid-cols-[9rem_1fr_auto]">
              <span className="truncate text-sm">{r.name}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-(--color-line)" aria-hidden>
                <span
                  className="block h-full rounded-full bg-(--color-accent)"
                  style={{ width: `${(r.utilisation / maxRoom) * 100}%` }}
                />
              </span>
              <span className="w-28 text-right font-mono text-xs text-(--color-muted)">
                {r.utilisation}% · {r.bookings} bkg
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="font-serif text-lg font-medium">Busiest times</h3>
        <p className="mt-1 text-sm text-(--color-muted)">
          Share of rooms booked in each half hour, {timeLabel(stats.slots[0]?.startMin ?? 0)}–
          {timeLabel((stats.slots.at(-1)?.startMin ?? 0) + slotLen)}
          {peak && peak.count > 0 && (
            <>
              ; peak {rangeLabel(peak.startMin, peak.startMin + slotLen)} at {peak.utilisation}%
            </>
          )}
          .
        </p>
        <div
          className="mt-4 flex h-36 items-end gap-0.5 sm:gap-1"
          role="img"
          aria-label={stats.slots.map(slotText).join(", ")}
        >
          {stats.slots.map((s) => (
            <div key={s.startMin} className="flex h-full flex-1 flex-col justify-end">
              <div
                className={`rounded-t-sm ${s === peak && s.count > 0 ? "bg-(--color-accent)" : "bg-(--color-muted) opacity-50"}`}
                style={{ height: `${(s.utilisation / maxSlot) * 100}%`, minHeight: s.count ? 2 : 0 }}
                title={slotText(s)}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-0.5 font-mono text-[10px] text-(--color-muted) sm:gap-1" aria-hidden>
          {stats.slots.map((s) => (
            <span key={s.startMin} className="flex-1 overflow-visible whitespace-nowrap text-left">
              {(s.startMin - stats.slots[0].startMin) % 120 === 0 ? timeLabel(s.startMin) : ""}
            </span>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-serif text-lg font-medium">By weekday</h3>
        <ul className="mt-4 flex flex-col gap-2">
          {stats.weekdays.map((d) => (
            <li key={d.day} className="grid grid-cols-[2.5rem_1fr_3rem] items-center gap-3">
              <span className="font-mono text-xs">{d.day}</span>
              <span className="h-2 overflow-hidden rounded-full bg-(--color-line)" aria-hidden>
                <span
                  className="block h-full rounded-full bg-(--color-blue)"
                  style={{ width: `${(d.count / maxDay) * 100}%` }}
                />
              </span>
              <span className="text-right font-mono text-xs text-(--color-muted)">{d.count}h</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-(--color-line) bg-(--color-surface) p-4">
      <dt className="font-mono text-xs text-(--color-muted)">{label}</dt>
      <dd className="mt-1 font-serif text-2xl font-semibold">{value}</dd>
    </div>
  );
}
