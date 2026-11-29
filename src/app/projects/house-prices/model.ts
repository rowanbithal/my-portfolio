// In-browser inference for the exported scikit-learn Random Forest.
// Mirrors the training pipeline in ml/house-prices/train.py:
//   impute -> one-hot (with an "infrequent" bucket for postcode districts) -> scale -> trees.
// Kept free of imports and non-erasable TS syntax so `node --experimental-strip-types`
// can run it directly in ml/house-prices/verify.mjs.

export type Tree = { f: number[]; l: number[]; r: number[]; v: number[] };

export type Metrics = {
  folds: number;
  r2_log: number;
  r2_log_folds: number[];
  r2: number;
  mae: number;
  median_ae: number;
  mape_median: number;
  within_20pct: number;
  baseline_mae: number;
};

export type Preprocessing = {
  columns: string[];
  categorical: { name: string; categories: string[]; impute: string }[];
  postcode: {
    name: string;
    frequent: string[];
    has_infrequent: boolean;
    impute: string;
    known_infrequent: string[];
  };
  numeric: { name: string; impute: number; mean: number; scale: number }[];
};

export type ModelMeta = {
  target: string;
  trained_rows: number;
  data_period: string;
  n_estimators: number;
  max_depth: number;
  min_samples_leaf: number;
  source: string;
  licence: string;
  borough_rows: Record<string, number>;
  borough_districts: Record<string, string[]>;
};

export type HousePriceModel = {
  meta: ModelMeta;
  metrics: Metrics;
  preprocessing: Preprocessing;
  trees: Tree[];
};

/** Raw form values. `null` means "unknown" and goes through the imputer, as in sklearn. */
export type HouseInput = Record<string, string | number | null | undefined>;

export type Prediction = {
  price: number;
  logPrice: number;
  perTree: number[]; // each tree's estimate, in pounds, sorted ascending
  low: number; // 10th percentile across trees
  high: number; // 90th percentile across trees
  postcodeBucket: "known" | "grouped" | "missing";
};

export function encode(pre: Preprocessing, input: HouseInput): Float64Array {
  const index = new Map(pre.columns.map((c, i) => [c, i]));
  const x = new Float64Array(pre.columns.length);
  const set = (col: string) => {
    const i = index.get(col);
    if (i !== undefined) x[i] = 1; // unknown category -> all zeros (handle_unknown="ignore")
  };

  for (const c of pre.categorical) {
    const raw = input[c.name];
    const value = raw == null || raw === "" ? c.impute : String(raw);
    set(`cat__${c.name}_${value}`);
  }

  const pc = pre.postcode;
  const rawPc = input[pc.name];
  const pcValue = rawPc == null || rawPc === "" ? pc.impute : String(rawPc).toUpperCase().trim();
  if (pc.frequent.includes(pcValue)) set(`pc__${pc.name}_${pcValue}`);
  else if (pc.has_infrequent) set(`pc__${pc.name}_infrequent_sklearn`);

  for (const n of pre.numeric) {
    const raw = input[n.name];
    const value = raw == null || raw === "" || Number.isNaN(Number(raw)) ? n.impute : Number(raw);
    const i = index.get(`num__${n.name}`);
    // sklearn trees compare float32 features against float64 thresholds.
    if (i !== undefined) x[i] = Math.fround((value - n.mean) / n.scale);
  }
  return x;
}

export function predictTree(tree: Tree, x: Float64Array): number {
  let node = 0;
  while (tree.l[node] !== -1) {
    node = x[tree.f[node]] <= tree.v[node] ? tree.l[node] : tree.r[node];
  }
  return tree.v[node];
}

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function predict(model: HousePriceModel, input: HouseInput): Prediction {
  const x = encode(model.preprocessing, input);
  const logs = model.trees.map((t) => predictTree(t, x));
  // Forest output = mean of tree outputs, in log space (the training target).
  const logPrice = logs.reduce((a, b) => a + b, 0) / logs.length;
  const perTree = logs.map(Math.exp).sort((a, b) => a - b);

  const pc = model.preprocessing.postcode;
  const rawPc = input[pc.name];
  const postcodeBucket =
    rawPc == null || rawPc === ""
      ? "missing"
      : pc.frequent.includes(String(rawPc).toUpperCase().trim())
        ? "known"
        : "grouped";

  return {
    price: Math.exp(logPrice),
    logPrice,
    perTree,
    low: quantile(perTree, 0.1),
    high: quantile(perTree, 0.9),
    postcodeBucket,
  };
}

/** "City Of Westminster" -> "City of Westminster" (Land Registry names are upper-case). */
export function displayBorough(b: string): string {
  return b.replace(/ (Of|And|Upon) /g, (m) => m.toLowerCase());
}
