import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { base, launch } from "./browser.mjs";

const out = process.env.QA_DIR || "reports/rebuild/verification/signed";
const widths = [
  320, 360, 390, 430, 700, 701, 760, 761, 768, 844, 1024, 1146, 1280, 1440, 1920,
];
const failures = [];
const results = [];
assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
await mkdir(out, { recursive: true });
for (const engine of ["chromium", "webkit"]) {
  const browser = await launch(engine);
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.goto(base + "/activities#itineraries");
    for (const width of widths) {
      const height = width === 844 ? 390 : width <= 430 ? 844 : 900;
      await page.setViewportSize({ width, height });
      const checks = await page.evaluate(async () => {
        const frame = () => new Promise(requestAnimationFrame);
        const map = document.querySelector(".route-preview");
        const rows = [];
        for (const card of document.querySelectorAll("[data-route-option]")) {
          card.click();
          await frame();
          for (const [index, day] of Array.from(
            map.querySelectorAll(".day-picker button"),
          ).entries()) {
            day.click();
            await frame();
            const pageOverflow =
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth;
            const correct =
              map.dataset.routeDay === String(index + 1) &&
              day.getAttribute("aria-pressed") === "true";
            const active = map.querySelector(".route-pin[data-active=true]");
            const terrain = map.querySelector(".route-terrain");
            const canvas = map
              .querySelector(".route-map-canvas")
              .getBoundingClientRect();
            const labels = [...map.querySelectorAll(".route-pin")].map((pin) =>
              pin.getBoundingClientRect(),
            );
            rows.push({
              route: Number(card.dataset.routeOption) + 1,
              day: index + 1,
              pageOverflow,
              mapOverflow: getComputedStyle(terrain).overflowX === "clip"
                ? 0
                : terrain.scrollWidth - terrain.clientWidth,
              correct,
              selectedStop: active?.textContent?.trim(),
              selectedDay: active?.querySelector("small")?.textContent,
              labelsOutsideCanvas: labels.filter(
                (r) => r.left < canvas.left - 1 || r.right > canvas.right + 1 ||
                  r.top < canvas.top - 1 || r.bottom > canvas.bottom + 1,
              ).length,
            });
          }
        }
        return rows;
      });
      results.push({ engine, width, checks });
      for (const row of checks)
        if (
          row.pageOverflow > 1 ||
          row.mapOverflow > 1 ||
          !row.correct ||
          !row.selectedStop ||
          row.selectedDay !== "Day " + row.day ||
          row.labelsOutsideCanvas
        )
          failures.push({ engine, width, ...row });
    }
    await page.close();
  } finally {
    await browser.close();
  }
}
const revision = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
await writeFile(
  out + "/map-bounds.json",
  JSON.stringify({ revision, results, failures }, null, 2),
);
console.log(
  results.reduce((n, r) => n + r.checks.length, 0) +
    " itinerary day/width/engine checks, " +
    failures.length +
    " findings",
  failures.slice(0, 3),
);
if (failures.length) process.exitCode = 1;
