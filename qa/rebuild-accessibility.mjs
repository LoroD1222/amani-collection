import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import axe from "axe-core";
import { base, launch } from "./browser.mjs";

const out =
  process.env.QA_DIR || "reports/rebuild/verification/signed/accessibility";
const { cases } = JSON.parse(await readFile("qa/audit.rebuild.config.json"));
const revision = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
assert.ok(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
await mkdir(out, { recursive: true });

async function profile(engine, width) {
  const browser = await launch(engine);
  const results = [];
  try {
    for (const spec of cases) {
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 900 },
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(8000);
      const row = { id: spec.id, route: spec.route, violations: [] };
      try {
        await page.route("**/*", (route) => {
          const req = route.request();
          if (["GET", "HEAD", "OPTIONS"].includes(req.method()))
            return route.continue();
          if (
            new URL(req.url()).origin === new URL(base).origin &&
            new URL(req.url()).pathname === "/api/enquiry"
          )
            return route.fulfill({ status: 200, json: { fixture: true } });
          return route.abort();
        });
        const res = await page.goto(base + spec.route);
        assert.equal(res.status(), spec.expectedStatus ?? 200);
        for (const step of spec.steps ?? []) {
          const target = page.locator(step.selector).first();
          if (step.action === "click") await target.click();
          else if (step.action === "fill") await target.fill(step.value);
          else throw new Error("Unmapped state action " + step.action);
          if (step.waitFor) await page.locator(step.waitFor).first().waitFor();
        }
        await page.evaluate(() => document.fonts.ready);
        await page.addScriptTag({ content: axe.source });
        row.violations = await page.evaluate(async () => {
          const result = await window.axe.run(document, {
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
            },
          });
          return result.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            description: v.description,
            nodes: v.nodes.map((n) => ({
              selector: n.target,
              issue: n.failureSummary,
            })),
          }));
        });
      } catch (e) {
        row.error = e.message;
      } finally {
        await page.close();
      }
      results.push(row);
      await writeFile(
        out + "/" + engine + "-" + width + ".json",
        JSON.stringify({ revision, engine, width, results }, null, 2),
      );
      if (row.error || row.violations.length)
        console.log(
          engine,
          width,
          spec.id,
          row.error ?? row.violations.map((v) => v.id).join(", "),
        );
    }
  } finally {
    await browser.close();
  }
  return results;
}
const profiles = process.env.AXE_PROFILES
  ? process.env.AXE_PROFILES.split(",").map((s) => s.split("-"))
  : [
      ["chromium", 390],
      ["webkit", 390],
      ["chromium", 1440],
      ["webkit", 1440],
    ];
const results = await Promise.all(
  profiles.map(([engine, width]) => profile(engine, Number(width))),
);
const failures = results.flat().filter((r) => r.error || r.violations.length);
console.log(
  results.flat().length +
    " accessibility observations, " +
    failures.length +
    " with findings",
);
if (failures.length) process.exitCode = 1;
