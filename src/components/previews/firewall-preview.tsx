"use client";

import { useRef, useState } from "react";
import { PreviewFrame, usePlayback, useTicker } from "./playback";

/*
  Firewall: a mini terminal types commands into the rule server and prints
  its replies, then clears and starts again. Every frame is a pure function
  of the tick count, so the static (reduced-motion) frame is just "the end".
*/

const SCRIPT = [
  { cmd: "A 147.188.192.0-147.188.255.255 0-1023", out: "Rule added", tone: "ink" },
  { cmd: "C 147.188.192.41 443", out: "Connection accepted", tone: "green" },
  { cmd: "C 10.0.0.7 8080", out: "Connection rejected", tone: "muted" },
] as const;

const PAUSE_BEFORE_OUT = 6;
const PAUSE_AFTER_OUT = 12;
const PAUSE_AT_END = 40;

type Line = { cmd: string; typing: boolean; out?: (typeof SCRIPT)[number] };

const TIMELINE = (() => {
  let t = 0;
  const marks = SCRIPT.map((s) => {
    const start = t;
    const typed = start + s.cmd.length;
    const out = typed + PAUSE_BEFORE_OUT;
    t = out + PAUSE_AFTER_OUT;
    return { start, typed, out };
  });
  return { marks, length: t + PAUSE_AT_END };
})();

function frameAt(tick: number): Line[] {
  const t = tick % TIMELINE.length;
  const lines: Line[] = [];
  SCRIPT.forEach((s, i) => {
    const m = TIMELINE.marks[i];
    if (t < m.start) return;
    const chars = Math.min(s.cmd.length, t - m.start);
    lines.push({
      cmd: s.cmd.slice(0, chars),
      typing: t < m.out,
      out: t >= m.out ? s : undefined,
    });
  });
  return lines;
}

const TONE = {
  ink: "text-(--color-ink)",
  green: "text-(--color-green)",
  muted: "text-(--color-muted)",
};

export function FirewallPreview({ active = true, className }: { active?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const playback = usePlayback(ref, active);
  // Start with the first rule already in, so a paused preview isn't blank.
  const [tick, setTick] = useState(TIMELINE.marks[1].start);
  useTicker(playback.playing, 55, () => setTick((t) => t + 1));
  // Reduced motion: the finished session, no cursor.
  const lines = playback.reduced ? frameAt(TIMELINE.length - 1) : frameAt(tick);
  const typingLine = lines.findIndex((l) => l.typing);

  return (
    <PreviewFrame
      frameRef={ref}
      name="firewall · ./client localhost 2200"
      label="Animated preview: a terminal adds a firewall rule, then checks two connections: one accepted, one rejected."
      playback={playback}
      frame={tick}
      className={className}
    >
      <div className="absolute inset-0 overflow-hidden px-3 py-2.5 font-mono text-[11px] leading-5">
        {lines.map((l, i) => (
          <div key={i}>
            <div className="break-all whitespace-pre-wrap">
              <span className="text-(--color-accent)">$ </span>
              <span className="text-(--color-ink)">{l.cmd}</span>
              {i === typingLine && (
                <span className="ml-px inline-block h-3 w-1.5 translate-y-0.5 bg-(--color-accent) motion-safe:animate-[preview-blink_1s_steps(1)_infinite]" />
              )}
            </div>
            {l.out && <div className={TONE[l.out.tone]}>{l.out.out}</div>}
          </div>
        ))}
        {lines.length === 0 && (
          <span className="inline-block h-3 w-1.5 translate-y-0.5 bg-(--color-accent)" />
        )}
      </div>
    </PreviewFrame>
  );
}
