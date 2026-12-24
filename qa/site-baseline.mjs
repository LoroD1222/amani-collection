import fs from "node:fs";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { screenshotComparator } from "./visual-audit.mjs";
const root = process.env.QA_DIR || "reports/site";
const config = JSON.parse(fs.readFileSync("qa/audit.config.json"));
const baseline = JSON.parse(fs.readFileSync(root + "/before/report.json"));
const compare = screenshotComparator(PNG, pixelmatch, config, "qa");
const summary = [];
for (const result of baseline.results) {
  const spec = config.cases.find((s) => s.id === result.id);
  if (!spec || spec.capturePage === false) continue;
  const width = result.width;
  for (const shot of result.captures) {
    const current =
      shot.name === "page"
        ? spec
        : spec.sections.find((s) => s.id === shot.name);
    const ref = current?.references?.[width];
    if (!ref) continue;
    const dir = root + "/baseline/" + spec.id + "/" + width;
    fs.mkdirSync(dir, { recursive: true });
    const path = dir + "/" + shot.name;
    const result = await compare(
      PNG.sync.read(fs.readFileSync(shot.candidate)),
      ref.file,
      path,
      ref,
    );
    summary.push({
      id: spec.id,
      width,
      name: shot.name,
      source: shot.candidate,
      frame: ref.node,
      path,
      ...result,
    });
  }
}
fs.writeFileSync(
  root + "/baseline/index.json",
  JSON.stringify(summary, null, 2),
);
