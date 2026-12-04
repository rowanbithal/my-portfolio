"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { parseIntent } from "@/lib/agents/intent";
import { AgentRun, plan, type TraceEvent } from "@/lib/agents/planner";
import { createTools } from "@/lib/agents/tools";
import { LabKeyframes, useReducedMotion } from "@/app/lab/trace-view";
import { CardAction, Eyebrow } from "@/components/ui";

/*
  Home-page teaser for /lab: a compact, live agent trace that plays one short
  example (a firewall rule, run against the real engine in the browser) when
  it scrolls into view, then links to the full Agent Lab. Self-contained:
  mount it anywhere with <LabTeaser />.
*/

const GOAL = "Allow 147.188.192.41 on port 443, then check it";

const DELAY: Record<TraceEvent["kind"], number> = {
  goal: 500,
  thought: 1300,
  call: 450,
  observation: 650,
  approval: 0,
  answer: 0,
};

function line(e: TraceEvent): { tag: string; text: string; tone: "muted" | "accent" | "ink" } {
  switch (e.kind) {
    case "goal":
      return { tag: "goal", text: e.text, tone: "ink" };
    case "thought":
      return { tag: "think", text: e.text, tone: "muted" };
    case "call":
      return { tag: "call", text: `${e.tool}(${JSON.stringify(e.args)})`, tone: "accent" };
    case "observation":
      return { tag: "obs", text: `← ${e.summary} · ${e.ms} ms`, tone: "ink" };
    case "approval":
      return { tag: "ask", text: e.summary, tone: "accent" };
    case "answer":
      return { tag: "answer", text: e.text, tone: "ink" };
  }
}

export function LabTeaser({ eyebrow = true }: { eyebrow?: boolean }) {
  const reduced = useReducedMotion();
  const [events, setEvents] = useState<TraceEvent[]>([]);
  const [visible, setVisible] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLElement>(null);

  // Start when scrolled into view (once).
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const run = new AgentRun(GOAL, parseIntent(GOAL), createTools(), plan);
    setEvents([]);
    (async () => {
      for (let i = 0; i < 40 && !cancelled; i++) {
        const ev = await run.next();
        if (!ev || cancelled) break;
        setEvents(run.events);
        if (!reduced) await new Promise((r) => setTimeout(r, DELAY[ev.kind]));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, runKey, reduced]);

  useEffect(() => {
    const box = boxRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [events.length]);

  const replay = useCallback(() => setRunKey((k) => k + 1), []);
  const done = events.at(-1)?.kind === "answer";

  return (
    <section
      ref={rootRef}
      aria-labelledby="lab-teaser-title"
      className="relative overflow-hidden rounded-lg border border-line bg-(--color-surface) p-5 sm:p-6"
    >
      <LabKeyframes />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <Eyebrow className="mb-2">Agent Lab</Eyebrow>}
          <h2 id="lab-teaser-title" className="font-serif text-xl font-semibold">
            Watch an agent think, call tools, and answer
          </h2>
          <p className="mt-1 max-w-prose text-sm leading-relaxed text-(--color-muted)">
            Live demos against this site&apos;s real APIs, with a human approval before anything is written.
          </p>
        </div>
        <span className="rounded-md bg-(--color-accent-soft) px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] text-(--color-accent) uppercase">
          Live
        </span>
      </div>

      <div
        ref={boxRef}
        className="mt-4 h-56 overflow-y-auto rounded-md border border-line bg-(--color-bg) p-3 font-mono text-xs leading-relaxed"
        aria-label="Example agent trace"
        role="log"
        aria-live="off"
      >
        {events.length === 0 && <p className="text-(--color-muted)">Starting…</p>}
        <ol className="flex flex-col gap-1.5">
          {events.map((e) => {
            const l = line(e);
            return (
              <li key={e.id} className="flex min-w-0 gap-2 motion-safe:animate-[lab-in_220ms_ease-out]">
                <span className="w-12 shrink-0 text-(--color-muted) uppercase">{l.tag}</span>
                <span
                  className={`min-w-0 [overflow-wrap:anywhere] ${
                    l.tone === "accent"
                      ? "text-(--color-accent)"
                      : l.tone === "muted"
                        ? "line-clamp-2 text-(--color-muted)"
                        : "text-(--color-ink)"
                  }`}
                >
                  {l.text}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/lab" className="group">
          <CardAction icon="arrow-right">Open the Agent Lab</CardAction>
        </Link>
        <button
          type="button"
          onClick={replay}
          disabled={!done}
          className="min-h-8 rounded-md border border-line px-3 py-1 font-mono text-xs hover:border-(--color-accent) hover:text-(--color-accent) disabled:opacity-50"
        >
          ↻ Replay
        </button>
      </div>
    </section>
  );
}
