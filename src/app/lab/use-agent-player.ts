"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseIntent } from "@/lib/agents/intent";
import { AgentRun, plan, type TraceEvent, type Tools } from "@/lib/agents/planner";
import { TYPE_MS } from "./trace-view";

export type Phase = "idle" | "running" | "waiting" | "done";

/** How long to linger on an event before the next one, at 1× speed. */
function pause(e: TraceEvent | undefined, reduced: boolean): number {
  if (!e) return 200;
  switch (e.kind) {
    case "goal":
      return 500;
    case "thought":
      return reduced ? 900 : Math.min(3200, e.text.length * TYPE_MS) + 450;
    case "call":
      return 450;
    case "observation":
      return 700;
    default:
      return 300;
  }
}

/**
 * Drives an AgentRun one event at a time: auto-play with a speed factor,
 * pause, single-step, and a hard stop at approvals.
 */
export function useAgentPlayer(makeTools: () => Tools, reduced: boolean) {
  const [events, setEvents] = useState<TraceEvent[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [running, setRunning] = useState<string | null>(null);
  const runRef = useRef<AgentRun | null>(null);
  const busy = useRef(false);

  const sync = useCallback((run: AgentRun) => {
    setEvents(run.events);
    setPhase(run.done ? "done" : run.waitingForApproval ? "waiting" : "running");
  }, []);

  const advance = useCallback(async () => {
    const run = runRef.current;
    if (!run || busy.current || run.done || run.waitingForApproval) return;
    busy.current = true;
    setRunning(run.runningTool);
    try {
      await run.next();
    } finally {
      busy.current = false;
    }
    if (runRef.current !== run) return; // reset mid-call
    setRunning(null);
    sync(run);
  }, [sync]);

  const start = useCallback(
    (goal: string, opts: { autoplay?: boolean } = {}) => {
      const text = goal.trim();
      if (!text) return;
      const run = new AgentRun(text, parseIntent(text), makeTools(), plan);
      runRef.current = run;
      busy.current = false;
      setRunning(null);
      setEvents([]);
      setPhase("running");
      setPlaying(opts.autoplay ?? true);
      // Show the goal (and its parsed intent) straight away.
      void advance();
    },
    [makeTools, advance],
  );

  // Auto-play loop.
  const last = events.at(-1);
  useEffect(() => {
    if (!playing || phase !== "running" || running) return;
    const id = window.setTimeout(() => void advance(), pause(last, reduced) / speed);
    return () => window.clearTimeout(id);
  }, [playing, phase, running, last, reduced, speed, advance]);

  const step = useCallback(() => {
    setPlaying(false);
    void advance();
  }, [advance]);

  const decide = useCallback(
    (approved: boolean) => {
      const run = runRef.current;
      if (!run) return;
      run.decide(approved);
      sync(run);
    },
    [sync],
  );

  const reset = useCallback(() => {
    runRef.current = null;
    busy.current = false;
    setRunning(null);
    setEvents([]);
    setPhase("idle");
  }, []);

  return { events, phase, playing, setPlaying, speed, setSpeed, running, start, step, decide, reset };
}
