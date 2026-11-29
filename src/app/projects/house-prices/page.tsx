import type { Metadata } from "next";
import Link from "next/link";
// Imported on the server only, for metrics and form options. The browser fetches the
// same file from /models/house-prices.json to get the trees.
import modelJson from "../../../../public/models/house-prices.json";
import { Estimator } from "./estimator";
import type { HousePriceModel } from "./model";

export const metadata: Metadata = {
  title: "London House Price Model",
  description:
    "A Random Forest trained on HM Land Registry sales, running entirely in your browser.",
};

const model = modelJson as unknown as HousePriceModel;
const { meta, metrics } = model;

const gbp = (n: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(n);
const pct = (n: number) => `${Math.round(n * 100)}%`;

export default function HousePricesPage() {
  const boroughs = model.preprocessing.categorical.find((c) => c.name === "borough")!.categories;
  const nodes = model.trees.reduce((a, t) => a + t.f.length, 0);

  return (
    <div>
      <Link
        href="/projects"
        className="font-mono text-sm text-(--color-muted) transition-colors hover:text-(--color-accent)"
      >
        ← Projects
      </Link>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight">
        London house price model
      </h1>
      <p className="mt-3 max-w-prose text-(--color-muted)">
        A Random Forest trained on {meta.trained_rows.toLocaleString()} real London sales from
        2024. Pick a property and the {meta.n_estimators} trees run right here in your browser:
        no server, no API.
      </p>

      <div className="mt-10">
        <Estimator
          boroughs={boroughs}
          boroughDistricts={meta.borough_districts}
          nTrees={meta.n_estimators}
        />
      </div>

      <section className="mt-14">
        <h2 className="font-serif text-xl font-medium">How good is it?</h2>
        <p className="mt-2 max-w-prose text-(--color-muted)">
          Out-of-fold scores from {metrics.folds}-fold cross-validation on the training sample.
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Median error" value={gbp(metrics.median_ae)} note={`${pct(metrics.mape_median)} of price`} />
          <Stat label="Within 20%" value={pct(metrics.within_20pct)} note="of sales" />
          <Stat label="R² (log price)" value={metrics.r2_log.toFixed(2)} note={`folds ${Math.min(...metrics.r2_log_folds).toFixed(2)}–${Math.max(...metrics.r2_log_folds).toFixed(2)}`} />
          <Stat label="Mean error" value={gbp(metrics.mae)} note={`baseline ${gbp(metrics.baseline_mae)}`} />
        </dl>
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-(--color-muted)">
          Honestly: these are modest numbers. The Land Registry records what sold, where and when,
          but not floor area, bedrooms or condition, which drive most of the price. So the model
          can tell a Hackney terrace from a Bexley one, but not a two-bed from a five-bed on the
          same street. It beats the simple baseline (the median price for that borough and
          property type) and gets a typical sale to within about a quarter of its price; treat
          the output as a neighbourhood ballpark, not a valuation. The mean error is pulled up by
          a few multi-million-pound sales.
        </p>
      </section>

      <section className="mt-14">
        <h2 className="font-serif text-xl font-medium">How it works</h2>
        <ol className="mt-4 flex max-w-prose list-decimal flex-col gap-3 pl-5 text-(--color-muted)">
          <li>
            <span className="text-(--color-ink)">Data.</span> {meta.trained_rows.toLocaleString()}{" "}
            sales sampled at random from every standard-price London sale in the Land Registry&apos;s
            2024 Price Paid file (flats, terraced, semi-detached and detached; £50k–£20m).
          </li>
          <li>
            <span className="text-(--color-ink)">Features.</span>{" "}
            Borough, postcode district,
            property type, tenure, new build and month of sale. Missing values are imputed (the most
            common category, or the median month); categories are one-hot encoded, with postcode
            districts that have fewer than five sales grouped into a single &quot;rare&quot; column;
            the month is standardised.
          </li>
          <li>
            <span className="text-(--color-ink)">Model.</span> scikit-learn&apos;s{" "}
            <code className="font-mono text-sm">RandomForestRegressor</code> with {meta.n_estimators}{" "}
            trees, max depth {meta.max_depth}, at least {meta.min_samples_leaf} sales per leaf,
            trained on log price so that a £200k error on a £300k flat counts for more than one on a
            £3m house.
          </li>
          <li>
            <span className="text-(--color-ink)">In the browser.</span> The fitted trees are
            exported to a {Math.round(nodes / 1000)}k-node JSON file. A short TypeScript function
            rebuilds the same feature vector and walks each tree from root to leaf; the answer matches
            scikit-learn&apos;s to within a millionth on held-out test rows.
          </li>
        </ol>
      </section>

      <p className="mt-14 max-w-prose border-t border-(--color-line) pt-6 text-xs leading-relaxed text-(--color-muted)">
        Contains HM Land Registry data © Crown copyright and database right 2024. This data is
        licensed under the{" "}
        <a
          href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"
          className="text-(--color-accent) hover:underline"
        >
          Open Government Licence v3.0
        </a>
        . Source:{" "}
        <a
          href="https://www.gov.uk/government/statistical-data-sets/price-paid-data-downloads"
          className="text-(--color-accent) hover:underline"
        >
          Price Paid Data
        </a>
        . Estimates are illustrative and not financial advice.
      </p>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-lg border border-(--color-line) p-4">
      <dt className="text-xs text-(--color-muted)">{label}</dt>
      <dd className="mt-1 text-lg font-semibold">{value}</dd>
      <dd className="text-xs text-(--color-muted)">{note}</dd>
    </div>
  );
}
