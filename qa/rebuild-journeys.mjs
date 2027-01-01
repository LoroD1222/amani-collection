import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import axe from "axe-core";
import { launch, base } from "./browser.mjs";
const out = process.env.QA_DIR || "reports/rebuild/journeys";
await mkdir(out, { recursive: true });
const report = {
  testedAt: new Date().toISOString(),
  revision: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  results: [],
};
const specs = JSON.parse(
  await readFile("qa/audit.rebuild.config.json", "utf8"),
);
const engines = process.env.QA_ENGINE
  ? [process.env.QA_ENGINE]
  : ["chromium", "webkit"];
const widths = process.env.QA_WIDTH
  ? [Number(process.env.QA_WIDTH)]
  : [390, 1440];
assert.ok(engines.every((engine) => ["chromium", "webkit"].includes(engine)));
assert.ok(widths.every((width) => [390, 1440].includes(width)));
for (const engine of engines) {
  const browser = await launch(engine);
  try {
    for (const width of widths) {
      const ctx = await browser.newContext({
        viewport: { width, height: width === 390 ? 844 : 900 },
        hasTouch: width === 390,
        recordVideo: {
          dir: out + "/motion",
          size: { width, height: width === 390 ? 844 : 900 },
        },
        reducedMotion: "no-preference",
      });
      await ctx.route("**/*", (route) => route.continue());
      const page = await ctx.newPage();
      page.setDefaultTimeout(6000);
      const item = {
        engine,
        width,
        failures: [],
        checks: [],
        accessibility: [],
        performance: [],
      };
      item.fixtureResponses = [];
      page.on("response", async (res) => {
        if (new URL(res.url()).pathname === "/api/enquiry")
          item.fixtureResponses.push({
            status: res.status(),
            message: (await res.json().catch(() => ({}))).message,
          });
      });
      async function check(label, fn) {
        try {
          await fn();
          item.checks.push(label);
        } catch (e) {
          item.failures.push({
            label,
            error: e.message,
            alert: await page.locator("[role=alert]").allTextContents(),
            focused: await page.evaluate(() =>
              document.activeElement?.outerHTML.slice(0, 180),
            ),
            invalid: await page
              .locator("input:invalid,textarea:invalid")
              .evaluateAll((nodes) =>
                nodes.map((n) => ({
                  name: n.name,
                  validation: n.validationMessage,
                })),
              ),
          });
        }
      }
      await check(
        "All six stay routes, all room and price controls",
        async () => {
          for (const spec of specs.cases.slice(1, 7)) {
            await page.goto(base + spec.route);
            const rooms = page.locator(".room-tabs button");
            for (const btn of await rooms.all()) {
              await btn.click();
              assert.equal(await btn.getAttribute("aria-pressed"), "true");
            }
            const prices = page.locator(".price-card .choice-row");
            if (await prices.count()) {
              for (const group of await prices
                .first()
                .locator("button")
                .all()) {
                await group.click();
                for (const month of [1, 3, 7]) {
                  await prices.last().locator("button").nth(month).click();
                  assert.match(
                    await page.locator(".rate-picture h2").innerText(),
                    /\$/,
                  );
                }
              }
            }
          }
        },
      );
      await check(
        "Room selection, gallery, focus return, validation, retry and fixture confirmation",
        async () => {
          await page.goto(base + "/properties/eserian-ngorongoro");
          await page.locator(".room-tabs button").nth(1).click();
          const trigger = page.locator(".overview-photos button").first();
          await trigger.click();
          await page
            .getByRole("button", { name: "Next photo", exact: true })
            .click();
          await page.keyboard.press("Escape");
          await page.locator("dialog[open]").waitFor({ state: "hidden" });
          assert.equal(
            await trigger.evaluate((el) => el === document.activeElement),
            true,
          );
          await page.locator(".stay-booking-row button").first().click();
          const dialog = page.locator("dialog[open]");
          assert.match(await dialog.innerText(), /Twin with a view/);
          const request = dialog.getByRole("button", { name: "Send request" });
          assert.ok(await request.isDisabled());
          const month = await dialog.locator(".calendar-nav strong").textContent();
          await dialog.getByRole("button", { name: "Next month" }).press("Enter");
          assert.notEqual(await dialog.locator(".calendar-nav strong").textContent(), month);
          const days = dialog.locator(".calendar-days button");
          await page.keyboard.press("Tab");
          assert.ok(
            await days.first().evaluate((el) => el === document.activeElement),
          );
          await page.keyboard.press("ArrowRight");
          const day = days.nth(1);
          assert.ok(await day.evaluate((el) => el === document.activeElement));
          await page.keyboard.press("Enter");
          assert.equal(await day.getAttribute("aria-pressed"), "true");
          assert.ok(await request.isEnabled());
          const arrivalDate = new Date(
            (await day.getAttribute("aria-label")) + " UTC",
          )
            .toISOString()
            .slice(0, 10);
          const nights = dialog.getByLabel("Nights", { exact: true });
          await nights.fill("61");
          assert.ok(await request.isDisabled());
          await nights.fill("3");
          await dialog.locator("[name=name]").fill("Preview Guest");
          await dialog.locator("[name=replyTo]").fill("invalid");
          await dialog.locator("form button").click();
          await dialog.getByRole("alert").waitFor();
          await dialog.locator("[name=replyTo]").fill("qa@example.test");
          const sent = page.waitForRequest(
            (r) => r.url().endsWith("/api/enquiry") && r.method() === "POST",
          );
          await dialog.locator("form button").click();
          assert.ok((await sent).postDataJSON().summary.includes(arrivalDate));
          await page.locator("[data-audit-overlay=request-sent]").waitFor();
          await page.keyboard.press("Escape");
        },
      );
      await check(
        "Planner selections survive navigation and submit on desktop and in landscape",
        async () => {
          await page.goto(base + "/plan-your-trip");
          await page
            .getByRole("button", {
              name: "More nights at Farmhouse",
              exact: true,
            })
            .click();
          const next = page.locator("[data-step-next]");
          await next.click();
          await page.getByRole("button", { name: "Mar", exact: true }).click();
          await next.click();
          const guests = page.locator(".people-picks");
          await guests.waitFor();
          const controlsFit = () =>
            guests.evaluate((panel) => {
              const actions = document.querySelector(".builder-actions");
              const panelBottom = panel.getBoundingClientRect().bottom;
              const bar = actions.getBoundingClientRect();
              return panelBottom <= bar.top + 1 && bar.bottom <= innerHeight + 1;
            });
          assert.ok(await controlsFit(), "Guest counters and actions fit on entry");
          if (width === 390) {
            try {
              await page.setViewportSize({ width: 320, height: 568 });
              assert.ok(await controlsFit(), "Guest counters fit on a short phone");
            } finally {
              await page.setViewportSize({ width: 390, height: 844 });
            }
          }
          await page
            .getByRole("button", { name: "More adults", exact: true })
            .click();
          await next.click();
          await page
            .getByRole("button", { name: "Coffee tour", exact: true })
            .click();
          await page
            .getByRole("button", { name: "Back", exact: true })
            .click();
          assert.equal(
            await page.locator("output[aria-label=adults]").innerText(),
            "3",
          );
          await next.click();
          await next.click();
          try {
            if (width === 390)
              await page.setViewportSize({ width: 844, height: 390 });
            await page.locator("[name=name]").fill("Preview Guest");
            await page.locator("[name=replyTo]").fill("qa@example.test");
            const send = page.getByRole("button", { name: "Send my trip" });
            if (width === 390) await send.tap();
            else await send.click();
            await page.locator("[data-audit-overlay=trip-sent]").waitFor();
            assert.match(await page.locator("dialog[open]").innerText(), /March/);
            await page.keyboard.press("Escape");
          } finally {
            if (width === 390)
              await page.setViewportSize({ width: 390, height: 844 });
          }
        },
      );
      await check(
        "River crossings drawer closes, cycles within Wildlife and links to safaris",
        async () => {
          await page.goto(base + "/activities");
          await page.getByRole("button", { name: "Wildlife", exact: true }).click();
          const card = page.locator(".activity-grid > button").filter({
            hasText: "River crossings",
          });
          await card.click();
          const drawer = page.locator("[data-audit-overlay=activity-details]");
          const content = drawer.locator(".activity-panel-content");
          await content.evaluate((el) =>
            el.scrollTo({ top: el.scrollHeight, behavior: "instant" }),
          );
          await drawer.getByRole("button", { name: "Next activity" }).click();
          assert.equal(await drawer.locator("h2").innerText(), "Birdwatching");
          assert.equal(await content.evaluate((el) => el.scrollTop), 0);
          await drawer.getByRole("button", { name: "Close", exact: true }).click();
          assert.ok(await card.evaluate((el) => el === document.activeElement));
          await card.click();
          await drawer.getByRole("link", { name: /See the trips/ }).click();
          await page.waitForURL("**/safaris#itineraries");
          assert.ok(await page.locator("#itineraries").isVisible());
        },
      );
      await check(
        "Nine itineraries with every day and all gallery categories",
        async () => {
          await page.goto(base + "/activities");
          for (const b of await page
            .locator(".catalog-wall .choice-row button")
            .all()) {
            await b.click();
            assert.ok(await page.locator(".activity-grid>button").count());
          }
          for (const r of await page.locator("[data-route-option]").all()) {
            await r.click();
            const rail = page.locator(".mobile-day-rail");
            if (await rail.isVisible()) {
              const days = await rail.locator(".mobile-day").count();
              for (let day = 1; day < days; day++) {
                await rail.press("ArrowRight");
                assert.equal(
                  await page
                    .locator(".route-preview")
                    .getAttribute("data-route-day"),
                  String(day + 1),
                );
              }
              continue;
            }
            for (const d of await page
              .locator(".route-preview .choice-row button")
              .all()) {
              await d.click();
              assert.ok(
                (
                  await page.locator(".route-preview article h3").innerText()
                ).trim(),
              );
            }
          }
          await page.goto(base + "/restaurants");
          for (const d of await page
            .locator(".dish-show .choice-row button")
            .all()) {
            await d.click();
            assert.equal(
              (
                await page
                  .locator(
                    ".dish-layer[data-selected=true] .dish-title span:visible",
                  )
                  .innerText()
              ).replace(/\s+/g, " "),
              await d.innerText(),
            );
          }
        },
      );
      await page.emulateMedia({ reducedMotion: "reduce" });
      await check(
        "Route status, preview indexing, labels, accessibility and timing",
        async () => {
          for (const route of [
            "/",
            "/properties/amani-safari-lodge",
            "/activities",
            "/restaurants",
            "/plan-your-trip",
            "/contact",
            "/privacy-policy",
            "/rebuild-missing",
          ]) {
            const response = await page.goto(base + route);
            assert.equal(
              response.status(),
              route === "/rebuild-missing" ? 404 : 200,
            );
            assert.match(response.headers()["x-robots-tag"], /noindex/);
            await page.addScriptTag({ content: axe.source });
            const metrics = await page.evaluate(() => ({
              h1: document.querySelectorAll("h1").length,
              overflow: document.documentElement.scrollWidth - innerWidth,
              ttfb: performance.getEntriesByType("navigation")[0].responseStart,
              domReady:
                performance.getEntriesByType("navigation")[0]
                  .domContentLoadedEventEnd,
            }));
            item.performance.push({ route, ...metrics });
            const violations = await page.evaluate(async () =>
              (
                await window.axe.run(document, {
                  runOnly: {
                    type: "tag",
                    values: ["wcag2a", "wcag2aa", "wcag21aa"],
                  },
                })
              ).violations.map((v) => ({
                id: v.id,
                impact: v.impact,
                targets: v.nodes.map((n) => n.target),
              })),
            );
            if (violations.length)
              item.accessibility.push({ route, violations });
            assert.equal(metrics.overflow, 0);
          }
        },
      );
      await ctx.close();
      report.results.push(item);
      await writeFile(out + "/report.json", JSON.stringify(report, null, 2));
      console.log(
        engine,
        width,
        item.checks.length,
        "completed,",
        item.failures.length,
        "failed,",
        item.accessibility.length,
        "pages with axe findings",
      );
    }
  } finally {
    await browser.close();
  }
}
if (report.results.some((r) => r.failures.length || r.accessibility.length))
  process.exitCode = 1;
