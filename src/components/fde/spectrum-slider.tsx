"use client";

/*
  "Consulting ←→ Product engineering" spectrum. A native range input (so
  mouse, touch and keyboard all work: arrows, PageUp/PageDown, Home/End),
  four dial bars that respond to its position, and the zone it sits in.
  The forward-deployed zone is drawn on the track and highlighted when
  the thumb is inside it.

  The curves are illustrative, not data: they encode the argument on the
  page (context falls and reuse rises along the spectrum; shipping and
  feedback loops peak in the middle).
*/
import { useId, useState } from "react";
import { DIALS, ZONES } from "./copy";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const bell = (p: number, mid: number, width: number) => Math.exp(-(((p - mid) / width) ** 2));

export function dialValues(p: number) {
  return {
    context: clamp(0.95 - 0.8 * p ** 1.2),
    shipping: clamp(0.2 + 0.55 * Math.min(1, p / 0.45) + 0.2 * bell(p, 0.5, 0.2)),
    reuse: clamp(0.08 + 0.9 * p ** 1.4),
    feedback: clamp(0.25 + 0.7 * bell(p, 0.5, 0.25)),
  };
}

const FDE = ZONES.find((z) => z.fde)!;

export function SpectrumSlider() {
  const id = useId();
  const [value, setValue] = useState(20);
  const p = value / 100;
  const zone = ZONES.find((z) => p >= z.from && p < z.to) ?? ZONES[ZONES.length - 1];
  const dials = dialValues(p);
  const inFde = !!zone.fde;

  return (
    <div className="rounded-lg border border-line bg-(--color-surface) p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-4 font-mono text-xs text-(--color-muted)">
        <label htmlFor={id} className="text-(--color-ink)">
          Consulting
        </label>
        <span aria-hidden>Product engineering</span>
      </div>

      {/* Track with the FDE zone drawn on it, and the native range on top. */}
      <div className="relative mt-3 h-10">
        <div aria-hidden className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-sm bg-(--color-faint)" />
        <div
          aria-hidden
          className={`absolute top-1/2 h-2 -translate-y-1/2 rounded-sm transition-colors motion-reduce:transition-none ${
            inFde ? "bg-(--color-accent)" : "bg-(--color-accent)/35"
          }`}
          style={{ left: `${FDE.from * 100}%`, width: `${(FDE.to - FDE.from) * 100}%` }}
        />
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={1}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          aria-valuetext={`${zone.title}: ${value}% of the way to product engineering`}
          aria-describedby={`${id}-zone`}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent focus-visible:outline-offset-4 [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:rounded-md [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-(--color-accent) [&::-moz-range-thumb]:bg-(--color-surface) [&::-moz-range-track]:bg-transparent [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-(--color-accent) [&::-webkit-slider-thumb]:bg-(--color-surface) [&::-webkit-slider-thumb]:shadow-sm"
        />
      </div>
      <div aria-hidden className="relative mt-1 h-4 font-mono text-[11px] text-(--color-accent)">
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${((FDE.from + FDE.to) / 2) * 100}%` }}>
          FDE ↑
        </span>
      </div>

      {/* Presets: one tap to each end and to the sweet spot. */}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Jump to a point on the spectrum">
        {[
          { label: "Consultant", v: 8 },
          { label: "FDE", v: 51 },
          { label: "Product", v: 92 },
        ].map((b) => (
          <button
            key={b.label}
            type="button"
            onClick={() => setValue(b.v)}
            aria-pressed={zone.title === ZONES.find((z) => b.v / 100 >= z.from && b.v / 100 < z.to)?.title}
            className="min-h-8 rounded-md border border-line px-3 py-1 font-mono text-xs transition-colors hover:border-(--color-accent) hover:text-(--color-accent) aria-pressed:border-(--color-accent) aria-pressed:bg-(--color-accent-soft) aria-pressed:text-(--color-accent) motion-reduce:transition-none"
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div id={`${id}-zone`} aria-live="polite">
          <p
            className={`inline-block rounded-md px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] uppercase ${
              inFde ? "bg-(--color-accent) text-(--color-on-accent)" : "bg-(--color-accent-soft) text-(--color-accent)"
            }`}
          >
            {inFde ? "Sweet spot" : "Optimises for"}
          </p>
          <h3 className="mt-3 font-serif text-xl font-semibold">{zone.title}</h3>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-(--color-muted)">{zone.body}</p>
        </div>

        <dl className="space-y-3">
          {DIALS.map((d) => {
            const v = dials[d.key];
            return (
              <div key={d.key}>
                <div className="flex justify-between font-mono text-xs">
                  <dt>{d.label}</dt>
                  <dd className="text-(--color-muted)">{Math.round(v * 10)}/10</dd>
                </div>
                <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-sm bg-(--color-faint)">
                  <div
                    className="h-full origin-left rounded-sm bg-(--color-accent) transition-transform duration-200 motion-reduce:transition-none"
                    style={{ transform: `scaleX(${v})` }}
                  />
                </div>
              </div>
            );
          })}
        </dl>
      </div>
      {/* DRAFT COPY: Rowan to review */}
      <p className="mt-5 font-mono text-[11px] text-(--color-muted)">
        Illustrative, not measured: this is how I see the trade-offs.
      </p>
    </div>
  );
}
