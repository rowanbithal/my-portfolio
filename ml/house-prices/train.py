"""
London house price model: Random Forest on HM Land Registry Price Paid Data.

Usage (from ml/house-prices/):
    python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
    .venv/bin/python -I train.py                  # train on committed sample
    .venv/bin/python -I train.py --rebuild-sample # re-sample from data/pp-2024.csv

The full yearly file is not committed. Get it from
http://prod.publicdata.landregistry.gov.uk.s3-website-eu-west-1.amazonaws.com/pp-2024.csv
and save it as data/pp-2024.csv.

Outputs:
    ../../public/models/house-prices.json   compact forest + preprocessing metadata
    test_cases.json                          sklearn predictions used by verify.ts

Contains HM Land Registry data (c) Crown copyright and database right 2024.
Licensed under the Open Government Licence v3.0.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error, median_absolute_error, r2_score
from sklearn.model_selection import KFold, cross_val_predict
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

HERE = Path(__file__).resolve().parent
RAW = HERE / "data" / "pp-2024.csv"
SAMPLE = HERE / "london_sample_2024.csv"
OUT_MODEL = HERE.parent.parent / "public" / "models" / "house-prices.json"
OUT_TESTS = HERE / "test_cases.json"

SEED = 42
SAMPLE_ROWS = 5000
PPD_COLUMNS = [
    "id", "price", "date", "postcode", "property_type", "new_build", "tenure",
    "paon", "saon", "street", "locality", "town", "borough", "county",
    "category", "status",
]

CAT_FEATURES = ["borough", "property_type", "tenure", "new_build"]
PC_FEATURE = "postcode_district"
NUM_FEATURES = ["month"]

# Forest size is capped so the exported JSON stays small enough to ship to the browser.
N_ESTIMATORS = 60
MAX_DEPTH = 24
MIN_SAMPLES_LEAF = 3
PC_MIN_FREQUENCY = 5


def build_sample() -> pd.DataFrame:
    if not RAW.exists():
        sys.exit(f"Missing {RAW}. See the docstring for the download URL.")
    df = pd.read_csv(RAW, header=None, names=PPD_COLUMNS)
    df = df[
        (df.county == "GREATER LONDON")
        & (df.category == "A")  # standard market-value sales only
        & (df.property_type.isin(["D", "S", "T", "F"]))  # drop "Other"
        & (df.price.between(50_000, 20_000_000))
    ]
    df = df.sample(n=SAMPLE_ROWS, random_state=SEED)
    keep = ["price", "date", "postcode", "property_type", "new_build", "tenure", "borough"]
    df = df[keep].sort_values("date").reset_index(drop=True)
    df.to_csv(SAMPLE, index=False)
    print(f"Wrote {len(df)} rows to {SAMPLE.name}")
    return df


def featurise(df: pd.DataFrame) -> pd.DataFrame:
    out = pd.DataFrame(index=df.index)
    out["borough"] = df.borough.str.title()
    out["property_type"] = df.property_type
    out["tenure"] = df.tenure.where(df.tenure.isin(["F", "L"]))  # "U" -> missing
    out["new_build"] = df.new_build
    out[PC_FEATURE] = df.postcode.str.split(" ").str[0]  # NaN when postcode is missing
    out["month"] = pd.to_datetime(df.date).dt.month.astype(float)
    return out


def make_pipeline() -> Pipeline:
    pre = ColumnTransformer(
        [
            (
                "cat",
                Pipeline([
                    ("impute", SimpleImputer(strategy="most_frequent")),
                    ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
                ]),
                CAT_FEATURES,
            ),
            (
                "pc",
                Pipeline([
                    ("impute", SimpleImputer(strategy="constant", fill_value="UNKNOWN")),
                    ("onehot", OneHotEncoder(
                        handle_unknown="infrequent_if_exist",
                        min_frequency=PC_MIN_FREQUENCY,
                        sparse_output=False,
                    )),
                ]),
                [PC_FEATURE],
            ),
            (
                "num",
                # Scaling is a no-op for tree splits, but kept so the pipeline would
                # also work if the estimator were swapped for a linear model.
                Pipeline([("impute", SimpleImputer(strategy="median")), ("scale", StandardScaler())]),
                NUM_FEATURES,
            ),
        ]
    )
    rf = RandomForestRegressor(
        n_estimators=N_ESTIMATORS,
        max_depth=MAX_DEPTH,
        min_samples_leaf=MIN_SAMPLES_LEAF,
        max_features=0.5,
        n_jobs=-1,
        random_state=SEED,
    )
    return Pipeline([("pre", pre), ("rf", rf)])


def cross_validate(X: pd.DataFrame, y_log: np.ndarray, price: np.ndarray) -> dict:
    kf = KFold(n_splits=5, shuffle=True, random_state=SEED)
    pred_log = cross_val_predict(make_pipeline(), X, y_log, cv=kf)
    pred = np.exp(pred_log)
    folds = []
    for _, test_idx in kf.split(X):
        folds.append(float(r2_score(y_log[test_idx], pred_log[test_idx])))
    ape = np.abs(pred - price) / price
    # Baseline: predict the borough + property-type median (fit within each fold).
    base = np.zeros_like(price, dtype=float)
    for tr, te in kf.split(X):
        grp = pd.Series(price[tr]).groupby([X.borough.values[tr], X.property_type.values[tr]]).median()
        overall = np.median(price[tr])
        base[te] = [grp.get((b, p), overall) for b, p in zip(X.borough.values[te], X.property_type.values[te])]
    metrics = {
        "folds": 5,
        "r2_log": round(float(r2_score(y_log, pred_log)), 3),
        "r2_log_folds": [round(f, 3) for f in folds],
        "r2": round(float(r2_score(price, pred)), 3),
        "mae": int(round(mean_absolute_error(price, pred))),
        "median_ae": int(round(median_absolute_error(price, pred))),
        "mape_median": round(float(np.median(ape)), 3),
        "within_20pct": round(float(np.mean(ape <= 0.2)), 3),
        "baseline_mae": int(round(mean_absolute_error(price, base))),
    }
    return metrics


def export_forest(pipe: Pipeline) -> list[dict]:
    trees = []
    for est in pipe.named_steps["rf"].estimators_:
        t = est.tree_
        leaf = t.children_left == -1
        # One value array: split threshold for internal nodes, predicted log-price for leaves.
        val = np.where(leaf, t.value[:, 0, 0], t.threshold)
        trees.append({
            "f": t.feature.astype(int).tolist(),  # -2 marks a leaf
            "l": t.children_left.astype(int).tolist(),
            "r": t.children_right.astype(int).tolist(),
            # Leaves are rounded to save space; thresholds keep full precision because a
            # split can sit exactly on a feature value, where rounding would flip `<=`.
            "v": [round(float(x), 5) if is_leaf else float(x) for x, is_leaf in zip(val, leaf)],
        })
    return trees


def export_preprocessing(pipe: Pipeline, X: pd.DataFrame) -> dict:
    pre: ColumnTransformer = pipe.named_steps["pre"]
    cat_pipe = pre.named_transformers_["cat"]
    pc_pipe = pre.named_transformers_["pc"]
    num_pipe = pre.named_transformers_["num"]
    cat_enc: OneHotEncoder = cat_pipe.named_steps["onehot"]
    pc_enc: OneHotEncoder = pc_pipe.named_steps["onehot"]
    infrequent = pc_enc.infrequent_categories_[0]
    pc_infrequent = set(infrequent) if infrequent is not None else set()
    pc_frequent = [c for c in pc_enc.categories_[0] if c not in pc_infrequent]
    scaler: StandardScaler = num_pipe.named_steps["scale"]
    return {
        # Column order of the feature vector the trees index into.
        "columns": pre.get_feature_names_out().tolist(),
        "categorical": [
            {
                "name": name,
                "categories": [str(c) for c in cats],
                "impute": str(cat_pipe.named_steps["impute"].statistics_[i]),
            }
            for i, (name, cats) in enumerate(zip(CAT_FEATURES, cat_enc.categories_))
        ],
        "postcode": {
            "name": PC_FEATURE,
            "frequent": [str(c) for c in pc_frequent],
            "has_infrequent": bool(pc_infrequent),
            "impute": "UNKNOWN",
            "known_infrequent": sorted(str(c) for c in pc_infrequent),
        },
        "numeric": [
            {
                "name": name,
                "impute": float(num_pipe.named_steps["impute"].statistics_[i]),
                "mean": float(scaler.mean_[i]),
                "scale": float(scaler.scale_[i]),
            }
            for i, name in enumerate(NUM_FEATURES)
        ],
    }


def _district_key(d: str) -> tuple:
    """Sort postcode districts naturally: E2 before E10, SW1A before SW2."""
    i = 0
    while i < len(d) and d[i].isalpha():
        i += 1
    j = i
    while j < len(d) and d[j].isdigit():
        j += 1
    return (d[:i], int(d[i:j] or 0), d[j:])


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--rebuild-sample", action="store_true")
    args = ap.parse_args()

    df = build_sample() if args.rebuild_sample or not SAMPLE.exists() else pd.read_csv(SAMPLE)
    X = featurise(df)
    price = df.price.to_numpy(dtype=float)
    y_log = np.log(price)
    print(f"Training rows: {len(X)}; missing postcodes: {X[PC_FEATURE].isna().sum()}; "
          f"missing tenure: {X.tenure.isna().sum()}")

    metrics = cross_validate(X, y_log, price)
    print("5-fold CV:", json.dumps(metrics, indent=2))

    pipe = make_pipeline().fit(X, y_log)
    pc_sizes = df.groupby(X.borough).size()
    # Postcode districts seen in each borough (>= 3 sales), used to filter the form's dropdown.
    pairs = X.dropna(subset=[PC_FEATURE]).groupby(["borough", PC_FEATURE]).size()
    borough_districts = {
        b: sorted(s[s >= 3].index.get_level_values(PC_FEATURE).tolist(), key=_district_key)
        for b, s in pairs.groupby(level="borough")
    }

    model = {
        "meta": {
            "target": "log(price)",
            "trained_rows": int(len(X)),
            "data_period": f"{df.date.min()[:10]} to {df.date.max()[:10]}",
            "n_estimators": N_ESTIMATORS,
            "max_depth": MAX_DEPTH,
            "min_samples_leaf": MIN_SAMPLES_LEAF,
            "source": "HM Land Registry Price Paid Data",
            "licence": "Open Government Licence v3.0",
            "borough_rows": {k: int(v) for k, v in pc_sizes.items()},
            "borough_districts": borough_districts,
        },
        "metrics": metrics,
        "preprocessing": export_preprocessing(pipe, X),
        "trees": export_forest(pipe),
    }
    OUT_MODEL.parent.mkdir(parents=True, exist_ok=True)
    OUT_MODEL.write_text(json.dumps(model, separators=(",", ":")))
    print(f"Wrote {OUT_MODEL} ({OUT_MODEL.stat().st_size / 1024:.0f} KB)")

    # Test cases for verify.ts: a few real rows plus edge cases (missing / unseen values).
    rows = X.sample(n=100, random_state=1).copy()
    edge = pd.DataFrame([
        {"borough": "Camden", "property_type": "F", "tenure": "L", "new_build": "N",
         PC_FEATURE: np.nan, "month": 6.0},
        {"borough": "Bromley", "property_type": "D", "tenure": np.nan, "new_build": "Y",
         PC_FEATURE: "ZZ99", "month": np.nan},
        {"borough": "Hackney", "property_type": "T", "tenure": "F", "new_build": "N",
         PC_FEATURE: "E8", "month": 1.0},
    ])
    cases = pd.concat([rows, edge], ignore_index=True)
    per_tree = np.stack([
        est.predict(pipe.named_steps["pre"].transform(cases))
        for est in pipe.named_steps["rf"].estimators_
    ])
    preds = pipe.predict(cases)
    assert np.allclose(per_tree.mean(axis=0), preds)
    out = []
    for i, rec in enumerate(cases.to_dict(orient="records")):
        clean = {k: (None if (isinstance(v, float) and np.isnan(v)) else v) for k, v in rec.items()}
        out.append({"input": clean, "log_pred": float(preds[i]), "price": float(np.exp(preds[i]))})
    OUT_TESTS.write_text(json.dumps(out, indent=1))
    print(f"Wrote {len(out)} test cases to {OUT_TESTS.name}")


if __name__ == "__main__":
    main()
