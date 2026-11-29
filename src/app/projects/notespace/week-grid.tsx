"use client";

import { addDays, formatDayLabel, hourLabel, WEEKDAYS } from "@/lib/notespace/time";
import type { BookingDTO, MeResponse, Room } from "@/lib/notespace/types";

type Props = {
  me: MeResponse;
  room: Room;
  weekStart: string;
  bookings: BookingDTO[];
  onPick: (date: string, hour: number) => void;
};

export function WeekGrid({ me, room, weekStart, bookings, onPick }: Props) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const hours = Array.from({ length: me.closeHour - me.openHour }, (_, i) => me.openHour + i);
  const lastDay = addDays(me.today, me.horizonDays - 1);
  const row = (h: number) => h - me.openHour + 2; // row 1 is the header

  const unavailable = (date: string, hour: number) =>
    date < me.today || date > lastDay || (date === me.today && hour <= me.nowHour);

  const cells: React.ReactNode[] = [];
  days.forEach((date, col) => {
    const dayBookings = bookings.filter((b) => b.date === date);
    let h = me.openHour;
    while (h < me.closeHour) {
      const b = dayBookings.find((x) => x.startHour <= h && x.endHour > h);
      if (b) {
        const start = Math.max(b.startHour, me.openHour);
        const end = Math.min(b.endHour, me.closeHour);
        cells.push(
          <div
            key={`${date}-${h}`}
            style={{ gridColumn: col + 2, gridRow: `${row(start)} / ${row(end)}` }}
            // Inset outline keeps back-to-back bookings visually separate (the
            // grid gap is the same colour as a booked cell).
            className={`overflow-hidden px-1.5 py-1 text-[11px] leading-tight shadow-[inset_0_0_0_1px_var(--color-surface)] ${
              b.mine
                ? "bg-(--color-accent) text-white"
                : "bg-(--color-line) text-(--color-ink)"
            }`}
            title={`${b.mine ? "You" : b.userName}${b.purpose ? ` · ${b.purpose}` : ""} · ${hourLabel(b.startHour)}–${hourLabel(b.endHour)}`}
          >
            <span className="block truncate font-bold">{b.mine ? "You" : b.userName}</span>
            {b.purpose && <span className="block truncate opacity-80">{b.purpose}</span>}
          </div>,
        );
        h = end;
        continue;
      }
      // Copy the loop variable: `h` keeps changing, so a closure over it would
      // see the final value (closing time) for every slot.
      const hour = h;
      const off = unavailable(date, hour);
      const label = `${room.name}, ${formatDayLabel(date)} ${hourLabel(hour)}`;
      cells.push(
        off ? (
          <div
            key={`${date}-${hour}`}
            style={{ gridColumn: col + 2, gridRow: row(hour) }}
            className="ns-hatch bg-(--color-bg)"
            aria-hidden
          />
        ) : (
          <button
            key={`${date}-${hour}`}
            style={{ gridColumn: col + 2, gridRow: row(hour) }}
            onClick={() => onPick(date, hour)}
            aria-label={`Book ${label}`}
            className="group bg-(--color-surface) font-mono text-[11px] text-transparent transition-colors hover:bg-(--color-accent-soft) hover:text-(--color-accent) focus-visible:text-(--color-accent)"
          >
            <span aria-hidden>+ Book</span>
          </button>
        ),
      );
      h++;
    }
  });

  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-(--color-line)">
      <div
        className="grid min-w-[640px] gap-px bg-(--color-line)"
        style={{
          gridTemplateColumns: "3.25rem repeat(7, minmax(0, 1fr))",
          gridTemplateRows: `auto repeat(${hours.length}, 2.5rem)`,
        }}
        role="group"
        aria-label={`${room.name} availability, week of ${formatDayLabel(weekStart)}`}
      >
        <div className="sticky left-0 z-10 bg-(--color-surface)" style={{ gridColumn: 1, gridRow: 1 }} />
        {days.map((date, i) => {
          const isToday = date === me.today;
          return (
            <div
              key={date}
              style={{ gridColumn: i + 2, gridRow: 1 }}
              className={`bg-(--color-surface) px-1 py-2 text-center font-mono text-xs ${
                isToday ? "text-(--color-accent)" : "text-(--color-muted)"
              }`}
            >
              <span className="block font-bold">{WEEKDAYS[i]}</span>
              <span className="block">{Number(date.slice(8))}</span>
            </div>
          );
        })}
        {hours.map((h) => (
          <div
            key={h}
            style={{ gridColumn: 1, gridRow: row(h) }}
            className="sticky left-0 z-10 bg-(--color-surface) pr-1.5 pt-1 text-right font-mono text-[10px] text-(--color-muted)"
          >
            {hourLabel(h)}
          </div>
        ))}
        {cells}
      </div>
    </div>
  );
}
