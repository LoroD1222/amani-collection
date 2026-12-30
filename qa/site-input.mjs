import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { base, launch } from "./browser.mjs";

const inventory = JSON.parse(
  await readFile("qa/audit.rebuild.config.json", "utf8"),
);
const routes = new Set([
  ...inventory.cases.map(({ route }) => route),
  "/safaris",
]);
const browser = await launch();
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    const page = await context.newPage();
    const input = mobile ? await context.newCDPSession(page) : null;
    for (const route of routes) {
      await page.goto(base + route, { waitUntil: "domcontentloaded" });
      if (mobile) {
        await page.locator(".menu-toggle").tap();
        await page.getByRole("button", { name: "Close navigation" }).tap();
        await page.waitForFunction(
          () => !document.querySelector("dialog:modal"),
        );
        await input.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x: 185, y: 610 }],
        });
        for (const y of [570, 510, 430, 340, 250]) {
          await input.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x: 185, y }],
          });
        }
        await input.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } else {
        await page.locator(".stays-trigger").click();
        await page.locator("#stays-popover a").first().hover();
        await page.mouse.wheel(0, 550);
      }
      await page.waitForFunction(() => window.scrollY > 70, null, {
        timeout: 5000,
      });
      const link = page
        .locator("footer")
        .getByRole("link", { name: "Dining", exact: true });
      if (mobile) await link.tap();
      else await link.click();
      await page.waitForURL(base + "/restaurants", {
        waitUntil: "domcontentloaded",
      });
      const card = page.locator("#olduvai");
      if (mobile) await card.tap();
      else await card.click();
      assert.ok(
        await page.locator("dialog.collection-dialog:modal").isVisible(),
      );
      const close = page.locator("dialog.collection-dialog:modal .panel-close");
      if (mobile) await close.tap();
      else await close.click();
      assert.equal(await page.locator("dialog:modal").count(), 0);
      console.log(mobile ? "touch" : "wheel", route);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
