import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { base, launch } from "./browser.mjs";
const out = process.env.QA_DIR || "reports/rebuild/verification/signed/edges";
await mkdir(out, { recursive: true });
const results = [];
for (const engine of ["chromium", "webkit"]) {
  const browser = await launch(engine);
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 900 },
      });
      page.setDefaultTimeout(9000);
      const samples = { engine, width, checks: [], failures: [] };
      async function check(name, fn) {
        try {
          samples.checks.push({ name, observed: await fn() });
        } catch (e) {
          samples.failures.push({ name, error: e.message });
        }
      }
      await check("Hero pause offscreen and document visibility", async () => {
        await page.goto(base);
        await page.locator(".hero .headline").first().waitFor();
        const selected = () =>
          page.locator(".hero .picker button[aria-pressed=true]").innerText();
        const start = await selected();
        await page.locator("footer").scrollIntoViewIfNeeded();
        await page.waitForTimeout(width === 390 ? 6200 : 7200);
        assert.equal(await selected(), start);
        await page.locator(".hero").scrollIntoViewIfNeeded();
        // Explicit visibility emulation, separate from the preceding real offscreen test.
        await page.evaluate(() => {
          Object.defineProperty(document, "hidden", {
            configurable: true,
            value: true,
          });
          document.dispatchEvent(new Event("visibilitychange"));
        });
        await page.waitForTimeout(width === 390 ? 6200 : 7200);
        assert.equal(await selected(), start);
        await page.evaluate(() => {
          delete document.hidden;
          document.dispatchEvent(new Event("visibilitychange"));
        });
        await page.waitForFunction(
          (s) =>
            document.querySelector(".hero .picker button[aria-pressed=true]")
              .innerText !== s,
          start,
          { timeout: 12000 },
        );
        return {
          offscreenUnchanged: true,
          emulatedHiddenUnchanged: true,
          resumed: true,
        };
      });
      await check("Room photos, rates and sticky navigation", async () => {
        await page.goto(base + "/properties/amani-safari-lodge");
        const nav = page.locator(".section-tabs");
        const anchor = nav.locator('a[href="#rooms"]');
        await anchor.press("Enter");
        await page.waitForURL((url) => url.hash === "#rooms");
        const tabs = page.locator(".room-tabs button");
        const labels = await tabs.allInnerTexts();
        await tabs.first().evaluate((b) => {
          const buttons = b.parentElement.querySelectorAll("button");
          buttons[1].click();
          buttons[2].click();
          buttons[1].click();
        });
        assert.equal(await tabs.nth(1).getAttribute("aria-pressed"), "true");
        const active = page.locator(".room-photos > [aria-hidden=false] img");
        assert.equal(
          await active.getAttribute("src"),
          await tabs.nth(1).locator("img").getAttribute("src"),
        );
        const ms = await page
          .locator(".room-photos > [aria-hidden=false]")
          .evaluate((e) => getComputedStyle(e).transitionDuration);
        const price = page.locator(".price-card");
        const groups = price.locator(".choice-row");
        const before = await price.locator(".rate-picture h2").innerText();
        await groups.last().getByText("Jul", { exact: true }).click();
        await groups.first().getByText("One", { exact: true }).click();
        const peak = await price.locator(".rate-picture h2").innerText();
        assert.ok(before !== peak);
        const r = await nav.boundingBox();
        const pos = await nav.evaluate((e) => getComputedStyle(e).position);
        assert.equal(pos, "sticky");
        return {
          labels,
          photoMatchesSelectedRoom: true,
          ms,
          before,
          peak,
          stickyTop: r.y,
        };
      });
      await check("FAQ keyboard and reduced motion", async () => {
        const faq = page.locator(".faq-split details").nth(1);
        await faq.locator("summary").focus();
        await faq.locator("summary").press("Enter");
        assert.equal(await faq.getAttribute("open"), "");
        const full = await faq.evaluate(
          (e) => getComputedStyle(e, "::details-content").transitionDuration,
        );
        await page.emulateMedia({ reducedMotion: "reduce" });
        await faq.locator("summary").press("Enter");
        assert.equal(await faq.getAttribute("open"), null);
        return {
          full,
          reduced: await faq.evaluate(
            (e) => getComputedStyle(e, "::details-content").transitionDuration,
          ),
        };
      });
      await check(
        "Activity drawer navigation and restaurant reopen",
        async () => {
          await page.goto(base + "/activities");
          const open = page.locator(".activity-grid > button").first();
          await open.click();
          const drawer = page.locator("dialog[open]");
          const initial = await drawer.locator("h2").innerText();
          await drawer.getByRole("button", { name: "Next activity" }).click();
          assert.notEqual(await drawer.locator("h2").innerText(), initial);
          await drawer
            .getByRole("button", { name: "Previous activity" })
            .click();
          assert.equal(await drawer.locator("h2").innerText(), initial);
          await page.keyboard.press("Escape");
          assert.equal(
            await open.evaluate((e) => e === document.activeElement),
            true,
          );
          await page.goto(base + "/restaurants");
          let headings = [];
          for (const i of [0, 2, 0]) {
            await page.locator(".restaurant-grid > button").nth(i).click();
            headings.push(await drawer.locator("h2").innerText());
            await page.keyboard.press("Escape");
          }
          assert.equal(headings[0], headings[2]);
          assert.notEqual(headings[0], headings[1]);
          return { initial, headings };
        },
      );
      results.push(samples);
      await writeFile(
        out + "/report.json",
        JSON.stringify(
          {
            revision: execFileSync("git", ["rev-parse", "HEAD"], {
              encoding: "utf8",
            }).trim(),
            results,
          },
          null,
          2,
        ),
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
console.log(results.map((r) => [r.engine, r.width, r.failures]));
if (results.some((r) => r.failures.length)) process.exitCode = 1;
