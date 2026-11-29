// Checks that the browser inference code reproduces sklearn's predictions.
// Run from the repo root:
//   node --experimental-strip-types ml/house-prices/verify.mjs
import { readFileSync } from "node:fs";
import { predict } from "../../src/app/projects/house-prices/model.ts";

const root = new URL("../../", import.meta.url);
const model = JSON.parse(readFileSync(new URL("public/models/house-prices.json", root), "utf8"));
const cases = JSON.parse(readFileSync(new URL("ml/house-prices/test_cases.json", root), "utf8"));

let worst = 0;
for (const c of cases) {
  const p = predict(model, c.input);
  const diff = Math.abs(p.logPrice - c.log_pred);
  worst = Math.max(worst, diff);
  const ok = diff < 1e-4 ? "ok " : "BAD";
  console.log(
    `${ok} ${JSON.stringify(c.input)}  sklearn £${Math.round(c.price).toLocaleString()}  ts £${Math.round(p.price).toLocaleString()}`,
  );
}
console.log(`\nmax |log diff| = ${worst.toExponential(2)} over ${cases.length} cases`);
if (worst >= 1e-4) process.exit(1);
