"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Json, TraceEvent } from "@/lib/agents/planner";

/*
  Shared pieces for rendering an agent trace: the reduced-motion hook, the
  typed-text effect, a collapsible syntax-tinted JSON block, and one row per
  trace event. Used by /lab and by the home-page teaser.
*/

// ── Reduced motion ───────────────────────────────────────────────────

const RM = "(prefers-reduced-motion: reduce)";
function subscribeRM(cb: () => void) {
  const mq = window.matchMedia(RM);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeRM,
    () => window.matchMedia(RM).matches,
    () => false,
  );
}

// ── Typed text ───────────────────────────────────────────────────────

/** ms per character at 1× speed. */
export const TYPE_MS = 14;

export function TypedText({ text, animate, speed = 1 }: { text: string; animate: boolean; speed?: number }) {
  const [shown, setShown] = useState(animate ? 0 : text.length);
  useEffect(() => {
    if (!animate) {
      setShown(text.length);
      return;
    }
    setShown(0);
    const step = Math.max(1, Math.round(speed * 2));
    const id = window.setInterval(() => {
      setShown((n) => {
        if (n + step >= text.length) {
          window.clearInterval(id);
          return text.length;
        }
        return n + step;
      });
    }, (TYPE_MS * step) / speed);
    return () => window.clearInterval(id);
  }, [text, animate, speed]);
  const done = shown >= text.length;
  return (
    <>
      {/* Screen readers get the whole text at once, not a character stream. */}
      <span className="sr-only">{text}</span>
      <span aria-hidden className="whitespace-pre-line">
        {text.slice(0, shown)}
        {!done && <span className="ml-px inline-block h-[1em] w-[0.5ch] translate-y-[0.15em] bg-(--color-accent)" />}
      </span>
    </>
  );
}

// ── JSON ─────────────────────────────────────────────────────────────

/** Very small JSON tinting: keys accent, strings ink, numbers/literals blue. */
function tint(json: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|\b(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?|true|false|null)\b/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(json))) {
    if (m.index > last) out.push(json.slice(last, m.index));
    if (m[1] && m[2]) {
      out.push(
        <span key={k++} className="text-(--color-accent)">
          {m[1]}
        </span>,
        m[2],
      );
    } else if (m[1]) {
      out.push(<span key={k++}>{m[1]}</span>);
    } else {
      out.push(
        <span key={k++} className="text-(--color-blue)">
          {m[3]}
        </span>,
      );
    }
    last = re.lastIndex;
  }
  out.push(json.slice(last));
  return out;
}

export function JsonBlock({
  value,
  label,
  defaultOpen = false,
  maxHeight = "max-h-72",
}: {
  value: Json | unknown;
  label: ReactNode;
  defaultOpen?: boolean;
  maxHeight?: string;
}) {
  const text = JSON.stringify(value, null, 2) ?? "null";
  return (
    <details open={defaultOpen} className="group/json mt-2 min-w-0 rounded-md border border-line bg-(--color-bg)">
      <summary className="flex min-h-8 cursor-pointer list-none items-center gap-2 px-3 py-1.5 font-mono text-xs text-(--color-muted) select-none hover:text-(--color-accent) [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="inline-block transition-transform group-open/json:rotate-90 motion-reduce:transition-none">
          ▸
        </span>
        <span className="min-w-0 truncate">{label}</span>
      </summary>
      <pre
        className={`${maxHeight} overflow-auto border-t border-line px-3 py-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-(--color-ink) [overflow-wrap:anywhere]`}
      >
        {tint(text)}
      </pre>
    </details>
  );
}

/** Entry animation for trace rows (used behind motion-safe: only). */
export function LabKeyframes() {
  return (
    <style href="lab-keyframes" precedence="default">
      {`@keyframes lab-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}`}
    </style>
  );
}

// ── Events ───────────────────────────────────────────────────────────

const KIND_LABEL: Record<TraceEvent["kind"], string> = {
  goal: "Goal",
  thought: "Thought",
  approval: "Approval",
  call: "Tool call",
  observation: "Observation",
  answer: "Answer",
};

export function eventLabel(e: TraceEvent): string {
  switch (e.kind) {
    case "goal":
      return `Goal: ${e.text}`;
    case "thought":
      return `Thought: ${e.text}`;
    case "call":
      return `Tool call: ${e.tool}`;
    case "observation":
      return `Observation from ${e.tool}: ${e.summary}${e.status ? ` (HTTP ${e.status})` : ""}`;
    case "approval":
      return e.decision === "pending"
        ? `Approval needed: ${e.summary}. Approve or reject it in the trace.`
        : `Approval ${e.decision}.`;
    case "answer":
      return `Answer: ${e.text}`;
  }
}

function secs(ms: number) {
  return `+${(ms / 1000).toFixed(1)}s`;
}

function Marker({ e }: { e: TraceEvent }) {
  const fill =
    e.kind === "call" || e.kind === "approval" || e.kind === "answer"
      ? "bg-(--color-accent)"
      : e.kind === "observation"
        ? e.ok
          ? "bg-(--color-green)"
          : "border border-(--color-muted) bg-(--color-surface)"
        : e.kind === "goal"
          ? "bg-(--color-ink)"
          : "bg-(--color-muted) opacity-60";
  return <span aria-hidden className={`absolute top-1.5 -left-[5px] h-2.5 w-2.5 rounded-[1px] ${fill}`} />;
}

export function StatusTag({ e }: { e: Extract<TraceEvent, { kind: "observation" }> }) {
  const text = e.status === null ? (e.ok ? "local · ok" : "local · error") : `HTTP ${e.status}`;
  return (
    <span
      className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] ${
        e.ok ? "bg-(--color-accent-soft) text-(--color-accent)" : "border border-(--color-muted) text-(--color-ink)"
      }`}
    >
      {e.ok ? "" : "✕ "}
      {text}
    </span>
  );
}

type RowProps = {
  e: TraceEvent;
  index: number;
  latest: boolean;
  animate: boolean;
  speed: number;
  onDecide?: (approved: boolean) => void;
};

export function TraceRow({ e, index, latest, animate, speed, onDecide }: RowProps) {
  return (
    <li className="relative min-w-0 border-l border-line pb-5 pl-5 last:pb-1 motion-safe:animate-[lab-in_220ms_ease-out]">
      <Marker e={e} />
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-xs">
        <span className="text-(--color-muted) tabular-nums">{String(index + 1).padStart(2, "0")}</span>
        <span
          className={`tracking-[0.14em] uppercase ${
            e.kind === "thought" || e.kind === "goal" ? "text-(--color-muted)" : "text-(--color-accent)"
          }`}
        >
          {KIND_LABEL[e.kind]}
        </span>
        <span className="text-(--color-muted) tabular-nums">{secs(e.t)}</span>
        {e.kind === "observation" && (
          <>
            <StatusTag e={e} />
            <span className="text-(--color-muted) tabular-nums">{e.ms} ms</span>
          </>
        )}
      </div>

      {e.kind === "goal" && (
        <>
          <p className="mt-1 text-sm font-semibold text-balance">{e.text}</p>
          <JsonBlock value={e.intent} label={`Parsed intent · ${e.intent.kind}`} />
        </>
      )}

      {e.kind === "thought" && (
        <p className="mt-1 text-sm leading-relaxed text-(--color-muted)">
          <TypedText text={e.text} animate={animate && latest} speed={speed} />
        </p>
      )}

      {e.kind === "call" && (
        <>
          <p className="mt-1 font-mono text-sm break-all text-(--color-ink)">{e.tool}()</p>
          <JsonBlock value={e.args} label="args" defaultOpen maxHeight="max-h-40" />
        </>
      )}

      {e.kind === "observation" && (
        <>
          <p className="mt-1 text-sm">
            <span className="text-(--color-muted)">←</span> {e.summary}
          </p>
          <JsonBlock value={e.data} label={`response · ${JSON.stringify(e.data).length.toLocaleString("en-GB")} chars`} />
        </>
      )}

      {e.kind === "approval" && (
        <div
          className={`mt-2 rounded-lg border bg-(--color-surface) p-4 ${
            e.decision === "pending" ? "border-(--color-accent)" : "border-line"
          }`}
        >
          <p className="font-mono text-xs tracking-[0.14em] text-(--color-accent) uppercase">Human in the loop</p>
          <p className="mt-1 text-sm font-semibold">{e.summary}</p>
          <p className="mt-1 text-xs leading-relaxed text-(--color-muted)">
            <code className="font-mono">{e.tool}</code> writes real data. Nothing is sent until you approve these exact
            arguments.
          </p>
          <JsonBlock value={e.args} label="POST body" defaultOpen maxHeight="max-h-40" />
          {e.decision === "pending" ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onDecide?.(true)}
                className="min-h-9 rounded-md bg-(--color-accent) px-4 py-2 font-mono text-sm text-(--color-on-accent) hover:opacity-90"
              >
                Approve &amp; book
              </button>
              <button
                type="button"
                onClick={() => onDecide?.(false)}
                className="min-h-9 rounded-md border border-line px-4 py-2 font-mono text-sm hover:border-(--color-accent) hover:text-(--color-accent)"
              >
                Reject
              </button>
            </div>
          ) : (
            <p className="mt-3 font-mono text-xs">
              {e.decision === "approved" ? "✓ Approved by you" : "✕ Rejected by you. Nothing was sent."}
            </p>
          )}
        </div>
      )}

      {e.kind === "answer" && (
        <div className="relative mt-2 overflow-hidden rounded-lg border border-line bg-(--color-surface) p-4 pl-5">
          <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-(--color-accent)" />
          <p className="text-sm leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">
            <TypedText text={e.text} animate={animate && latest} speed={speed} />
          </p>
          {e.links.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
              {e.links.map((l) => {
                const external = /^https?:/.test(l.href);
                return (
                  <li key={l.href + l.label} className="min-w-0">
                    {external ? (
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs break-all text-(--color-accent) hover:underline"
                      >
                        {l.label} ↗<span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      <Link href={l.href} className="font-mono text-xs break-all text-(--color-accent) hover:underline">
                        {l.label} →
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}
