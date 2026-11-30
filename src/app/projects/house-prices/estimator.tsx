"use client";

import { useEffect, useMemo, useState } from "react";
import { displayBorough, predict, type HousePriceModel } from "./model";

const MODEL_URL = "/models/house-prices.json";

const PROPERTY_TYPES = [
  { value: "F", label: "Flat" },
  { value: "T", label: "Terraced" },
  { value: "S", label: "Semi" },
  { value: "D", label: "Detached" },
];
const TENURES = [
  { value: "L", label: "Leasehold" },
  { value: "F", label: "Freehold" },
];
const NEW_BUILD = [
  { value: "N", label: "Existing" },
  { value: "Y", label: "New build" },
];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const gbp = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});

function roundPrice(n: number) {
  const step = n >= 1_000_000 ? 10_000 : 5_000;
  return Math.round(n / step) * step;
}

type Props = {
  boroughs: string[];
  boroughDistricts: Record<string, string[]>;
  nTrees: number;
};

export function Estimator({ boroughs, boroughDistricts, nTrees }: Props) {
  const [model, setModel] = useState<HousePriceModel | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [borough, setBorough] = useState("Hackney");
  const [district, setDistrict] = useState("");
  const [propertyType, setPropertyType] = useState("F");
  const [tenure, setTenure] = useState("L");
  const [newBuild, setNewBuild] = useState("N");
  const [month, setMonth] = useState(6);

  useEffect(() => {
    let cancelled = false;
    fetch(MODEL_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<HousePriceModel>;
      })
      .then((m) => !cancelled && setModel(m))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

  const districts = boroughDistricts[borough] ?? [];

  const result = useMemo(() => {
    if (!model) return null;
    return predict(model, {
      borough,
      property_type: propertyType,
      tenure,
      new_build: newBuild,
      postcode_district: district || null,
      month,
    });
  }, [model, borough, district, propertyType, tenure, newBuild, month]);

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10">
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Property details"
      >
        <Field label="Borough" htmlFor="hp-borough">
          <select
            id="hp-borough"
            className={selectClass}
            value={borough}
            onChange={(e) => {
              setBorough(e.target.value);
              setDistrict("");
            }}
          >
            {boroughs.map((b) => (
              <option key={b} value={b}>
                {displayBorough(b)}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Postcode district" htmlFor="hp-district" hint="optional">
          <select
            id="hp-district"
            className={selectClass}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          >
            <option value="">Not sure</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </Field>

        <Segmented
          legend="Property type"
          name="hp-type"
          options={PROPERTY_TYPES}
          value={propertyType}
          onChange={(v) => {
            setPropertyType(v);
            // Houses are usually freehold, flats leasehold. Nudge the default.
            setTenure(v === "F" ? "L" : "F");
          }}
        />
        <Segmented legend="Tenure" name="hp-tenure" options={TENURES} value={tenure} onChange={setTenure} />
        <Segmented legend="Build" name="hp-new" options={NEW_BUILD} value={newBuild} onChange={setNewBuild} />

        <Field label="Month of sale (2024)" htmlFor="hp-month">
          <select
            id="hp-month"
            className={selectClass}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </Field>
      </form>

      <section
        aria-live="polite"
        className="rounded-lg border border-(--color-line) bg-(--color-surface) p-6"
      >
        <h2 className="font-mono text-xs uppercase tracking-wider text-(--color-muted)">
          Estimated sale price
        </h2>
        {error ? (
          <p className="mt-4 text-sm text-(--color-muted)">
            Couldn&apos;t load the model ({error}). Try refreshing.
          </p>
        ) : !result ? (
          <p className="mt-4 text-sm text-(--color-muted)">Loading {nTrees} trees…</p>
        ) : (
          <>
            <p className="mt-3 text-4xl font-semibold tracking-tight">
              {gbp.format(roundPrice(result.price))}
            </p>
            <p className="mt-2 text-sm text-(--color-muted)">
              Most trees say {gbp.format(roundPrice(result.low))} –{" "}
              {gbp.format(roundPrice(result.high))}
            </p>
            <TreeStrip perTree={result.perTree} estimate={result.price} />
            <p className="mt-4 max-w-prose text-xs leading-relaxed text-(--color-muted)">
              Each tick is one of the {result.perTree.length} trees in the forest; the
              estimate is their average (in log space). The range is the 10th–90th
              percentile across trees, which shows how much they disagree, not a
              guaranteed interval.
              {result.postcodeBucket === "grouped" &&
                " This postcode district had too few sales to get its own feature, so it is grouped with other rare districts."}
              {result.postcodeBucket === "missing" &&
                " Without a postcode district the model leans on the borough average."}
            </p>
          </>
        )}
      </section>
    </div>
  );
}

const selectClass =
  "w-full rounded-md border border-(--color-line) bg-(--color-surface) px-3 py-2 text-sm text-(--color-ink)";

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm">
        {label}
        {hint && <span className="ml-2 text-xs text-(--color-muted)">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

function Segmented({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={o.value}
              className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--color-accent) ${
                checked
                  ? "border-(--color-accent) bg-(--color-accent) text-(--color-on-accent)"
                  : "border-(--color-line) text-(--color-ink) hover:border-(--color-accent)"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function TreeStrip({ perTree, estimate }: { perTree: number[]; estimate: number }) {
  // Log scale between the cheapest and dearest tree, padded a little.
  const lo = Math.log(perTree[0]) - 0.05;
  const hi = Math.log(perTree[perTree.length - 1]) + 0.05;
  const pos = (v: number) => `${((Math.log(v) - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="mt-6" aria-hidden="true">
      <div className="relative h-10 border-b border-(--color-line)">
        {perTree.map((v, i) => (
          <span
            key={i}
            className="absolute bottom-0 h-6 w-px bg-(--color-muted) opacity-50"
            style={{ left: pos(v) }}
          />
        ))}
        <span
          className="absolute bottom-0 h-10 w-0.5 -translate-x-1/2 bg-(--color-accent)"
          style={{ left: pos(estimate) }}
        />
      </div>
      <div className="mt-1 flex justify-between font-mono text-xs text-(--color-muted)">
        <span>{gbp.format(roundPrice(perTree[0]))}</span>
        <span>{gbp.format(roundPrice(perTree[perTree.length - 1]))}</span>
      </div>
    </div>
  );
}
