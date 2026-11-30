"use client";

import { useEffect, useRef, useState } from "react";
import { emptyState, execute, type FirewallState } from "./lib/firewall";

type Line = { kind: "in" | "out" | "info"; text: string };

const EXAMPLES = [
  "A 147.188.192.41 443",
  "A 147.188.192.0-147.188.255.255 0-1023",
  "C 147.188.192.41 443",
  "C 147.188.200.7 80",
  "C 8.8.8.8 53",
  "L",
  "D 147.188.192.41 443",
  "R",
  "A 10.0.0.9-10.0.0.1 80",
];

const HELP = [
  "A <rule>       add a rule, e.g. A 10.0.0.1 22 or A 10.0.0.0-10.0.0.255 0-1023",
  "C <ip> <port>  check whether a connection would be accepted",
  "D <rule>       delete a rule (must match exactly)",
  "L              list rules and the queries each one accepted",
  "R              list every request received",
  "help · clear · reset   (terminal-only, not part of the protocol)",
].join("\n");

const WELCOME: Line[] = [
  {
    kind: "info",
    text: "Connected to simulated firewall server (in-browser, no real networking). Type help.",
  },
];

export function FirewallTerminal() {
  const [state, setState] = useState<FirewallState>(emptyState);
  const [lines, setLines] = useState<Line[]>(WELCOME);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  function submit(raw: string) {
    const cmd = raw.trim();
    setInput("");
    setHistIdx(-1);
    if (cmd) setHistory((h) => [...h, cmd]);

    const echo: Line = { kind: "in", text: cmd };
    switch (cmd.toLowerCase()) {
      case "help":
        setLines((l) => [...l, echo, { kind: "info", text: HELP }]);
        return;
      case "clear":
        setLines([]);
        return;
      case "reset":
        setState(emptyState());
        setLines([{ kind: "info", text: "Rule table and request log cleared." }]);
        return;
    }
    if (cmd === "") return;

    const r = execute(state, cmd);
    setState(r.state);
    setLines((l) => [
      ...l,
      echo,
      { kind: "out", text: r.output === "" ? "(empty)" : r.output },
    ]);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowUp" && history.length) {
      e.preventDefault();
      const i = histIdx === -1 ? history.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(i);
      setInput(history[i]);
    } else if (e.key === "ArrowDown" && histIdx !== -1) {
      e.preventDefault();
      const i = histIdx + 1;
      if (i >= history.length) {
        setHistIdx(-1);
        setInput("");
      } else {
        setHistIdx(i);
        setInput(history[i]);
      }
    }
  }

  return (
    <div>
      <div
        className="overflow-hidden rounded-lg border border-(--color-line) bg-(--color-surface)"
        onClick={() => inputRef.current?.focus()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-(--color-line) px-4 py-2 font-mono text-xs text-(--color-muted)">
          <span className="min-w-0 truncate">
            firewall-client — localhost:2200<span className="hidden sm:inline"> (simulated)</span>
          </span>
          <span className="shrink-0 whitespace-nowrap">
            {state.rules.length} rule{state.rules.length === 1 ? "" : "s"} ·{" "}
            {state.requests.length} req
          </span>
        </div>
        <div
          ref={scrollRef}
          className="h-72 overflow-y-auto px-4 py-3 font-mono text-sm leading-relaxed"
          role="log"
          aria-live="polite"
        >
          {lines.map((l, i) => (
            <pre
              key={i}
              className={
                "whitespace-pre-wrap break-words " +
                (l.kind === "in"
                  ? "text-(--color-ink)"
                  : l.kind === "info"
                    ? "text-(--color-muted)"
                    : outputColor(l.text))
              }
            >
              {l.kind === "in" ? (
                <>
                  <span className="text-(--color-accent)">$ </span>
                  {l.text}
                </>
              ) : (
                l.text
              )}
            </pre>
          ))}
        </div>
        <form
          className="flex items-center gap-2 border-t border-(--color-line) px-4 py-2 font-mono text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <span className="text-(--color-accent)" aria-hidden>
            $
          </span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            className="min-w-0 flex-1 bg-transparent text-(--color-ink) outline-none placeholder:text-(--color-muted)"
            placeholder="type a command, or help"
            aria-label="Firewall command"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
          <button
            type="submit"
            className="rounded-md border border-(--color-line) px-2 py-0.5 text-xs text-(--color-muted) hover:border-(--color-accent) hover:text-(--color-accent)"
          >
            send
          </button>
        </form>
      </div>

      <div className="mt-4">
        <p className="font-mono text-xs uppercase tracking-wider text-(--color-muted)">
          Try these
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => submit(ex)}
              className="rounded-md bg-(--color-accent-soft) px-3 py-1 font-mono text-xs text-(--color-accent) hover:underline"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function outputColor(text: string): string {
  if (text === "Connection accepted" || text === "Rule added" || text === "Rule deleted")
    return "text-(--color-green)";
  if (
    text === "Connection rejected" ||
    text.startsWith("Illegal") ||
    text.startsWith("Invalid") ||
    text.startsWith("Rule not found") ||
    text === "Rule invalid"
  )
    return "text-(--color-accent)";
  return "text-(--color-blue)";
}
