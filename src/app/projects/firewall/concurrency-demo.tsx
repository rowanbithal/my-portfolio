"use client";

import { useRef, useState } from "react";
import { simulateClients, type SimEvent, type SimResult } from "./lib/firewall";

const MIN_CLIENTS = 2;
const MAX_CLIENTS = 8;

export function ConcurrencyDemo() {
  const [clients, setClients] = useState(4);
  const [perClient, setPerClient] = useState(6);
  const [useMutex, setUseMutex] = useState(true);
  const [running, setRunning] = useState(false);
  const [events, setEvents] = useState<SimEvent[]>([]);
  const [result, setResult] = useState<SimResult | null>(null);
  const [ranWith, setRanWith] = useState<{ clients: number; mutex: boolean } | null>(null);
  const runId = useRef(0);

  async function spawn() {
    const id = ++runId.current;
    setRunning(true);
    setEvents([]);
    setResult(null);
    setRanWith({ clients, mutex: useMutex });
    const r = await simulateClients({
      clients,
      requestsPerClient: perClient,
      useMutex,
      seed: Math.floor(Math.random() * 2 ** 31),
      maxWorkMs: 90,
      onEvent: (e) => {
        if (runId.current === id) setEvents((prev) => [...prev, e]);
      },
    });
    if (runId.current === id) {
      setResult(r);
      setRunning(false);
    }
  }

  const columns = ranWith?.clients ?? clients;
  const lost = result
    ? {
        rules: result.addsAcknowledged - result.rulesInTable,
        requests: result.sent - result.requestsLogged,
      }
    : null;

  return (
    <div className="rounded-lg border border-(--color-line) bg-(--color-surface) p-4 font-mono text-sm">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <label className="flex flex-col gap-1 text-xs text-(--color-muted)">
          clients: <span className="text-(--color-ink)">{clients}</span>
          <input
            type="range"
            min={MIN_CLIENTS}
            max={MAX_CLIENTS}
            value={clients}
            disabled={running}
            onChange={(e) => setClients(Number(e.target.value))}
            className="accent-(--color-accent)"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-(--color-muted)">
          requests each: <span className="text-(--color-ink)">{perClient}</span>
          <input
            type="range"
            min={3}
            max={12}
            value={perClient}
            disabled={running}
            onChange={(e) => setPerClient(Number(e.target.value))}
            className="accent-(--color-accent)"
          />
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={useMutex}
            disabled={running}
            onChange={(e) => setUseMutex(e.target.checked)}
            className="accent-(--color-accent)"
          />
          <span>
            guard table with mutex{" "}
            <span className="text-(--color-muted)">(pthread_mutex_lock)</span>
          </span>
        </label>
        <button
          type="button"
          onClick={spawn}
          disabled={running}
          className="rounded-md border border-(--color-accent) px-3 py-1 text-(--color-accent) hover:bg-(--color-accent) hover:text-(--color-on-accent) disabled:opacity-50"
        >
          {running ? "running…" : `spawn ${clients} clients`}
        </button>
      </div>

      {ranWith && (
        <div
          className="mt-4 grid gap-2"
          style={{
            gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, 11rem), 1fr))`,
          }}
        >
          {Array.from({ length: columns }, (_, i) => i + 1).map((c) => (
            <ClientLog
              key={c}
              client={c}
              events={events.filter((e) => e.client === c)}
              showWait={ranWith.mutex}
            />
          ))}
        </div>
      )}

      {result && lost && ranWith && (
        <div className="mt-4 rounded-md border border-(--color-line) p-3 text-xs leading-relaxed">
          <p>
            <span className="text-(--color-muted)">requests sent:</span> {result.sent}
            {"  ·  "}
            <span className="text-(--color-muted)">in request log:</span>{" "}
            {result.requestsLogged}
          </p>
          <p>
            <span className="text-(--color-muted)">adds acknowledged:</span>{" "}
            {result.addsAcknowledged}
            {"  ·  "}
            <span className="text-(--color-muted)">rules in table:</span>{" "}
            {result.rulesInTable}
          </p>
          {lost.rules === 0 && lost.requests === 0 ? (
            <p className="mt-2 text-(--color-green)">
              ✓ State consistent — every acknowledged write is in the shared table.
              {ranWith.mutex
                ? " The mutex serialised each read-modify-write."
                : " (Got lucky this run: no two critical sections overlapped. Try more clients.)"}
            </p>
          ) : (
            <p className="mt-2 text-(--color-accent)">
              ✗ Race condition: {lost.rules} acknowledged rule
              {lost.rules === 1 ? "" : "s"} and {lost.requests} log entr
              {lost.requests === 1 ? "y" : "ies"} lost. Two clients read the same
              snapshot and the later write clobbered the earlier one. Turn the mutex
              back on.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function ClientLog({
  client,
  events,
  showWait,
}: {
  client: number;
  events: SimEvent[];
  showWait: boolean;
}) {
  return (
    <div className="min-w-0 rounded-md border border-(--color-line) p-2 text-xs">
      <p className="mb-1 text-(--color-muted)">client {client}</p>
      <ul className="space-y-1">
        {events.map((e) => (
          <li key={e.seq} className="break-words">
            <span className="text-(--color-muted)">#{e.seq} </span>
            <span>{e.request}</span>
            <br />
            <span className={e.output.includes("\n") || e.output === "" ? "text-(--color-blue)" : tone(e.output)}>
              → {summarise(e.output)}
            </span>
            {showWait && e.waited > 0 && (
              <span className="text-(--color-muted)"> (waited on {e.waited})</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function summarise(output: string): string {
  if (output === "") return "(no rules)";
  const n = output.split("\n").filter((l) => l.startsWith("Rule:")).length;
  return output.startsWith("Rule:") ? `${n} rule${n === 1 ? "" : "s"} listed` : output;
}

function tone(output: string): string {
  if (output === "Connection accepted" || output === "Rule added") return "text-(--color-green)";
  if (output === "Connection rejected" || output.startsWith("Illegal")) return "text-(--color-accent)";
  return "text-(--color-blue)";
}
