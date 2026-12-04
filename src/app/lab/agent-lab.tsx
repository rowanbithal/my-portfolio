"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createTools, TOOL_INFO } from "@/lib/agents/tools";
import { JsonBlock, LabKeyframes, TraceRow, eventLabel, useReducedMotion } from "./trace-view";
import { useAgentPlayer } from "./use-agent-player";

export const SUGGESTED_GOALS = [
  { label: "Book a piano room", goal: "Find a free piano room tomorrow afternoon for 1 hour and book it" },
  { label: "Estimate a flat", goal: "Estimate a 2-bed flat in Hackney" },
  { label: "Firewall rule", goal: "Allow 147.188.192.41 on port 443 and check 147.188.192.41:443" },
  { label: "Search the site", goal: "What has Rowan built with reinforcement learning?" },
  { label: "Something it can't do", goal: "Order me a pizza" },
];

const SPEEDS = [0.5, 1, 2, 4];

const btn =
  "inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line bg-(--color-surface) px-3 py-1.5 font-mono text-xs transition-colors hover:border-(--color-accent) hover:text-(--color-accent) disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:text-(--color-ink) motion-reduce:transition-none";

export function AgentLab() {
  const reduced = useReducedMotion();
  const p = useAgentPlayer(createTools, reduced);
  const [goal, setGoal] = useState(SUGGESTED_GOALS[0].goal);
  const [raw, setRaw] = useState(false);
  const inputId = useId();
  const speedId = useId();
  const endRef = useRef<HTMLDivElement>(null);
  const traceRef = useRef<HTMLElement>(null);

  const latest = p.events.at(-1);
  const announce =
    p.phase === "waiting"
      ? eventLabel(p.events.findLast((e) => e.kind === "approval")!)
      : latest
        ? `Step ${p.events.length}. ${eventLabel(latest)}`
        : "";

  // Keep the newest step in view inside the trace box (not the page).
  useEffect(() => {
    const el = endRef.current;
    const box = el?.parentElement;
    if (el && box && box.scrollHeight > box.clientHeight) {
      box.scrollTo({ top: box.scrollHeight, behavior: reduced ? "auto" : "smooth" });
    }
  }, [p.events.length, p.phase, reduced]);

  const run = (g: string) => {
    setGoal(g);
    p.start(g);
    // Stacked layout: the trace sits below the form, so bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      traceRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  };

  const finished = p.phase === "done";
  const canStep = p.phase === "running" && !p.running;

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
      <LabKeyframes />
      {/* ── Left: goal + tools ─────────────────────────────── */}
      <div className="flex min-w-0 flex-col gap-6">
        <form
          className="rounded-lg border border-line bg-(--color-surface) p-5"
          onSubmit={(e) => {
            e.preventDefault();
            run(goal);
          }}
        >
          <label htmlFor={inputId} className="font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase">
            Give the agent a goal
          </label>
          <textarea
            id={inputId}
            value={goal}
            maxLength={300}
            rows={3}
            onChange={(e) => setGoal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                run(goal);
              }
            }}
            className="mt-2 block w-full resize-y rounded-md border border-line bg-(--color-bg) px-3 py-2 text-sm leading-relaxed focus:border-(--color-accent)"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="min-h-9 rounded-md bg-(--color-accent) px-4 py-2 font-mono text-sm text-(--color-on-accent) hover:opacity-90"
            >
              Run agent →
            </button>
            <span className="font-mono text-xs text-(--color-muted)">Enter to run</span>
          </div>
          <p className="mt-5 font-mono text-xs text-(--color-muted)">Or try one:</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {SUGGESTED_GOALS.map((s) => (
              <li key={s.goal}>
                <button
                  type="button"
                  onClick={() => run(s.goal)}
                  title={s.goal}
                  className="min-h-8 rounded-md bg-(--color-accent-soft) px-3 py-1 text-left font-mono text-xs text-(--color-accent) ring-(--color-accent) hover:ring-1"
                >
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
        </form>

        <section aria-labelledby="lab-tools" className="rounded-lg border border-line bg-(--color-panel) p-4 sm:p-5">
          <h3 id="lab-tools" className="font-mono text-xs tracking-[0.14em] text-(--color-muted) uppercase">
            Tools it can call
          </h3>
          <ul className="mt-3 flex flex-col gap-2">
            {TOOL_INFO.map((t) => (
              <li
                key={t.name}
                className={`rounded-md border bg-(--color-surface) px-3 py-2 ${
                  p.running === t.name ? "border-(--color-accent)" : "border-line"
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <code className="font-mono text-xs break-all text-(--color-accent)">{t.name}</code>
                  <span className="font-mono text-[11px] text-(--color-muted)">
                    {t.effect === "write" ? "write · needs approval" : "read"}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[11px] break-all text-(--color-muted)">{t.endpoint}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* ── Right: trace ───────────────────────────────────── */}
      <section ref={traceRef} aria-labelledby="lab-trace" className="flex min-w-0 flex-col rounded-lg border border-line bg-(--color-surface)">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <h3 id="lab-trace" className="flex items-center gap-2 font-mono text-xs tracking-[0.14em] uppercase">
            <span
              aria-hidden
              className={`h-1.5 w-1.5 rounded-[1px] ${
                p.phase === "running" && p.playing ? "bg-(--color-accent) motion-safe:animate-pulse" : "bg-(--color-muted)"
              }`}
            />
            Trace
            <span className="text-(--color-muted) normal-case tracking-normal">
              {p.phase === "idle"
                ? "· ready"
                : p.phase === "waiting"
                  ? "· waiting for you"
                  : finished
                    ? `· done in ${p.events.length} steps`
                    : p.playing
                      ? "· playing"
                      : "· paused"}
            </span>
          </h3>
          <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Playback">
            <button
              type="button"
              className={btn}
              disabled={p.phase !== "running"}
              aria-pressed={p.playing}
              onClick={() => p.setPlaying(!p.playing)}
            >
              <span aria-hidden>{p.playing ? "❚❚" : "▶"}</span> {p.playing ? "Pause" : "Play"}
            </button>
            <button type="button" className={btn} disabled={!canStep} onClick={p.step}>
              <span aria-hidden>↦</span> Step
            </button>
            <label htmlFor={speedId} className="sr-only">
              Speed
            </label>
            <select
              id={speedId}
              value={p.speed}
              onChange={(e) => p.setSpeed(Number(e.target.value))}
              className={`${btn} pr-2`}
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}× speed
                </option>
              ))}
            </select>
            <button type="button" className={btn} aria-pressed={raw} onClick={() => setRaw((r) => !r)}>
              {"{ }"} Raw trace
            </button>
            <button type="button" className={btn} disabled={p.phase === "idle"} onClick={() => p.reset()}>
              Reset
            </button>
          </div>
        </div>

        <div className="max-h-[44rem] min-h-80 overflow-y-auto px-4 py-5 sm:px-6">
          {p.phase === "idle" ? (
            <div className="flex h-full min-h-64 flex-col items-start justify-center gap-2 text-sm text-(--color-muted)">
              <p className="font-mono text-xs tracking-[0.14em] uppercase">No run yet</p>
              <p className="max-w-prose leading-relaxed">
                Pick a goal or write your own. You&apos;ll see each thought, the exact tool call, the real response and
                the answer, one step at a time.
              </p>
            </div>
          ) : raw ? (
            <JsonBlock value={p.events} label={`${p.events.length} events · JSON`} defaultOpen maxHeight="max-h-[38rem]" />
          ) : (
            <ol className="ml-1.5 min-w-0">
              {p.events.map((e, i) => (
                <TraceRow
                  key={e.id}
                  e={e}
                  index={i}
                  latest={i === p.events.length - 1}
                  animate={!reduced}
                  speed={p.speed}
                  onDecide={p.decide}
                />
              ))}
              {p.running && (
                <li className="relative border-l border-dashed border-line pb-1 pl-5 font-mono text-xs text-(--color-muted)">
                  <span
                    aria-hidden
                    className="absolute top-1 -left-[5px] h-2.5 w-2.5 rounded-[1px] bg-(--color-accent) motion-safe:animate-pulse"
                  />
                  Calling {p.running}…
                </li>
              )}
            </ol>
          )}
          <div ref={endRef} />
        </div>
        {/* One polite announcement per step; the typed text itself isn't live. */}
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {announce}
        </p>
      </section>
    </div>
  );
}
