import { readFile, writeFile, readdir } from "node:fs/promises";
import { relative } from "node:path";
const root = "reports/rebuild",
  engines = ["chromium", "webkit"];
const load = async (path) => JSON.parse(await readFile(path, "utf8"));
const escape = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const href = (url, label) =>
  '<a href="' + escape(url) + '">' + escape(label) + "</a>";
const table = (headers, rows) =>
  '<div class="scroll"><table><thead><tr>' +
  headers.map((h) => "<th>" + escape(h) + "</th>").join("") +
  "</tr></thead><tbody>" +
  rows
    .map(
      (row) => "<tr>" + row.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
    )
    .join("") +
  "</tbody></table></div>";
const config = await load("qa/audit.rebuild.config.json");
const inventory = await load("qa/rebuild-frames.json");
const budget = await load(root + "/image-budget.json");
const build = await readFile(root + "/build.log", "utf8");
const passRows = [];
for (const folder of (await readdir(root + "/passes")).sort()) {
  const row = [escape(folder.replaceAll("-", " "))];
  for (const engine of engines) {
    const path = "passes/" + folder + "/" + engine;
    const { results } = await load(root + "/" + path + "/report.json");
    const r = results[0];
    row.push(
      href(
        path + "/report.md",
        r.id + " · " + r.width + " px · " + r.failures.length + " findings",
      ),
    );
  }
  passRows.push(row);
}
const repeats = [];
const examples = [];
const groups = new Map();
let individualCases = 0;
let errors = 0;
const flaws = new Map();
const revisions = new Set();
for (const engine of engines) {
  const dir = root + "/final-15/" + engine;
  for (const round of (await readdir(dir).catch(() => []))
    .filter((n) => n.startsWith("round-"))
    .sort((a, b) => Number(a.slice(6)) - Number(b.slice(6)))) {
    let runs;
    try {
      runs = await load(dir + "/" + round + "/report.json");
    } catch {
      runs = [];
      for (const id of await readdir(dir + "/" + round))
        for (const width of await readdir(dir + "/" + round + "/" + id).catch(
          () => [],
        ))
          try {
            runs.push(
              await load(
                dir + "/" + round + "/" + id + "/" + width + "/result.json",
              ),
            );
          } catch {}
    }
    individualCases += runs.length;
    errors += runs.filter((r) => r.failures.length).length;
    for (const r of runs) {
      if (r.revision) revisions.add(r.revision);
      for (const failure of r.failures)
        if (!failure.endsWith(" · diff"))
          flaws.set(failure, (flaws.get(failure) || 0) + 1);
      for (const c of r.captures) {
        if (c.gitRevision) revisions.add(c.gitRevision);
        const k = [engine, r.id, r.width, c.name].join("/");
        if (!groups.has(k)) groups.set(k, new Set());
        groups.get(k).add(c.sha256);
        if (
          engine === "chromium" &&
          round === "round-1" &&
          c.ratio !== undefined &&
          (c.name === "page" || c.name === "overlay")
        )
          examples.push([
            escape(r.id),
            r.width,
            escape(c.expectedSize),
            escape(c.actualSize),
            (100 * c.ratio).toFixed(2) + "%",
            href(
              relative(root, c.candidate.replace(/\.png$/, ".pair.png")),
              "Side by side",
            ),
            href(
              relative(root, c.candidate.replace(/\.png$/, ".diff.png")),
              "Diff",
            ),
          ]);
      }
    }
    repeats.push([
      engine,
      round.slice(6),
      runs.length,
      runs.filter((r) => r.failures.length).length,
    ]);
  }
}
const total =
  30 *
  config.cases.reduce(
    (s, c) => s + (c.widths?.length || config.viewports.length),
    0,
  );
const routes = inventory.cases.map((c) => [
  escape(c.id),
  href(
    "http://127.0.0.1:3124" + config.cases.find((x) => x.id === c.id).route,
    config.cases.find((x) => x.id === c.id).route,
  ),
  c.frames
    .map((f) =>
      href(
        "../../qa/references/rebuild/" + f.node.replace(":", "-") + ".png",
        f.node + " · " + f.width + "×" + f.height,
      ),
    )
    .join("<br>"),
]);
let journeys = [];
try {
  journeys = (await load(root + "/verified-journeys/report.json")).results;
} catch {}
const varying = [...groups]
  .filter(([, hashes]) => hashes.size > 1)
  .map(([key, hashes]) => [escape(key), hashes.size]);
let html =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Amani Collection rebuild audit</title><style>body{margin:0;background:#faf8f4;color:#272421;font:16px/1.55 system-ui}main{max-width:1120px;margin:auto;padding:36px 5vw 96px}h1,h2{font-family:Georgia,serif;font-weight:normal;line-height:1.12}h1{font-size:clamp(42px,7vw,80px)}h2{font-size:34px;margin-top:3rem}a{color:#804013}table{border-collapse:collapse;width:100%;background:white}th,td{text-align:left;padding:9px 13px;border-bottom:1px solid #ddd4c7}th{background:#eee8dd}.scroll{overflow:auto}.metric{font-size:24px}code{overflow-wrap:anywhere}</style><main><h1>Amani Collection rebuild audit</h1>';
html +=
  "<p>" +
  href("http://127.0.0.1:3124", "Open the local preview") +
  " · Updated " +
  escape(new Date().toISOString()) +
  "</p><p>Compared with original 1× Figma PNGs at 390 and 1440 px. The configured tolerance is 1% differing pixels. Other widths test responsive behaviour.</p>";
html +=
  '<p class="metric">' +
  passRows.length +
  " numbered passes in each engine. " +
  individualCases +
  " of " +
  total +
  " final repeat cases recorded.</p><p>" +
  errors +
  " repeat cases have findings. " +
  varying.length +
  " captures have different hashes across recorded repeats.</p><p>Tested revisions <code>" +
  escape([...revisions].join(", ")) +
  "</code></p>";
html +=
  "<h2>Build and image budget</h2><p>" +
  escape(
    build.includes("✓ Compiled successfully")
      ? "Production bundle compiled."
      : "See build log.",
  ) +
  " " +
  budget.images.length +
  " deployable images checked. Largest " +
  budget.images[0].bytes.toLocaleString("en-US") +
  " bytes. " +
  budget.failures.length +
  " at or above 250,000 bytes.</p><p>" +
  href("build.log", "Build log") +
  " · " +
  href("typecheck.log", "Type check") +
  " · " +
  href("lint.log", "Lint") +
  " · " +
  href("image-budget.json", "Image measurements") +
  " · " +
  href("browser-health.json", "Browser image responses, routes and overflow") +
  "</p>";
html +=
  "<h2>Numbered passes</h2>" + table(["Pass", "Chromium", "WebKit"], passRows);
html +=
  "<h2>Native frame comparisons</h2>" +
  table(
    ["Case", "Width", "Figma", "Browser", "Diff", "Comparison", "Pixels"],
    examples,
  );
html +=
  "<h2>Repeat matrix</h2>" +
  table(["Engine", "Round", "Cases recorded", "Cases with findings"], repeats);
if (varying.length)
  html +=
    "<h2>Unstable captures</h2>" +
    table(["Engine, case, width and capture", "Distinct images"], varying);
if (flaws.size)
  html +=
    "<h2>Additional findings</h2>" +
    table(
      ["Finding", "Occurrences"],
      [...flaws].map(([f, n]) => [escape(f), n]),
    );
html +=
  "<h2>Browser journeys</h2>" +
  table(
    [
      "Engine",
      "Width",
      "Completed checks",
      "Failed checks",
      "Routes with axe findings",
    ],
    journeys.map((j) => [
      j.engine,
      j.width,
      j.checks.length,
      j.failures.length,
      j.accessibility.length,
    ]),
  ) +
  "<p>" +
  href(
    "verified-journeys/report.json",
    "Journey details and accessibility findings",
  ) +
  "</p>";
html +=
  "<h2>Route and frame map</h2>" +
  table(["Case", "Launch route", "Original PNG"], routes) +
  "<p>" +
  href(
    "../../qa/audit.rebuild.config.json",
    "Viewport and action configuration",
  ) +
  " · " +
  href("../../qa/rebuild-motion.json", "Prototype motion inventory") +
  "</p></main></html>";
await writeFile(root + "/index.html", html);
console.log(
  JSON.stringify({
    numberedPasses: passRows.length,
    individualCases,
    total,
    errors,
    unstable: varying.length,
    journeys: journeys.length,
    additional: [...flaws].slice(0, 3),
  }),
);
