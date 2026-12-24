// Assemble an offline report. All screenshots, references and logs stay local.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
const root = path.resolve(process.env.QA_DIR || "reports/site");
const read = (p) => JSON.parse(fs.readFileSync(path.resolve(root, p)));
const qa = (p) => read(path.resolve("qa", p + ".json"));
const routes = qa("site-routes"),
  rounds = qa("site-rounds"),
  config = qa("audit.config");
const engines = ["chromium", "webkit"];
const runs = engines.map((e) => read("final/" + e + "/report.json"));
const matrixCommit = runs[0].commit;
const photoRuns = engines.map((e) => read("native/" + e + "/report.json"));
const { commit, origin } = photoRuns[0];
for (const [i, run] of runs.entries()) {
  assert.equal(photoRuns[i].commit, commit);
  assert.equal(run.commit, matrixCommit);
  run.results = run.results.map((r) =>
    r.id === "our-story"
      ? photoRuns[i].results.find((a) => a.width === r.width)
      : r,
  );
}
const verification = read("native/verification.json");
for (const v of verification) assert.equal(v.commit, commit);

const baseline = read("baseline/index.json");
const previousRun = read("before/report.json");
const coverage = read("coverage.json");
const perf = read("native/performance.json");
const flows = read("native/journeys/journeys.json"),
  nav = read("native/traversal/results.json"),
  home = read("final/home-verified/results.json"),
  selections = read("final/selections/results.json");
const initialRepeat = read("final/repeats/webkit/repetitions.json");
const repeat = [
    ...initialRepeat.filter((r) => !["home", "our-story"].includes(r.id)),
    ...read("native/repeats/webkit/repetitions.json"),
    ...read("final/home-repeat/webkit/repetitions.json"),
  ],
  paint = read("stability/results.json"),
  motion = read("motion/results.json");
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const missing = [];
const local = (p) => path.relative(root, path.resolve(root, p));
function link(url, caption) {
  if (!/^(https?:|#)/.test(url)) {
    if (!fs.existsSync(path.resolve(root, url))) missing.push(url);
    url = local(url).split("/").map(encodeURIComponent).join("/");
  }
  return '<a href="' + esc(url) + '">' + esc(caption) + "</a>";
}
const browserChecks = verification.map((v) => [
  v.engine,
  v.cases,
  v.inventories,
  v.missing.length,
  v.errors.length,
  link("native/" + v.engine + "-matrix/report.md", "Recorded run"),
]);
const fig = (n) =>
  link(
    "https://www.figma.com/design/kdqktcMqSfhAqtr56ZStRY/amani-collections?node-id=" +
      n.replace(":", "-"),
    n,
  );
function table(head, rows) {
  return (
    '<div class="scroll"><table><thead><tr>' +
    head.map((t) => "<th>" + t + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (row) =>
          "<tr>" +
          row.map((item) => "<td>" + item + "</td>").join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function score(c) {
  if (c.ratio == null) return "QA";
  return (
    '<strong class="' +
    (c.sameSize && c.ratio <= config.maxDiffRatio ? "ok" : "warn") +
    '">' +
    (c.ratio * 100).toFixed(2) +
    "%</strong>"
  );
}
const full = (i, id, w) =>
  runs[i].results
    .find((r) => r.id === id && r.width === w)
    .captures.find((c) => c.name === "page");
const imageLinks = (c) => {
  const file = c.candidate.slice(0, -4);
  return [
    link(c.candidate, "Site"),
    ...(c.reference
      ? [
          link(c.reference, "Figma"),
          link(file + ".pair.png", "Pair"),
          link(file + ".diff.png", "Diff"),
        ]
      : []),
  ].join(" · ");
};
const counts = runs.map(({ results, commit: sha }, i) => {
  assert.equal(sha, matrixCommit);
  const shots = results.flatMap((r) => r.captures);
  const errors = results.flatMap((r) =>
    r.failures
      .filter((f) => !f.endsWith(" · diff"))
      .map((f) => [r.id, r.width, f]),
  );
  return {
    engine: engines[i],
    browser: results[0].browser,
    cases: results.length,
    screenshots: shots.length,
    compared: shots.filter((s) => s.reference).length,
    matched: shots.filter((s) => s.status === "match").length,
    dimensions: shots.filter((s) => s.sameSize === false).length,
    errors,
  };
});
const stats = {
  commit,
  origin,
  matrixCommit,
  verification: verification.map(({ stylesAndGeometry, ...v }) => ({
    ...v,
    inventoriesWithComputedDifferences: stylesAndGeometry.length,
  })),
  counts,
  flows: flows.flatMap((f) => f.checks).length,
  transitions: nav.runs.flatMap((f) => f.checks).length,
  selections: selections.results.flatMap((f) => f.journeys).length,
  interactionsFailed: [
    ...flows,
    ...nav.runs,
    ...selections.results,
    ...motion.samples,
    home,
  ].flatMap((r) => r.errors),
  repeated: repeat.flatMap((r) => r.hashes).length,
  unstable: repeat
    .filter((r) => new Set(r.hashes).size !== 1)
    .map((r) => [r.id, r.width]),
  layoutFlags: repeat.flatMap((r) => r.failures),
};
for (const run of [nav, perf, ...flows]) assert.equal(run.commit, commit);
for (const run of [home, selections, motion])
  assert.equal(run.commit, matrixCommit);
for (const run of repeat)
  assert.equal(run.commit, run.id === "our-story" ? commit : matrixCommit);
const widths = config.viewports.map((v) => v.width);
const caseTotal = config.cases.reduce(
  (n, s) => n + (s.widths || widths).length,
  0,
);
for (const run of runs) assert.equal(run.results.length, caseTotal);
assert.equal(repeat.length, 20);
const pages = routes.map(
  ([id, title, route, node, entries, actions, note]) => ({
    id,
    title,
    route,
    node,
    entries,
    actions,
    note,
    widths,
    pairs: engines.map((engine, i) => {
      const c = full(i, id, 1440);
      return {
        engine,
        size: c.actualSize,
        difference: c.ratio,
        pair: local(c.candidate).replace(/\.png$/, ".pair.png"),
      };
    }),
  }),
);
const log = rounds.map(([name, acceptance, retest, artifact], index) => ({
  round: index + 1,
  name,
  acceptance,
  retest,
  artifact,
  routes: pages.map((p) => ({
    route: p.route,
    node: p.node,
    widths,
    example: p.pairs[0].pair,
  })),
}));
fs.writeFileSync(
  root + "/summary.json",
  JSON.stringify({ ...stats, pages, rounds: log }, null, 2),
);
const cards = [],
  sections = [];
for (const p of pages) {
  const { id, title, node, route, actions, note, entries } = p;
  const thumb = id + "-thumb.jpg",
    a = full(0, id, 1440),
    b = full(1, id, 1440);
  await sharp(a.candidate)
    .extract({ left: 0, top: 0, width: 1440, height: 860 })
    .resize(680)
    .jpeg({ quality: 88 })
    .toFile(root + "/" + thumb);
  cards.push(
    '<article><a href="#' +
      id +
      '"><img width="680" height="406" alt="" src="' +
      thumb +
      '">' +
      esc(title) +
      "</a><div>Chromium " +
      score(a) +
      " · WebKit " +
      score(b) +
      "</div></article>",
  );
  const devices = engines.map((e, i) => [
    e,
    ...widths.map((w) => link(full(i, id, w).candidate, w)),
  ]);
  let details = "";
  for (const [i, e] of engines.entries()) {
    const evidence = runs[i].results
      .filter((r) => r.id === id)
      .sort((a, b) => b.width - a.width)
      .flatMap((r) =>
        r.captures
          .filter((c) => c.reference)
          .map((c) => {
            const previous = baseline.find(
              (z) => z.id === id && z.width === r.width && z.name === c.name,
            );
            return [
              r.width,
              fig(c.figmaNode),
              c.name,
              c.expectedSize,
              c.actualSize,
              score(c),
              imageLinks(c),
              previous
                ? link(path.resolve(previous.path + ".pair.png"), "Before") +
                  " " +
                  score(previous)
                : "—",
            ];
          }),
      );
    details +=
      "<details " +
      (!i ? "open" : "") +
      "><summary>" +
      e +
      " · design comparisons</summary>" +
      table(
        [
          "Width",
          "Node",
          "View",
          "Figma px",
          "Browser px",
          "Diff",
          "After",
          "Baseline",
        ],
        evidence,
      ) +
      "</details>";
    const states = runs[i].results.filter(
      (r) =>
        r.id !== id &&
        config.cases.find((s) => s.id === r.id).route.split(/[?#]/)[0] ===
          route,
    );
    if (states.length)
      details +=
        "<details><summary>" +
        e +
        " · " +
        states.length +
        " interaction cases</summary>" +
        table(
          [
            "State",
            "Width",
            "Capture",
            "Reference node",
            "Difference",
            "Files",
          ],
          states.flatMap((r) =>
            r.captures.map((c) => [
              r.id,
              r.width,
              c.name,
              c.figmaNode ? fig(c.figmaNode) : "—",
              score(c),
              imageLinks(c),
            ]),
          ),
        ) +
        "</details>";
  }
  sections.push(
    '<section id="' +
      id +
      '"><a class="back" href="#top">All pages ↑</a><h2>' +
      esc(title) +
      "</h2><p>" +
      link(origin + route, route) +
      " · " +
      fig(node) +
      " · " +
      a.actualSize +
      "</p><p><b>Entry points</b> &nbsp;" +
      esc(entries) +
      "</p><p>" +
      esc(actions) +
      " " +
      esc(note) +
      "</p>" +
      table(["Device captures", ...widths], devices) +
      details +
      "</section>",
  );
}
const css = `
*{box-sizing:border-box}html{scroll-behavior:smooth}body{background:#faf8f4;color:#272421;margin:0;font:16px/1.55 system-ui,sans-serif}main,header>div{width:min(94%,1280px);margin:auto}header{background:#272421;padding:54px 0;color:#faf8f4}header a{color:#ffd0a6}header p{max-width:900px}h1,h2{font:normal clamp(36px,5vw,68px)/1.08 Georgia,serif;letter-spacing:-.045em;margin:0 0 22px}h2{font-size:clamp(27px,4vw,48px)}a{color:#83411d;text-underline-offset:4px}code{overflow-wrap:anywhere}section{padding:48px 0;border-bottom:1px solid #c7bcad}.grid{display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(min(100%,325px),1fr))}article{background:white;padding:0 0 18px;border-radius:5px;overflow:hidden}article a{font:26px Georgia;color:#272421;text-decoration:none}article a:hover{text-decoration:underline}article a,article div{display:block;padding:0 16px}article img{display:block;width:calc(100% + 32px);height:auto;margin:0 -16px 14px}article div{font-size:14px;margin-top:10px}.ok{color:#286544}.warn{color:#a0430a}summary{cursor:pointer;font-size:18px;font-weight:600;padding:14px 0}details{margin-top:20px}.scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px;text-align:left}th,td{padding:12px 14px;vertical-align:top;border-bottom:1px solid #ded6ca}th{background:#eee8df}td a{white-space:nowrap}.back{float:right;margin-left:14px}p{max-width:1000px}.scroll td{min-width:75px}#rounds td:nth-child(2),#rounds td:nth-child(3){min-width:270px}#rounds td:first-child{font-weight:bold}nav{display:flex;gap:24px;flex-wrap:wrap}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;
const report = [
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Amani Collection · Site review</title><style>' +
    css +
    '</style><header id="top"><div><p>AMANI COLLECTION &nbsp; / &nbsp; 24 DECEMBER 2026</p><h1>Website review</h1><p>Ten pages · Chromium and WebKit · Local production build</p><p>' +
    link(origin, "Open preview") +
    " · <code>" +
    commit +
    "</code></p><nav>" +
    [
      ["#pages", "Page gallery"],
      ["#rounds", "15 rounds"],
      ["#devices", "Devices and motion"],
      ["#open", "Remaining decisions"],
      ["summary.json", "Audit log"],
    ]
      .map((a) => link(...a))
      .join("") +
    "</nav></div></header><main>",
];
report.push(
  '<section id="pages"><h2>Page comparisons</h2><p>Choose a page for the screenshots, section pairs, interactions and previous captures. Figma is on the left. Green indicates equal dimensions and up to 1% pixel difference. Orange indicates that a visual check remains open. QA denotes behavior or layout testing without an equivalent design state.</p><div class="grid">' +
    cards.join("") +
    "</div></section>",
);
report.push(
  '<section id="rounds"><h2>15 review rounds</h2><p>Each round uses the route and node map below. The two browser runs include ' +
    stats.flows +
    " page and interaction checks, " +
    stats.transitions +
    " checks across routes and " +
    stats.selections +
    " selection checks. The initial baseline and targeted captures precede the final build.</p>" +
    table(
      ["Review", "Acceptance check", "Change and retest", "Evidence"],
      log.map((r) => [
        r.round + ". " + r.name,
        r.acceptance,
        r.retest,
        link(r.artifact, "View"),
      ]),
    ) +
    "</section>",
);
report.push(
  "<section><h2>Build history</h2><p>The shared component and full screenshot matrix used <code>" +
    matrixCommit +
    "</code>. The last change only affects the Our Story courtyard photo. We recaptured all nine widths of that route and ran all 213 browser cases per engine on <code>" +
    commit +
    "</code>. The page gallery uses the last capture of each route. The full matrix reports retain their original commit. The hero motion and homepage selection checks also use the shared component build.</p><p>" +
    link("native/verification.json", "Final inventory regression") +
    " · " +
    link("native/chromium/report.md", "Our Story in Chromium") +
    " · " +
    link("native/webkit/report.md", "Our Story in WebKit") +
    " · " +
    link("native/repeats/webkit/repetitions.json", "Photo retest") +
    "</p></section>",
);
report.push(
  "<h3>Browser inventory on the final build</h3>" +
    table(
      [
        "Engine",
        "Cases",
        "Sections and states",
        "Missing",
        "Failures",
        "Evidence",
      ],
      browserChecks,
    ) +
    "<p>The browser inventory covers labels, attributes, destinations, typography, wrapping and geometry. WebKit compares text, controls, destinations and images, and records computed style and geometry differences from Chromium separately. The two browsers serialize font families, borders and fractional dimensions differently.</p><p>Baseline <code>" +
    previousRun.commit +
    "</code> · " +
    link("before/report.md", "Before changes") +
    " · " +
    link("first/report.md", "First retest") +
    " · " +
    link(
      "final/chromium/round-15/our-story/1440/family.pair.png",
      "Intermediate courtyard crop",
    ) +
    " · " +
    link(
      "native/chromium/round-15/our-story/1440/family.pair.png",
      "Corrected crop",
    ) +
    "</p>",
);
report.push(
  '<section id="devices"><h2>Devices and motion</h2><p>All ten pages were tested at ' +
    widths.join(", ") +
    " CSS px, including 844 × 390 landscape, at device pixel ratio 1. Each has a 1440px design. The 390px homepage has a separate mobile design. Other widths are responsive checks in emulated viewports. The full-frame comparisons place fixed controls at the lower edge of the design. These runs do not represent physical devices.</p>",
);
report.push(
  table(
    [
      "Engine",
      "Cases",
      "Screenshots",
      "Design pairs",
      "Within 1%",
      "Dimension mismatches",
      "Other failures",
      "Evidence",
    ],
    counts.map((t) => [
      t.engine + " " + t.browser,
      t.cases,
      t.screenshots,
      t.compared,
      t.matched,
      t.dimensions,
      t.errors.length,
      link("final/" + t.engine + "/report.md", "Report") +
        " · " +
        link("final/" + t.engine + "/report.json", "Raw data"),
    ]),
  ),
);
report.push(
  "<p>" +
    link("native-build.txt", "Build, lint and type checks") +
    " · " +
    link("home/results.json", "Initial timeout") +
    " · " +
    link("final/home/results.json", "Virtual clock timeout") +
    " · " +
    link("final/home-verified/results.json", "Homepage retest") +
    " · " +
    link("native/traversal/results.json", "History and deep links") +
    " · " +
    link("native/journeys/journeys.json", "Forms, accessibility and motion") +
    " · " +
    link("outbound.txt", "Other external links") +
    "</p>",
);
report.push(
  "<h3>Hero transitions</h3>" +
    table(
      [
        "Engine",
        "Width",
        "Fade",
        "95th percentile frame interval",
        "Control drift",
        "Result",
        "Capture",
      ],
      motion.samples.map((m) => [
        m.engine,
        m.width,
        m.fadeMs + " ms",
        m.p95FrameGap + " ms",
        m.targetDrift + "px",
        m.result,
        link(
          "motion/" + m.engine + "-" + m.width + "-dissolve.png",
          "In motion",
        ),
      ]),
    ),
);
report.push(
  "<p>Timing includes local system load. Reduced motion, touch selection and interrupting transitions are covered in the " +
    link("motion/results.json", "motion log") +
    ".</p>",
);
report.push(
  "<h3>Repeatability</h3><p>" +
    stats.repeated +
    " WebKit captures in " +
    repeat.length +
    " sets of ten at 390px and 1440px. " +
    stats.unstable.length +
    " sets produced differing hashes. These measurements are independent of the design score. The homepage was tested at the full frame height. The initial check included a clipped screen-reader label as visible text. The corrected test measures visible text only.</p>",
);
report.push(
  "<p>A separate WebKit stress test captured blank photos in some full-page screenshots when the stay cards were off screen. Ten in-view captures of each of the three rows were stable. Ten full-height homepage captures were also stable. Preserve the original evidence when investigating WebKit off-screen rendering. " +
    link("repeats/webkit/1440/home-repeat2.png", "Off-screen capture") +
    " · " +
    link("stability/results.json", "Isolation test") +
    " · " +
    link("final/repeats/webkit/repetitions.json", "All repeat sets") +
    " · " +
    link("final/home-repeat/webkit/repetitions.json", "Homepage retest") +
    "</p>",
);
report.push(
  table(
    [
      "Isolation sample",
      "Viewport",
      "Captures",
      "Distinct hashes",
      "First image",
    ],
    paint.runs.map((m) => [
      m.name,
      m.viewport.width + " × " + m.viewport.height,
      m.hashes.length,
      new Set(m.hashes).size,
      link("stability/" + m.name + "-1.png", "View"),
    ]),
  ),
);
report.push(
  "<h3>Local performance</h3><p>" +
    esc(perf.environment) +
    ". These are single lab samples. " +
    link("native/performance.json", "Raw results") +
    "</p>" +
    table(
      [
        "Route",
        "Largest contentful paint",
        "Cumulative layout shift",
        "Resources",
      ],
      perf.rows.map((r) => [
        r.route,
        r.lcp + " ms",
        r.cls,
        Math.round(r.bytes / 1000) + " kB",
      ]),
    ) +
    "</section>",
);
const copy = coverage.coverage.flatMap((x) => x.copy);
const exceptionLog = read("text-review.json");
report.push(
  '<section id="open"><h2>Design and release notes</h2><p>The Figma connector did not expose a version number. The 24 December 2026 desktop and mobile page exports and original section exports from 23–24 December are identified by ' +
    link("../../qa/revisions.json", "SHA-256 checksums") +
    ". The originals remain unscaled. Pairs pad the shorter side when dimensions differ. The original WebKit and Chromium runs used the former Our Story group photograph. The courtyard layer is marked for eventual replacement with a family portrait. The final checks use the courtyard asset on the current frame.</p>",
);
report.push(
  "<p>Of " +
    copy.length +
    " section text layers, " +
    copy.filter((x) => x.status === "text").length +
    " matched normalized text directly and " +
    copy.filter((x) => x.status === "combined text").length +
    " were located inside combined elements. The remaining " +
    exceptionLog.length +
    " received separate checks. Browser snapshots measure regression. Only the original design exports and layers support design comparisons.</p>",
);
report.push(
  "<p>" +
    link("coverage.json", "Copy, controls and assets") +
    " · " +
    link("text-review.json", "Manual and supplementary checks") +
    " · " +
    link("../../qa/site-routes.json", "Route map") +
    " · " +
    link("../../qa/prototype-links.json", "Prototype destinations") +
    " · " +
    link("../../qa/audit.config.json", "Selectors and actions") +
    " · " +
    link("../../qa/expectations.json", "Browser inventory") +
    " · " +
    link("../../qa/figma-nodes.json", "Figma text and geometry") +
    "</p>",
);
report.push(
  "<ul><li>Review room and season controls, photo rendering, the Ngorongoro cards and the timeline. The standalone phone filter variants have a sand component-set background in Figma. The homepage instance uses ivory, which explains much of that state difference. The test retains the original comparison.</li><li>The supplied mobile menu is hidden in the canvas. Its standalone export is empty, so the menu is checked with layer geometry and browser interactions.</li><li>Five stays and six safari cards still point to existing external sites. The linked Tripadvisor listing appears in search, but blocked direct automated access with HTTP 403. Its review count and award need confirmation.</li><li>Privacy is an incomplete draft. Confirm outstanding copy, rights for photographs and reviews, current rates and the opening status of both Lobo properties.</li><li>Forms are synthetic. The local preview is excluded from indexing. No inbox receipt, hosting, deployment or custom domain is verified.</li></ul>",
);
report.push(
  "<h3>Selected before and after evidence</h3>" +
    table(
      ["Change", "Before", "After"],
      [
        [
          "Safari credit",
          link("before/round-1/home/390/ready-made-safaris.png", "Old section"),
          link(
            "final/chromium/round-15/home/390/ready-made-safaris.pair.png",
            "Current pair",
          ),
        ],
        [
          "Direct enquiry",
          link(
            "before/round-1/confirmation/390/form.png",
            "Inline confirmation",
          ),
          link(
            "final/chromium/round-15/confirmation/390/state.png",
            "Thank You",
          ),
        ],
        [
          "Desktop navigation",
          link(
            "before/round-1/activities/1440/cover.png",
            "Original navigation",
          ),
          link(
            "final/chromium/round-15/activities/1440/cover.png",
            "Active page",
          ),
        ],
        [
          "Phone menu",
          link("before/round-1/detail-menu/390/state.png", "Previous order"),
          link(
            "final/webkit/round-15/detail-menu/390/state.png",
            "Current order",
          ),
        ],
        [
          "Family panel",
          link(
            "baseline/our-story/1440/family.pair.png",
            "Older image against updated frame",
          ),
          link(
            "final/chromium/round-15/our-story/1440/family.pair.png",
            "Current pair",
          ),
        ],
        [
          "Stay selection",
          link("before/round-1/contact/390/write.png", "Default enquiry"),
          link(
            "native/traversal/chromium-390-selected.png",
            "Selected room and season",
          ),
        ],
        [
          "Retry",
          link("native/journeys/chromium-390-contact-pending.png", "Pending"),
          link(
            "native/journeys/chromium-390-contact-error.png",
            "Failed submission",
          ),
        ],
      ],
    ) +
    "</section>",
);
report.push(...sections, "</main></html>");
fs.writeFileSync(root + "/index.html", report.join("\n"));
console.log(JSON.stringify(stats).slice(0, 980));
assert.deepEqual(missing, []);
