"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addDays,
  durationLabel,
  formatDayLabel,
  rangeLabel,
  timeLabel,
  WEEKDAYS,
} from "@/lib/notespace/time";
import type { BookingDTO, MeResponse, Room } from "@/lib/notespace/types";
import {
  clampRange,
  dayStates,
  maxSlots,
  slotCount,
  slotStart,
  type SlotState,
} from "./availability";

type Props = {
  me: MeResponse;
  room: Room;
  weekStart: string;
  bookings: BookingDTO[];
  /** Called with a free range on one day, in minutes since midnight. */
  onPick: (date: string, startMin: number, endMin: number) => void;
};

/** A selection on one day: `anchor` is where it started, `focus` the moving end. */
type Selection = { date: string; anchor: number; focus: number };

type Drag = {
  pointerId: number;
  /** Touch waits for a long press before selecting, so swipes still scroll. */
  mode: "pending" | "selecting";
  date: string;
  anchor: number;
  x: number;
  y: number;
  timer?: ReturnType<typeof setTimeout>;
};

const LONG_PRESS_MS = 350;
const MOVE_TOLERANCE_PX = 8;
const HINT_ID = "ns-grid-hint";

export function WeekGrid({ me, room, weekStart, bookings, onPick }: Props) {
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const n = slotCount(me);
  const limit = maxSlots(me);
  const states = useMemo(() => days.map((d) => dayStates(me, bookings, d)), [days, me, bookings]);
  const row = (slot: number) => slot + 2; // row 1 is the header

  const [sel, setSel] = useState<Selection | null>(null);
  const [dragging, setDragging] = useState(false);
  const [outside, setOutside] = useState(false);
  const [cursor, setCursor] = useState<{ date: string; slot: number } | null>(null);
  const drag = useRef<Drag | null>(null);
  /** "date|slot" of a touch tap waiting for its click event. */
  const tapped = useRef<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const focusAfterRender = useRef(false);

  const dayIdx = (date: string) => days.indexOf(date);
  const stateAt = (date: string, slot: number): SlotState | undefined => states[dayIdx(date)]?.[slot];
  const isFree = (date: string, slot: number) => stateAt(date, slot)?.kind === "free";

  const range = sel ? clampRange(states[dayIdx(sel.date)] ?? [], sel.anchor, sel.focus, limit) : null;
  const blocked = sel && range ? sel.focus < range[0] || sel.focus > range[1] : false;

  // Roving tabindex: exactly one free cell is in the tab order.
  let active = cursor && isFree(cursor.date, cursor.slot) ? cursor : null;
  if (!active) {
    outer: for (const date of days) {
      for (let s = 0; s < n; s++) {
        if (isFree(date, s)) {
          active = { date, slot: s };
          break outer;
        }
      }
    }
  }

  const cellEl = useCallback(
    (date: string, slot: number) =>
      gridRef.current?.querySelector<HTMLElement>(`[data-date="${date}"][data-slot="${slot}"]`) ?? null,
    [],
  );

  useEffect(() => {
    if (!focusAfterRender.current || !cursor) return;
    focusAfterRender.current = false;
    cellEl(cursor.date, cursor.slot)?.focus({ preventScroll: false });
  }, [cursor, cellEl]);

  const reset = useCallback(() => {
    const d = drag.current;
    if (d?.timer) clearTimeout(d.timer);
    if (d && gridRef.current?.hasPointerCapture?.(d.pointerId)) {
      gridRef.current.releasePointerCapture(d.pointerId);
    }
    drag.current = null;
    setDragging(false);
    setOutside(false);
    setSel(null);
  }, []);

  const commit = (date: string, lo: number, hi: number) => {
    reset();
    onPick(date, slotStart(me, lo), slotStart(me, hi + 1));
  };

  // Esc cancels a drag or a keyboard selection from anywhere.
  useEffect(() => {
    if (!sel && !dragging) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        reset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sel, dragging, reset]);

  // Once a touch selection has started, stop the page from scrolling under
  // the finger. Must be a non-passive native listener to be able to cancel.
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const onTouchMove = (e: TouchEvent) => {
      if (drag.current?.mode === "selecting" && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => el.removeEventListener("touchmove", onTouchMove);
  }, []);

  useEffect(() => () => {
    if (drag.current?.timer) clearTimeout(drag.current.timer);
  }, []);

  /** Slot under the pointer, projected onto the anchor's day column. */
  const slotFromPoint = (d: Drag, clientY: number) => {
    const anchorEl = cellEl(d.date, d.anchor);
    if (!anchorEl) return d.anchor;
    const rect = anchorEl.getBoundingClientRect();
    const pitch = rect.height + 1; // 1px grid gap
    const slot = d.anchor + Math.floor((clientY - rect.top) / pitch);
    return Math.max(0, Math.min(n - 1, slot));
  };

  const isOutside = (x: number, y: number) => {
    const r = scrollerRef.current?.getBoundingClientRect();
    return !r || x < r.left || x > r.right || y < r.top || y > r.bottom;
  };

  const startSelecting = (d: Drag) => {
    d.mode = "selecting";
    setDragging(true);
    setOutside(false);
    setSel({ date: d.date, anchor: d.anchor, focus: d.anchor });
    setCursor({ date: d.date, slot: d.anchor });
  };

  function onPointerDown(e: React.PointerEvent) {
    if (drag.current) return; // ignore extra fingers
    tapped.current = null;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const cell = (e.target as HTMLElement).closest<HTMLElement>("[data-slot]");
    if (!cell) return;
    const date = cell.dataset.date!;
    const anchor = Number(cell.dataset.slot);
    if (!isFree(date, anchor)) return;

    const d: Drag = { pointerId: e.pointerId, mode: "pending", date, anchor, x: e.clientX, y: e.clientY };
    drag.current = d;
    if (e.pointerType === "touch") {
      // Long press to start a drag-selection; a quick tap books 30 minutes;
      // moving before the timer fires is a normal scroll.
      d.timer = setTimeout(() => {
        if (drag.current !== d) return;
        startSelecting(d);
        navigator.vibrate?.(10);
      }, LONG_PRESS_MS);
    } else {
      e.preventDefault(); // no text selection or native drag
      cell.focus({ preventScroll: true });
      gridRef.current?.setPointerCapture(e.pointerId);
      startSelecting(d);
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (d.mode === "pending") {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > MOVE_TOLERANCE_PX) {
        clearTimeout(d.timer);
        drag.current = null; // it's a scroll
      }
      return;
    }
    setOutside(isOutside(e.clientX, e.clientY));
    const focus = slotFromPoint(d, e.clientY);
    setSel((s) => (s && s.focus === focus ? s : { date: d.date, anchor: d.anchor, focus }));
  }

  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (d.mode === "pending") {
      // Quick tap on touch: one 30-minute slot. Let the tap's click event
      // open the dialog; opening it here would let that click land on the
      // freshly opened dialog (e.g. on a length button) instead.
      clearTimeout(d.timer);
      drag.current = null;
      tapped.current = `${d.date}|${d.anchor}`;
      return;
    }
    if (isOutside(e.clientX, e.clientY)) {
      reset();
      return;
    }
    const states_ = states[dayIdx(d.date)] ?? [];
    const [lo, hi] = clampRange(states_, d.anchor, slotFromPoint(d, e.clientY), limit);
    commit(d.date, lo, hi);
  }

  function onPointerCancel(e: React.PointerEvent) {
    if (drag.current?.pointerId === e.pointerId) reset();
  }

  function moveCursor(date: string, slot: number) {
    focusAfterRender.current = true;
    setCursor({ date, slot });
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const cell = (e.target as HTMLElement).closest<HTMLElement>("[data-slot]");
    if (!cell || drag.current) return;
    const date = cell.dataset.date!;
    const slot = Number(cell.dataset.slot);
    const di = dayIdx(date);

    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (sel && range && sel.date === date) commit(date, range[0], range[1]);
      else commit(date, slot, slot);
      return;
    }

    const vertical = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    const horizontal = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!vertical && !horizontal) return;
    e.preventDefault();

    if (vertical && e.shiftKey) {
      // Extend (or shrink) the selection from its anchor, one slot at a time.
      const cur = sel && sel.date === date && range ? sel : { date, anchor: slot, focus: slot };
      const [lo, hi] = clampRange(states[di], cur.anchor, cur.focus, limit);
      const end = cur.focus >= cur.anchor ? hi : lo;
      const [nlo, nhi] = clampRange(states[di], cur.anchor, end + vertical, limit);
      const nfocus = end + vertical >= cur.anchor ? nhi : nlo;
      setSel({ date, anchor: cur.anchor, focus: nfocus });
      moveCursor(date, nfocus);
      return;
    }

    setSel(null);
    if (vertical) {
      for (let s = slot + vertical; s >= 0 && s < n; s += vertical) {
        if (isFree(date, s)) return moveCursor(date, s);
      }
      return;
    }
    for (let i = di + horizontal; i >= 0 && i < days.length; i += horizontal) {
      // Same time on the next day if free, otherwise the nearest free slot.
      for (let dist = 0; dist < n; dist++) {
        for (const s of dist === 0 ? [slot] : [slot - dist, slot + dist]) {
          if (s >= 0 && s < n && states[i][s].kind === "free") return moveCursor(days[i], s);
        }
      }
    }
  }

  // ── Render ──────────────────────────────────────────────────────────

  const cells: React.ReactNode[] = [];
  days.forEach((date, col) => {
    const st = states[col];
    let s = 0;
    while (s < n) {
      const state = st[s];
      if (state.kind === "booked") {
        const b = state.booking;
        let end = s + 1;
        while (end < n && st[end].kind === "booked" && (st[end] as { booking: BookingDTO }).booking.id === b.id) end++;
        cells.push(
          <div
            key={`${date}-${s}`}
            style={{ gridColumn: col + 2, gridRow: `${row(s)} / ${row(end)}` }}
            // Inset outline keeps back-to-back bookings visually separate (the
            // grid gap is the same colour as a booked cell).
            className={`overflow-hidden rounded-md px-1.5 py-0.5 text-[11px] leading-tight shadow-[inset_0_0_0_1px_var(--color-surface)] ${
              b.mine ? "bg-(--color-accent) text-(--color-on-accent)" : "bg-(--color-line) text-(--color-ink)"
            }`}
            title={`${b.mine ? "You" : b.userName}${b.purpose ? ` · ${b.purpose}` : ""} · ${rangeLabel(b.startMin, b.endMin)}`}
          >
            <span className="block truncate font-bold">{b.mine ? "You" : b.userName}</span>
            {b.purpose && <span className="block truncate opacity-80">{b.purpose}</span>}
          </div>,
        );
        s = end;
        continue;
      }
      const slot = s;
      if (state.kind === "off") {
        cells.push(
          <div
            key={`${date}-${slot}`}
            style={{ gridColumn: col + 2, gridRow: row(slot) }}
            className="ns-hatch bg-(--color-bg)"
            aria-hidden
          />,
        );
      } else {
        const start = slotStart(me, slot);
        const isActive = active?.date === date && active.slot === slot;
        cells.push(
          <button
            key={`${date}-${slot}`}
            type="button"
            data-date={date}
            data-slot={slot}
            tabIndex={isActive ? 0 : -1}
            style={{ gridColumn: col + 2, gridRow: row(slot) }}
            // Mouse and drags are handled by the grid's pointer handlers. A
            // click here is either a completed touch tap, or a screen reader /
            // other non-pointer activation (detail 0).
            onClick={(e) => {
              const wasTap = tapped.current === `${date}|${slot}`;
              tapped.current = null;
              if ((wasTap || e.detail === 0) && !drag.current) commit(date, slot, slot);
            }}
            onFocus={() => {
              if (!isActive) setCursor({ date, slot });
            }}
            aria-label={`Book ${room.name}, ${formatDayLabel(date)} ${rangeLabel(start, start + me.slotMin)}`}
            aria-describedby={HINT_ID}
            className="bg-(--color-surface) font-mono text-[11px] text-transparent outline-offset-[-2px] transition-colors hover:bg-(--color-accent-soft) hover:text-(--color-accent) focus-visible:text-(--color-accent) focus-visible:outline-2 focus-visible:outline-(--color-accent)"
          >
            <span aria-hidden>+ {timeLabel(start)}</span>
          </button>,
        );
      }
      s++;
    }
  });

  // Status line: `main` always shows; `extra` is hidden on narrow screens so
  // the line never wraps (a height change mid-drag would shift the grid).
  let main: string;
  let extra = "";
  let mobile = "";
  if (sel && range) {
    const a = slotStart(me, range[0]);
    const b = slotStart(me, range[1] + 1);
    main = `${formatDayLabel(sel.date)} · ${rangeLabel(a, b)} · ${durationLabel(b - a)}`;
    if (dragging) extra = outside ? " — release to cancel" : " — release to book";
    else extra = " — Enter to book, Esc to cancel";
    if (blocked) {
      extra +=
        range[1] - range[0] + 1 >= limit
          ? ` (max ${durationLabel(me.maxBookingMin)})`
          : " (next slot unavailable)";
    }
    if (dragging && outside) mobile = " · cancel";
  } else {
    main = "";
    extra = "Click a free slot for 30 min, or drag down the day to choose a longer booking.";
    mobile = "Tap a slot, or hold then drag for longer.";
  }

  return (
    <div className="mt-4">
      <p
        aria-live="polite"
        data-testid="ns-selection-status"
        className={`sticky top-(--header-h) z-30 -mx-1 truncate rounded-md px-3 py-2 font-mono text-xs ${
          sel
            ? outside
              ? "bg-(--color-line) text-(--color-ink)"
              : "bg-(--color-accent) text-(--color-on-accent)"
            : "bg-(--color-bg) text-(--color-muted)"
        }`}
      >
        {main}
        {mobile && <span className="sm:hidden">{mobile}</span>}
        <span className="hidden sm:inline">{extra}</span>
      </p>
      <div ref={scrollerRef} className="mt-2 overflow-x-auto rounded-lg border border-(--color-line)">
        <div
          ref={gridRef}
          className="ns-grid relative grid min-w-[640px] gap-px bg-(--color-line) select-none"
          style={{
            gridTemplateColumns: "3.25rem repeat(7, minmax(0, 1fr))",
            gridTemplateRows: `auto repeat(${n}, 2rem)`,
          }}
          role="group"
          aria-label={`${room.name} availability, week of ${formatDayLabel(weekStart)}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onLostPointerCapture={(e) => {
            // Mouse capture lost without a pointerup (e.g. window blur).
            if (drag.current?.pointerId === e.pointerId && e.pointerType === "mouse") reset();
          }}
          onContextMenu={(e) => drag.current && e.preventDefault()}
          onKeyDown={onKeyDown}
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
          {Array.from({ length: n }, (_, slot) => {
            const start = slotStart(me, slot);
            const onHour = start % 60 === 0;
            return (
              <div
                key={slot}
                style={{ gridColumn: 1, gridRow: row(slot) }}
                // Opaque background: bookings scroll underneath this sticky column.
                className="sticky left-0 z-10 bg-(--color-surface) pr-1.5 pt-0.5 text-right font-mono text-[10px] text-(--color-muted)"
              >
                <span className={onHour ? undefined : "opacity-60"}>{timeLabel(start)}</span>
              </div>
            );
          })}
          {cells}
          {sel && range && (
            <div
              aria-hidden
              data-testid="ns-selection"
              style={{ gridColumn: dayIdx(sel.date) + 2, gridRow: `${row(range[0])} / ${row(range[1] + 1)}` }}
              className={`ns-sel pointer-events-none z-[5] flex flex-col overflow-hidden rounded-md border-2 px-1 py-0.5 font-mono text-[10px] leading-tight ${
                outside
                  ? "border-dashed border-(--color-muted) text-(--color-muted)"
                  : "border-(--color-accent) text-(--color-accent)"
              }`}
            >
              <span className="block truncate font-bold">
                {rangeLabel(slotStart(me, range[0]), slotStart(me, range[1] + 1))}
              </span>
              <span className="block truncate">
                {durationLabel((range[1] - range[0] + 1) * me.slotMin)}
              </span>
            </div>
          )}
        </div>
      </div>
      <p id={HINT_ID} className="mt-2 font-mono text-[11px] text-(--color-muted)">
        Drag down a day to pick the length (on touch, press and hold a slot first; swipe to
        scroll). Keyboard: arrows move, Shift+↑/↓ extends, Enter books, Esc cancels.
      </p>
      <style>{`
        .ns-grid { touch-action: manipulation; -webkit-touch-callout: none; -webkit-user-select: none; }
        /* Accent tint over the surface colour, so it reads in both themes. */
        .ns-sel { background: color-mix(in srgb, var(--color-accent) 16%, var(--color-surface)); }
      `}</style>
    </div>
  );
}
