import fs from "node:fs";
import assert from "node:assert/strict";
import { compareRows } from "./inventory.mjs";
const root = process.env.QA_DIR || "reports/site";
const read = (p) => JSON.parse(fs.readFileSync(p));
const expected = read("qa/expectations.json"),
  config = read("qa/audit.config.json");
const runs = [];
for (const engine of ["chromium", "webkit"]) {
  const folder = root + "/native/" + engine + "-matrix";
  const { commit, origin, results } = read(folder + "/report.json");
  const records = read(folder + "/observations.json");
  const missing = Object.keys(expected.entries).filter((k) => !(k in records));
  const review = {
    engine,
    commit,
    origin,
    cases: results.length,
    inventories: Object.keys(records).length,
    missing,
    errors: results.flatMap((r) => r.failures.map((f) => [r.id, r.width, f])),
    stylesAndGeometry: [],
  };
  for (const [key, rows] of Object.entries(records)) {
    const ref = expected.entries[key];
    assert.ok(ref, key);
    const { failures, differences } = compareRows(
      ref,
      rows,
      expected,
      engine,
      config.boxTolerance,
    );
    if (failures.length) review.errors.push([key, failures]);
    if (differences.length) review.stylesAndGeometry.push([key, differences]);
  }
  console.log(
    engine,
    review.cases,
    review.inventories,
    "missing",
    review.missing.length,
    "errors",
    review.errors.length,
    "geometry and style observations",
    review.stylesAndGeometry.length,
  );
  runs.push(review);
}
fs.writeFileSync(
  root + "/native/verification.json",
  JSON.stringify(runs, null, 2),
);
if (runs.some((r) => r.errors.length || r.missing.length)) process.exitCode = 1;
