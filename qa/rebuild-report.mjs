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
let direct = 0,
  passed = 0;
const examples = [];
const sectionRows = [];
let nativeRuns = 0;
let nativeMatches = 0;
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
        if (typeof c.ratio === "number") {
          direct++;
          if (c.status === "match") passed++;
          if (["page", "overlay", "gallery"].includes(c.name)) {
            nativeRuns++;
            if (c.status === "match") nativeMatches++;
          }
        }
        if (c.gitRevision) revisions.add(c.gitRevision);
        const k = [engine, r.id, r.width, c.name].join("/");
        if (!groups.has(k)) groups.set(k, new Set());
        groups.get(k).add(c.sha256);
        if (round === "round-1" && typeof c.ratio === "number") {
          sectionRows.push([
            engine,
            escape(r.id + " / " + c.name),
            r.width,
            href(relative(root, c.reference), c.figmaNode),
            href(relative(root, c.candidate), c.actualSize),
            href(
              relative(root, c.candidate.replace(/\.png$/, ".pair.png")),
              (c.ratio * 100).toFixed(2) + "%",
            ),
            href(
              relative(root, c.candidate.replace(/\.png$/, ".diff.png")),
              c.status,
            ),
          ]);
        }
        if (
          engine === "chromium" &&
          round === "round-1" &&
          c.ratio !== undefined &&
          ["page", "overlay", "gallery"].includes(c.name)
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
      href("final-15/" + engine + "/" + round + "/report.json", round.slice(6)),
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
const optional = (path) => load(root + "/" + path).catch(() => null);
const [health, edges, motion] = await Promise.all([
  optional("browser-health.json"),
  optional("breakpoints.json"),
  optional("motion-check/report.json"),
]);
let html =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Amani Collection rebuild audit</title><style>body{margin:0;background:#faf8f4;color:#272421;font:16px/1.55 system-ui}main{max-width:1120px;margin:auto;padding:36px 5vw 96px}h1,h2{font-family:Georgia,serif;font-weight:normal;line-height:1.12}h1{font-size:clamp(42px,7vw,80px)}h2{font-size:34px;margin-top:3rem}a{color:#804013}table{border-collapse:collapse;width:100%;background:white}th,td{text-align:left;padding:9px 13px;border-bottom:1px solid #ddd4c7}th{background:#eee8dd}.scroll{overflow:auto}.metric{font-size:24px}code{overflow-wrap:anywhere}</style><main><h1>Amani Collection rebuild audit</h1>';
html +=
  "<p>" +
  href("http://127.0.0.1:3124", "Open the local preview") +
  " · Updated " +
  escape(new Date().toISOString()) +
  "</p><p>Compared with original 1× Figma PNGs at 390 and 1440 px. The configured tolerance is 1% differing pixels. Other widths test responsive behaviour.</p>";
html +=
  '<div style="display:flex;gap:12px;align-items:start"><img alt="Homepage at desktop width" style="width:76%;height:auto" src="final-15/chromium/round-1/home/1440/viewport.png"><img alt="Homepage at phone width" style="width:21%;height:auto" src="final-15/chromium/round-1/home/390/viewport.png"></div>';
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
  passed +
  " of " +
  direct +
  " direct image comparisons meet the size and pixel tolerances. " +
  varying.length +
  " captures have different hashes across recorded repeats.</p><p>Tested revisions <code>" +
  escape([...revisions].join(", ")) +
  "</code></p>";
html +=
  "<p>" +
  nativeMatches +
  " of " +
  nativeRuns +
  " native whole-frame observations met the 1% tolerance, across both engines and recorded rounds. The remaining direct comparisons use section crops.</p>";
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
if (health) {
  const samples = health.flatMap((r) => Object.values(r.samples || {}));
  const rejected = samples.filter(
    (r) => r.status !== 200 || r.bytes <= 0 || r.bytes >= 250000,
  );
  html +=
    "<p>" +
    samples.length +
    " browser image responses sampled. Largest " +
    Math.max(...samples.map((r) => r.bytes)).toLocaleString("en-US") +
    " bytes. " +
    rejected.length +
    " failed size or response checks.</p>";
}
if (edges)
  html +=
    "<p>" +
    edges.results.length +
    " breakpoint and landscape checks. " +
    edges.results.filter((r) => r.overflow > 0).length +
    " with horizontal overflow. " +
    href("breakpoints.json", "Breakpoint evidence") +
    "</p>";
const zoom = await optional("zoom/report.json");
if (zoom?.length)
  html +=
    "<p>Actual Chromium 200% zoom tested on " +
    zoom.length +
    " routes. " +
    zoom.filter((z) => z.overflow).length +
    " with horizontal overflow. " +
    href("zoom/report.json", "Zoom evidence") +
    "</p>";
if (motion)
  html +=
    "<h2>Motion playback</h2><p>Chromium captured the gallery transition with motion enabled, then sampled the authored CSS animation at three times. The phone used 4× CPU throttling. The measurements are local browser observations.</p>" +
    table(
      [
        "Viewport",
        "Recording",
        "Start",
        "Midpoint",
        "End",
        "LCP",
        "CLS",
        "Reduced motion animations",
      ],
      motion.map((m) => [
        m.width,
        href("motion-check/" + m.width + "/gallery.webm", "Play"),
        ...m.sequence.map((f) =>
          href(
            "motion-check/" + m.width + "/" + f.label + ".png",
            f.milliseconds + " ms",
          ),
        ),
        Math.round(m.metrics.lcpMs) + " ms",
        m.metrics.cls,
        m.reducedAnimations,
      ]),
    );
html +=
  "<h2>Numbered passes</h2>" + table(["Pass", "Chromium", "WebKit"], passRows);
html +=
  "<h2>Native frame comparisons</h2>" +
  table(
    ["Case", "Width", "Figma", "Browser", "Diff", "Comparison", "Pixels"],
    examples,
  );
html +=
  "<details><summary>All native section and frame comparisons from the first final round</summary>" +
  table(
    [
      "Engine",
      "Case and section",
      "Width",
      "Original",
      "Capture",
      "Side by side",
      "Pixel diff",
    ],
    sectionRows,
  ) +
  "</details>";
html +=
  "<h2>Repeat matrix</h2>" +
  table(["Engine", "Round", "Cases recorded", "Cases with findings"], repeats);
if (varying.length)
  html +=
    "<h2>Unstable captures</h2><p>" +
    href(
      "stability-samples.json",
      "Measured pixel changes in eight repeat pairs",
    ) +
    "</p>" +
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
  " · " +
  href("seo.json", "Headings, metadata, links, robots and sitemap") +
  "</p>";
const phoneRetry = await optional("phone-journey-recheck/report.json");
if (phoneRetry?.results?.length) {
  const r = phoneRetry.results[0];
  html +=
    "<p>WebKit phone recheck recorded " +
    r.checks.length +
    " completed journey groups and " +
    r.failures.length +
    " failures. " +
    href("phone-journey-recheck/report.json", "Recheck evidence") +
    " · " +
    href("submit-diagnostic.log", "Isolated planner submissions") +
    "</p>";
}
const variantRows = [];
for (const engine of engines) {
  for (const width of [390, 1440]) {
    const path = "variants/" + engine + "/" + width;
    const group = await optional(path + "/report.json");
    if (group)
      variantRows.push([
        engine,
        width,
        group.results.filter((r) => r.file).length,
        group.results.filter((r) => r.error).length,
        href(path + "/report.json", "Variant results"),
      ]);
  }
}
if (variantRows.length)
  html +=
    "<h2>Component state captures</h2>" +
    table(
      [
        "Engine",
        "Width",
        "Screenshots",
        "Issues",
        "Figma node and selected state",
      ],
      variantRows,
    );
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
  " · " +
  href(
    "../../qa/rebuild-variants.json",
    "Component controls and variant nodes",
  ) +
  " · " +
  href("../../qa/rebuild-inventory.json", "Page 1 canvas inventory") +
  " · " +
  href("../../docs/rebuild.md", "Scope, decisions and reproduction commands") +
  "</p></main></html>";
await writeFile(root + "/index.html", html);
console.log(
  JSON.stringify({
    numberedPasses: passRows.length,
    individualCases,
    total,
    direct,
    passed,
    nativeRuns,
    nativeMatches,
    errors,
    unstable: varying.length,
    journeys: journeys.length,
    additional: [...flaws].slice(0, 3),
  }),
);
