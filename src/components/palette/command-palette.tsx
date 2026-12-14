"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { ACCENTS, DEFAULT_ACCENT } from "@/lib/accent";
import { fuzzyFilter } from "@/lib/palette/fuzzy";
import {
  PALETTE_OPEN_EVENT,
  currentAccent,
  pushRecent,
  readHistory,
  readRecent,
  openGridGame,
  setAccent,
  setTheme,
  writeHistory,
} from "@/lib/palette/actions";
import {
  complete,
  cwdFromPathname,
  promptFor,
  run,
  type Effect,
  type Line,
  type TerminalContext,
} from "@/lib/palette/terminal";
import type { PaletteData } from "@/lib/palette/types";
import { useThemePreference } from "@/components/theme-toggle";
import { GROUP_ORDER, buildItems, type PaletteItem } from "./items";
import { MobilePaletteButton } from "./palette-button";

type Mode = "search" | "terminal";

type LogEntry =
  | { id: number; kind: "cmd"; prompt: string; text: string }
  | { id: number; kind: "out"; line: Line };

const ACCENT_IDS = ACCENTS.map((a) => a.id);

function subscribeAccent(cb: () => void) {
  window.addEventListener("accentchange", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("accentchange", cb);
    window.removeEventListener("storage", cb);
  };
}

function isEditable(el: EventTarget | null) {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || !!el.closest("input, textarea, select, [contenteditable]");
}

function lineText(l: Line) {
  return l.segs.map((s) => (typeof s === "string" ? s : s.text)).join("");
}

const toneClass: Record<NonNullable<Line["tone"]> | "none", string> = {
  none: "text-(--color-ink)",
  muted: "text-(--color-muted)",
  accent: "text-(--color-accent)",
  error: "text-(--color-accent)",
};

// Caret blink. Under reduced motion it stays solid.
const CARET_CSS = `
@keyframes palette-caret { 0%, 49% { opacity: 1 } 50%, 100% { opacity: 0 } }
.palette-caret { animation: palette-caret 1.06s steps(1) infinite; }
@media (prefers-reduced-motion: reduce) { .palette-caret { animation: none; } }
`;

const GREETING: Line[] = [
  { segs: ["rowan@bithal — a shell for this site. Type help to list commands."], tone: "muted" },
];

export function CommandPalette({ data }: { data: PaletteData }) {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const themePref = useThemePreference();
  const accent = useSyncExternalStore(subscribeAccent, currentAccent, () => DEFAULT_ACCENT);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const nextId = useRef(1);
  // The intended open state, updated synchronously, so a quick Esc then ⌘K
  // doesn't read the dialog before its effect has closed it.
  const openRef = useRef(false);

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("search");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [termInput, setTermInput] = useState("");
  const [caretAt, setCaretAt] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const [announce, setAnnounce] = useState("");
  const [toast, setToast] = useState("");

  const uid = useId();
  const listId = `${uid}-list`;
  const titleId = `${uid}-title`;
  const optId = (i: number) => `${uid}-opt-${i}`;

  const items = useMemo(() => buildItems(data), [data]);
  const cwd = useMemo(() => cwdFromPathname(pathname), [pathname]);
  const prompt = promptFor(cwd);

  // ── Open / close ──────────────────────────────────────────────────

  const show = useCallback((m: Mode = "search") => {
    if (openRef.current) {
      setMode(m);
      return;
    }
    const el = document.activeElement;
    restoreRef.current = el instanceof HTMLElement && el !== document.body ? el : null;
    setMode(m);
    setQuery("");
    setActive(0);
    setRecent(readRecent());
    setHistory(readHistory());
    setHistIdx(null);
    openRef.current = true;
    setOpen(true);
  }, []);

  const hide = useCallback(() => {
    openRef.current = false;
    setOpen(false);
  }, []);

  // Drive the native modal dialog: top layer, inert page behind it.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      inputRef.current?.focus();
    } else if (!open && d.open) {
      d.close();
      const back = restoreRef.current;
      restoreRef.current = null;
      if (back && back.isConnected) back.focus();
    }
  }, [open]);

  // Mode switches keep focus in the (re-rendered) input.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [mode, open]);

  // Global shortcuts: ⌘K / Ctrl+K toggle, "/" opens (not while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (openRef.current) hide();
        else show();
        return;
      }
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.defaultPrevented &&
        !openRef.current &&
        !isEditable(e.target) &&
        // Another modal (e.g. NoteSpace's booking dialog) owns the keyboard.
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        show();
      }
    };
    const onOpen = (e: Event) => {
      const m = (e as CustomEvent<{ mode?: Mode }>).detail?.mode;
      show(m === "terminal" ? "terminal" : "search");
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(PALETTE_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(PALETTE_OPEN_EVENT, onOpen);
    };
  }, [show, hide]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast((t) => (t === message ? "" : t)), 2200);
  }

  // ── Search mode ───────────────────────────────────────────────────

  type Row = { item: PaletteItem; indices: number[]; group: string };

  const rows: Row[] = useMemo(() => {
    if (mode !== "search") return [];
    const q = query.trim();
    if (!q) {
      const byId = new Map(items.map((it) => [it.id, it]));
      const rec = recent
        .map((id) => byId.get(id))
        .filter((x): x is PaletteItem => !!x)
        .map((item) => ({ item, indices: [], group: "Recent" }));
      const rest = GROUP_ORDER.flatMap((g) =>
        items.filter((it) => it.group === g).map((item) => ({ item, indices: [], group: g as string })),
      );
      return [...rec, ...rest];
    }
    const ranked = fuzzyFilter(items, q);
    // Keep sections, ordered by each section's best hit.
    const groups = new Map<string, Row[]>();
    for (const r of ranked) {
      const g = r.item.group;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g)!.push({ item: r.item, indices: r.indices, group: g });
    }
    return [...groups.values()].flat();
  }, [mode, query, items, recent]);

  useEffect(() => {
    if (mode === "search") setAnnounce(query.trim() ? `${rows.length} result${rows.length === 1 ? "" : "s"}` : "");
  }, [rows.length, query, mode]);

  // Keep the active option in view.
  useEffect(() => {
    if (!open || mode !== "search") return;
    document.getElementById(optId(active))?.scrollIntoView({ block: "nearest" });
    // optId is stable for a given uid
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, open, mode]);

  function select(item: PaletteItem) {
    pushRecent(item.id);
    const a = item.action;
    switch (a.kind) {
      case "navigate":
        hide();
        router.push(a.href);
        break;
      case "assign":
        hide();
        window.location.assign(a.href);
        break;
      case "external":
        window.open(a.href, "_blank", "noopener,noreferrer");
        hide();
        break;
      case "copy":
        navigator.clipboard?.writeText(a.text).then(
          () => flash(a.message),
          () => flash(`Email: ${a.text}`),
        );
        hide();
        break;
      case "theme":
        setTheme(a.value);
        hide();
        flash(`Theme: ${a.value}`);
        break;
      case "accent":
        setAccent(a.value);
        hide();
        flash(`Accent: ${a.value}`);
        break;
      case "terminal":
        enterTerminal("");
        break;
      case "play":
        hide();
        // After the palette's dialog has closed, so focus can move to the
        // board. Elsewhere, go to the home page, which focuses it on #play.
        setTimeout(() => openGridGame() || router.push("/#play"), 0);
        break;
    }
  }

  function onSearchKey(e: React.KeyboardEvent<HTMLInputElement>) {
    const n = rows.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (n) setActive((i) => (i + 1) % n);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (n) setActive((i) => (i - 1 + n) % n);
    } else if (e.key === "Home" && e.ctrlKey) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End" && e.ctrlKey) {
      e.preventDefault();
      setActive(Math.max(0, n - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const r = rows[active];
      if (r) select(r.item);
    }
  }

  // ── Terminal mode ─────────────────────────────────────────────────

  function enterTerminal(initial: string) {
    setMode("terminal");
    setTermInput(initial);
    setCaretAt(initial.length);
    setHistIdx(null);
    setLog((l) => (l.length ? l : GREETING.map((line) => ({ id: nextId.current++, kind: "out" as const, line }))));
    setAnnounce("Terminal mode. Type help to list commands.");
  }

  const ctx: TerminalContext = { data, history, cwd, accents: ACCENT_IDS };

  function applyEffect(effect: Effect) {
    switch (effect.kind) {
      case "navigate":
        if (effect.href.startsWith("/demos/")) window.location.assign(effect.href);
        else router.push(effect.href);
        break;
      case "open":
        window.open(effect.href, "_blank", "noopener,noreferrer");
        break;
      case "theme":
        setTheme(effect.value);
        break;
      case "accent":
        setAccent(effect.value);
        break;
      case "play":
        hide();
        setTimeout(() => openGridGame() || router.push("/#play"), 0);
        break;
      case "clear":
        setLog([]);
        break;
      case "exit":
        setMode("search");
        setQuery("");
        setActive(0);
        setAnnounce("Command palette");
        break;
    }
  }

  function submitCommand() {
    const text = termInput;
    const trimmed = text.trim();
    const result = run(text, ctx);
    const entries: LogEntry[] = [
      { id: nextId.current++, kind: "cmd", prompt, text },
      ...result.lines.map((line) => ({ id: nextId.current++, kind: "out" as const, line })),
    ];
    setLog((l) => [...l, ...entries].slice(-400));
    if (trimmed) {
      const h = history[history.length - 1] === trimmed ? history : [...history, trimmed];
      setHistory(h);
      writeHistory(h);
    }
    setHistIdx(null);
    setTermInput("");
    setCaretAt(0);
    setAnnounce(result.lines.map(lineText).join(". ") || (trimmed ? `${trimmed} done` : ""));
    if (result.effect) applyEffect(result.effect);
  }

  function onTermKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      submitCommand();
    } else if (e.key === "ArrowUp") {
      if (!history.length) return;
      e.preventDefault();
      const i = histIdx === null ? history.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(i);
      setTermInput(history[i]);
      setCaretAt(history[i].length);
    } else if (e.key === "ArrowDown") {
      if (histIdx === null) return;
      e.preventDefault();
      const i = histIdx + 1;
      if (i >= history.length) {
        setHistIdx(null);
        setTermInput("");
        setCaretAt(0);
      } else {
        setHistIdx(i);
        setTermInput(history[i]);
        setCaretAt(history[i].length);
      }
    } else if (e.key === "Tab" && !e.shiftKey && termInput.trim()) {
      // Tab completes while there is something to complete; on an empty
      // line it moves focus as usual (to the links in the output).
      e.preventDefault();
      const c = complete(termInput, ctx);
      setTermInput(c.value);
      setCaretAt(c.value.length);
      if (c.options.length) {
        setLog((l) => [
          ...l,
          { id: nextId.current++, kind: "cmd", prompt, text: termInput },
          { id: nextId.current++, kind: "out", line: { segs: [c.options.join("  ")], tone: "muted" } },
        ]);
        setAnnounce(`${c.options.length} completions: ${c.options.join(", ")}`);
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLog([]);
    } else if (e.key === "Backspace" && !termInput) {
      // Backspace on an empty prompt goes back to search, like deleting ">".
      e.preventDefault();
      applyEffect({ kind: "exit" });
    }
  }

  // Scroll the log to the newest line.
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log, mode]);

  // ── Focus trap (the native modal already makes the page inert; this
  //    keeps Tab cycling inside the dialog instead of the browser UI) ──

  function onDialogKey(e: React.KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== "Tab" || e.defaultPrevented) return;
    const d = dialogRef.current;
    if (!d) return;
    const f = Array.from(
      d.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
    ).filter((el) => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // ── Render ────────────────────────────────────────────────────────

  function renderLine(l: Line) {
    return l.segs.map((s, i) => {
      if (typeof s === "string") return <Fragment key={i}>{s}</Fragment>;
      if (s.external || s.href.startsWith("mailto:")) {
        return (
          <a
            key={i}
            href={s.href}
            {...(s.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="rounded-sm text-(--color-accent) underline underline-offset-2 hover:opacity-80"
          >
            {s.text}
            {s.external && <span className="sr-only"> (opens in a new tab)</span>}
          </a>
        );
      }
      return (
        <a
          key={i}
          href={s.href}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            router.push(s.href);
            inputRef.current?.focus();
          }}
          className="rounded-sm text-(--color-accent) underline underline-offset-2 hover:opacity-80"
        >
          {s.text}
        </a>
      );
    });
  }

  function highlight(text: string, indices: number[]) {
    if (!indices.length) return text;
    const set = new Set(indices);
    return text.split("").map((ch, i) =>
      set.has(i) ? (
        <mark key={i} className="bg-transparent font-bold text-(--color-accent)">
          {ch}
        </mark>
      ) : (
        <Fragment key={i}>{ch}</Fragment>
      ),
    );
  }

  function currentMark(item: PaletteItem) {
    if (item.action.kind === "theme" && item.action.value === themePref) return "current";
    if (item.action.kind === "accent" && item.action.value === accent) return "current";
    return item.hint;
  }

  let lastGroup = "";

  return (
    <>
      <style>{CARET_CSS}</style>
      <MobilePaletteButton hidden={open} />
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        data-command-palette
        data-mode={mode}
        onCancel={(e) => {
          e.preventDefault();
          hide();
        }}
        onClose={() => {
          // The close event is queued: if ⌘K reopened the dialog meanwhile,
          // it is stale. Only sync when the dialog really is closed.
          if (!dialogRef.current?.open) hide();
        }}
        onKeyDown={onDialogKey}
        onClick={(e) => {
          // A click on the backdrop (the dialog box itself, outside the panel) closes.
          if (e.target === dialogRef.current) hide();
        }}
        className="mx-auto mt-[12vh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-md border border-(--color-line) bg-(--color-surface) p-0 font-mono text-(--color-ink) shadow-[0_24px_64px_-24px_rgba(0,0,0,0.5)] backdrop:bg-black/50 sm:mt-[14vh]"
      >
        <h2 id={titleId} className="sr-only">
          {mode === "terminal" ? "Terminal" : "Command palette"}
        </h2>
        <div aria-live="polite" role="status" className="sr-only">
          {open ? announce : ""}
        </div>

        {mode === "search" ? (
          <>
            <div className="flex items-center gap-3 border-b border-(--color-line) px-4">
              <span aria-hidden className="text-(--color-accent)">
                ⌘
              </span>
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={rows.length ? optId(active) : undefined}
                aria-label="Search pages and actions. Type > for the terminal."
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Search pages, projects, actions…  (> for terminal)"
                value={query}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v.startsWith(">")) {
                    enterTerminal(v.slice(1).replace(/^\s+/, ""));
                    return;
                  }
                  setQuery(v);
                  setActive(0);
                }}
                onKeyDown={onSearchKey}
                className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-(--color-muted) focus-visible:outline-none sm:h-14 sm:text-base"
              />
              <button
                type="button"
                onClick={hide}
                aria-label="Close command palette"
                className="rounded-md border border-(--color-line) px-1.5 py-0.5 text-[11px] text-(--color-muted) hover:border-(--color-accent) hover:text-(--color-accent)"
              >
                esc
              </button>
            </div>

            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label="Results"
              className="max-h-[min(60vh,26rem)] overflow-y-auto overscroll-contain p-2"
            >
              {rows.length === 0 && (
                <p className="px-3 py-6 text-center text-sm text-(--color-muted)">
                  No matches. Try{" "}
                  <button
                    type="button"
                    className="rounded-md text-(--color-accent) underline underline-offset-2"
                    onClick={() => enterTerminal("")}
                  >
                    the terminal
                  </button>
                  .
                </p>
              )}
              {rows.map((r, i) => {
                const heading = r.group !== lastGroup ? r.group : null;
                lastGroup = r.group;
                const selected = i === active;
                const mark = currentMark(r.item);
                return (
                  <Fragment key={`${r.group}:${r.item.id}`}>
                    {heading && (
                      <div
                        role="presentation"
                        className="px-3 pt-3 pb-1.5 text-[11px] tracking-[0.14em] text-(--color-muted) uppercase first:pt-1"
                      >
                        {heading}
                      </div>
                    )}
                    <div
                      id={optId(i)}
                      role="option"
                      aria-selected={selected}
                      data-palette-item={r.item.id}
                      onMouseMove={() => active !== i && setActive(i)}
                      onClick={() => select(r.item)}
                      className={`relative flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm ${
                        selected ? "bg-(--color-accent-soft)" : ""
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-sm ${
                          selected ? "bg-(--color-accent)" : "bg-transparent"
                        }`}
                      />
                      {r.item.group === "Accent" && r.item.action.kind === "accent" ? (
                        <span
                          aria-hidden
                          className="h-3 w-3 flex-none rounded-full"
                          style={{ background: `var(--swatch-${r.item.action.value})` }}
                        />
                      ) : (
                        <span aria-hidden className={`w-3 flex-none text-center ${selected ? "text-(--color-accent)" : "text-(--color-muted)"}`}>
                          {r.item.group === "Actions" || r.item.group === "Theme" ? "›" : "/"}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate ${selected ? "text-(--color-accent)" : ""}`}>
                          {highlight(r.item.title, r.indices)}
                        </span>
                        {r.item.subtitle && (
                          <span className="block truncate text-xs text-(--color-muted)">{r.item.subtitle}</span>
                        )}
                      </span>
                      {mark && (
                        <span
                          className={`hidden flex-none rounded-md border px-1.5 py-0.5 text-[11px] sm:inline ${
                            mark === "current"
                              ? "border-(--color-accent) text-(--color-accent)"
                              : "border-(--color-line) text-(--color-muted)"
                          }`}
                        >
                          {mark}
                        </span>
                      )}
                    </div>
                  </Fragment>
                );
              })}
            </div>

            <div
              aria-hidden
              className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-(--color-line) bg-(--color-bg) px-4 py-2 text-[11px] text-(--color-muted)"
            >
              <span><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</span>
              <span><Kbd>↵</Kbd> select</span>
              <span><Kbd>&gt;</Kbd> terminal</span>
              <span className="hidden sm:inline"><Kbd>esc</Kbd> close</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-(--color-line) px-4 py-2 text-[11px] text-(--color-muted)">
              <span className="tracking-[0.14em] uppercase">
                <span aria-hidden className="mr-2 inline-block h-2 w-2 rounded-[1px] bg-(--color-accent)" />
                Terminal
              </span>
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyEffect({ kind: "exit" })}
                  className="rounded-md border border-(--color-line) px-1.5 py-0.5 hover:border-(--color-accent) hover:text-(--color-accent)"
                >
                  exit
                </button>
                <button
                  type="button"
                  onClick={hide}
                  aria-label="Close terminal"
                  className="rounded-md border border-(--color-line) px-1.5 py-0.5 hover:border-(--color-accent) hover:text-(--color-accent)"
                >
                  esc
                </button>
              </span>
            </div>
            <div
              ref={logRef}
              data-terminal-log
              className="h-[min(55vh,24rem)] overflow-y-auto overscroll-contain bg-(--color-bg) px-4 py-3 text-[13px] leading-relaxed sm:text-sm"
              onClick={(e) => {
                if (!(e.target as HTMLElement).closest("a, button") && !window.getSelection()?.toString()) {
                  inputRef.current?.focus();
                }
              }}
            >
              {log.map((entry) =>
                entry.kind === "cmd" ? (
                  <div key={entry.id} className="break-words whitespace-pre-wrap">
                    <span className="text-(--color-accent)">{entry.prompt}</span> {entry.text}
                  </div>
                ) : (
                  <div
                    key={entry.id}
                    data-terminal-line
                    className={`break-words whitespace-pre-wrap ${toneClass[entry.line.tone ?? "none"]}`}
                  >
                    {entry.line.tone === "error" && <span aria-hidden>! </span>}
                    {renderLine(entry.line)}
                  </div>
                ),
              )}
              <div className="flex items-baseline gap-2">
                <label htmlFor={`${uid}-term`} className="flex-none text-(--color-accent)">
                  <span aria-hidden>{prompt}</span>
                  <span className="sr-only">Terminal command</span>
                </label>
                <div className="relative min-w-0 flex-1">
                  <input
                    ref={inputRef}
                    id={`${uid}-term`}
                    data-terminal-input
                    type="text"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    value={termInput}
                    onChange={(e) => {
                      setTermInput(e.target.value);
                      setCaretAt(e.target.selectionStart ?? e.target.value.length);
                      setHistIdx(null);
                    }}
                    onSelect={(e) => setCaretAt(e.currentTarget.selectionStart ?? termInput.length)}
                    onKeyDown={onTermKey}
                    className="w-full bg-transparent text-(--color-ink) caret-transparent outline-none focus-visible:outline-none"
                  />
                  {/* The block caret, drawn after the text up to the cursor. */}
                  <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre">
                    <span className="invisible">{termInput.slice(0, caretAt)}</span>
                    <span className="palette-caret inline-block h-[1.1em] w-[0.6em] translate-y-[0.15em] bg-(--color-accent)" />
                  </div>
                </div>
              </div>
            </div>
            <div
              aria-hidden
              className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-(--color-line) bg-(--color-bg) px-4 py-2 text-[11px] text-(--color-muted)"
            >
              <span><Kbd>tab</Kbd> complete</span>
              <span><Kbd>↑</Kbd> history</span>
              <span className="hidden sm:inline"><Kbd>exit</Kbd> back to search</span>
              <span className="hidden sm:inline"><Kbd>esc</Kbd> close</span>
            </div>
          </>
        )}
      </dialog>

      {/* Always mounted, so screen readers announce what lands in it. */}
      <div role="status" aria-live="polite" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
        {toast && (
          <div
            data-palette-toast
            className="rounded-md border border-(--color-line) bg-(--color-surface) px-3 py-2 font-mono text-xs whitespace-nowrap text-(--color-ink) shadow-[0_8px_24px_-12px_rgba(0,0,0,0.35)]"
          >
            <span aria-hidden className="mr-2 text-(--color-accent)">✓</span>
            {toast}
          </div>
        )}
      </div>
    </>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="mr-1 inline-block min-w-[1.4em] rounded-sm border border-(--color-line) bg-(--color-surface) px-1 text-center font-mono text-[10px] leading-4 text-(--color-ink)">
      {children}
    </kbd>
  );
}
