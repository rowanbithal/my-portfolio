"use client";

import { useRef, useState, type ReactNode } from "react";
import { PreviewFrame, usePlayback, useTicker } from "./playback";

/*
  Music Room (NoteSpace): a mini week grid with some slots already booked.
  A pointer drags down a free day to select a block, it turns into a
  booking, a confirmation pops up, and the next drag starts elsewhere.
*/

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const HOURS = 9; // 09:00 to 18:00
const START_HOUR = 9;

/** Slots booked by "other people": [day, hour index]. */
const TAKEN = new Set(["0-0", "0-1", "1-5", "1-6", "2-2", "3-0", "3-7", "3-8", "4-3", "4-4", "0-7"]);

const DRAGS = [
  { day: 1, from: 1, to: 3, room: "Practice Room 2" },
  { day: 2, from: 4, to: 7, room: "Recital Hall" },
  { day: 4, from: 0, to: 1, room: "Studio B" },
];

const LEAD = 4; // ticks before the drag starts
const HOLD = 16; // ticks the confirmation stays up
const STEP = (d: (typeof DRAGS)[number]) => d.to - d.from + 1;
const DRAG_LEN = (d: (typeof DRAGS)[number]) => LEAD + STEP(d) + HOLD;

const CYCLE = DRAGS.reduce((n, d) => n + DRAG_LEN(d), 0);

function frameAt(tick: number) {
  let t = tick % CYCLE;
  let i = 0;
  while (t >= DRAG_LEN(DRAGS[i])) {
    t -= DRAG_LEN(DRAGS[i]);
    i++;
  }
  const drag = DRAGS[i];
  const selected = Math.max(0, Math.min(STEP(drag), t - LEAD + 1));
  return { drag, selected, booked: t >= LEAD + STEP(drag) };
}

const hh = (h: number) => `${String(START_HOUR + h).padStart(2, "0")}:00`;

export function NoteSpacePreview({ active = true, className }: { active?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const playback = usePlayback(ref, active);
  const [tick, setTick] = useState(0);
  useTicker(playback.playing, 160, () => setTick((t) => t + 1));
  // Reduced motion: the first booking, made.
  const { drag, selected, booked } = playback.reduced
    ? { drag: DRAGS[0], selected: STEP(DRAGS[0]), booked: true }
    : frameAt(tick);
  const selEnd = drag.from + selected - 1;

  return (
    <PreviewFrame
      frameRef={ref}
      name="music room · week view"
      label="Animated preview: a week calendar where a time block is dragged out on a free day and booked."
      playback={playback}
      frame={tick}
      className={className}
    >
      <div className="absolute inset-0 flex flex-col gap-1 px-3 py-2">
        <div
          className="grid gap-[3px] font-mono text-[9px] text-(--color-muted)"
          style={{ gridTemplateColumns: `2.25rem repeat(${DAYS.length}, minmax(0, 1fr))` }}
        >
          <span />
          {DAYS.map((d, i) => (
            <span key={d} className={`text-center ${i === drag.day && selected > 0 ? "text-(--color-accent)" : ""}`}>
              {d}
            </span>
          ))}
        </div>
        <div
          className="grid min-h-0 flex-1 gap-[3px]"
          style={{
            gridTemplateColumns: `2.25rem repeat(${DAYS.length}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${HOURS}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: HOURS }, (_, h) => (
            <FragmentRow key={h} h={h}>
              {DAYS.map((_, d) => {
                const inSel = d === drag.day && h >= drag.from && h <= selEnd && selected > 0;
                const isHead = inSel && h === selEnd && !booked;
                const taken = TAKEN.has(`${d}-${h}`);
                return (
                  <span
                    key={d}
                    className={`relative rounded-[1px] ${
                      inSel
                        ? booked
                          ? "bg-(--color-accent)"
                          : "bg-(--color-accent)/30 ring-1 ring-(--color-accent) ring-inset"
                        : taken
                          ? "bg-(--color-muted)/35"
                          : "bg-(--color-faint)"
                    }`}
                  >
                    {isHead && (
                      <span className="absolute -right-1 -bottom-1 h-2 w-2 rounded-[1px] border border-(--color-bg) bg-(--color-ink)" />
                    )}
                  </span>
                );
              })}
            </FragmentRow>
          ))}
        </div>
      </div>
      {booked && (
        <div
          key={drag.room}
          className="absolute right-3 bottom-2.5 rounded-md border border-line bg-surface px-2.5 py-1.5 font-mono text-[10px] leading-snug shadow-[0_6px_16px_-10px_rgba(0,0,0,0.4)] motion-safe:animate-[preview-pop_320ms_ease-out]"
        >
          <span className="text-(--color-accent)">✓ Booked</span>{" "}
          <span className="text-(--color-muted)">
            {drag.room} · {DAYS[drag.day]} {hh(drag.from)}–{hh(drag.to + 1)}
          </span>
        </div>
      )}
    </PreviewFrame>
  );
}

function FragmentRow({ h, children }: { h: number; children: ReactNode }) {
  return (
    <>
      <span className="self-center font-mono text-[9px] leading-none text-(--color-muted)">
        {h % 2 === 0 ? hh(h) : ""}
      </span>
      {children}
    </>
  );
}
