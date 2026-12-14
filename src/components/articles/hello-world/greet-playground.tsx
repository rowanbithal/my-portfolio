"use client";

/*
  A live version of the old post's code sample. Type a name, and the call
  and its return value update as you go. The "run" is just the same template
  string the function uses, so what you see is exactly what greet() returns.
*/
import { useId, useState } from "react";

function greet(name: string): string {
  return `Hello, ${name}`;
}

export function GreetPlayground() {
  const id = useId();
  const [name, setName] = useState("world");
  const result = greet(name);

  return (
    <div className="flex flex-col gap-5">
      <pre
        aria-label="Source code of greet"
        className="overflow-x-auto rounded-md border border-line bg-(--color-bg) p-4 font-mono text-xs leading-relaxed sm:text-sm"
      >
        <code>
          <span className="text-(--color-accent)">function</span> greet(name: string): string {"{"}
          {"\n"}
          {"  "}
          <span className="text-(--color-accent)">return</span> `Hello, ${"{"}name{"}"}`;
          {"\n"}
          {"}"}
        </code>
      </pre>

      <div className="flex flex-col gap-2">
        <label htmlFor={id} className="font-mono text-xs tracking-[0.14em] text-(--color-muted) uppercase">
          Your name
        </label>
        <input
          id={id}
          type="text"
          value={name}
          maxLength={40}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setName(e.target.value)}
          aria-describedby={`${id}-out`}
          className="min-h-10 w-full max-w-sm rounded-md border border-line bg-(--color-bg) px-3 py-2 font-mono text-sm text-(--color-ink) transition-colors hover:border-(--color-muted) focus-visible:border-(--color-accent) motion-reduce:transition-none"
        />
      </div>

      <div id={`${id}-out`} aria-live="polite" className="min-w-0 font-mono text-sm leading-relaxed">
        <p className="break-words text-(--color-muted)">
          <span aria-hidden>&gt; </span>greet({JSON.stringify(name)})
        </p>
        <p className="break-words">
          <span aria-hidden className="text-(--color-muted)">← </span>
          <span className="sr-only">returns </span>
          <span className="text-(--color-accent)">{JSON.stringify(result)}</span>
        </p>
      </div>

      {name.trim() === "" && (
        <p className="font-mono text-xs text-(--color-muted)">
          No name, no problem: it still says hello, just to nobody in particular.
        </p>
      )}
    </div>
  );
}
