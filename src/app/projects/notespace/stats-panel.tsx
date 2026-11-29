import { formatDayLabel, hourLabel } from "@/lib/notespace/time";
import type { StatsResponse } from "@/lib/notespace/types";

export function StatsPanel({ stats }: { stats: StatsResponse }) {
  const rooms = [...stats.rooms].sort((a, b) => b.utilisation - a.utilisation);
  const maxRoom = Math.max(1, ...rooms.map((r) => r.utilisation));
  const maxHour = Math.max(1, ...stats.hours.map((h) => h.count));
  const peak = stats.hours.reduce((a, b) => (b.count > a.count ? b : a), stats.hours[0]);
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
        <p className="mt-1 text-sm text-(--color-muted)">Share of open hours that are booked.</p>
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
        <h3 className="font-serif text-lg font-medium">Busiest hours</h3>
        <p className="mt-1 text-sm text-(--color-muted)">
          Room-hours booked by time of day
          {peak && peak.count > 0 && <>; peak at {hourLabel(peak.hour)}</>}.
        </p>
        <div className="mt-4 flex h-36 items-end gap-1" role="img" aria-label={stats.hours.map((h) => `${hourLabel(h.hour)}: ${h.count}`).join(", ")}>
          {stats.hours.map((h) => (
            <div key={h.hour} className="flex h-full flex-1 flex-col justify-end">
              <div
                className={`rounded-t-sm ${h === peak && h.count > 0 ? "bg-(--color-accent)" : "bg-(--color-muted) opacity-50"}`}
                style={{ height: `${(h.count / maxHour) * 100}%`, minHeight: h.count ? 2 : 0 }}
                title={`${hourLabel(h.hour)}: ${h.count}`}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-1 font-mono text-[10px] text-(--color-muted)" aria-hidden>
          {stats.hours.map((h, i) => (
            <span key={h.hour} className="flex-1 text-center">
              {i % 2 === 0 ? h.hour : ""}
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
