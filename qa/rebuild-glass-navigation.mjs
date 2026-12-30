import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { base, launch } from "./browser.mjs";

const out =
  process.env.QA_DIR || "reports/rebuild/verification/glass-navigation";
await mkdir(out, { recursive: true });
const results = [];
for (const engine of ["chromium", "webkit"]) {
  const browser = await launch(engine);
  try {
    const folder = out + "/" + engine;
    await mkdir(folder, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: 1038, height: 1074 },
      recordVideo: { dir: folder, size: { width: 1038, height: 640 } },
    });
    const page = await context.newPage();
    const nav = page.getByRole("navigation", { name: "Main", exact: true });
    const link = (name) => nav.getByRole("link", { name, exact: true });
    const receipt = { engine, checks: [] };
    const measure = () =>
      nav.evaluate((el) => {
        const style = getComputedStyle(el.querySelector(".glass-indicator"));
        return {
          x: new DOMMatrixReadOnly(style.transform).m41,
          width: parseFloat(style.width),
          duration: style.transitionDuration,
          fill: style.backgroundImage,
          blur: style.getPropertyValue(
            "backdrop-filter",
          ),
        };
      });
    const checkSelected = async (target, name) => {
      const expected = await target.evaluate((el) => [
        el.offsetLeft,
        el.offsetWidth,
      ]);
      await page.waitForFunction(
        ({ x, width }) => {
          const pill = getComputedStyle(
            document.querySelector(".glass-indicator"),
          );
          return (
            Math.abs(new DOMMatrixReadOnly(pill.transform).m41 - x) < 1 &&
            Math.abs(parseFloat(pill.width) - width) < 1 &&
            +pill.opacity === 1
          );
        },
        { x: expected[0], width: expected[1] },
      );
      receipt.checks.push(name);
    };
    async function checkClear(name) {
      await page.waitForFunction(() => {
        const indicator = document.querySelector(".glass-indicator");
        return indicator && getComputedStyle(indicator).opacity === "0";
      });
      receipt.checks.push(name);
    }
    await page.goto(base + "/restaurants");
    await page.evaluate(() => document.fonts.ready);
    await checkClear("Current route has no resting highlight");
    assert.equal(await nav.evaluate((el) => getComputedStyle(el, "::before").content), "none");
    await nav.locator("..").screenshot({ path: folder + "/header-1038.png" });
    const padding = await link("Dining").evaluate((el) => ({
      inline: parseFloat(getComputedStyle(el).paddingInlineStart),
      block: parseFloat(getComputedStyle(el).paddingBlockStart),
      shell: el.parentElement.offsetHeight,
    }));
    assert.ok(
      padding.inline >= 7 && padding.block >= 10 && padding.shell >= 58,
    );
    receipt.padding = padding;
    await link("Home").hover();
    await checkSelected(link("Home"), "Home hover");
    await link("Dining").hover();
    await checkSelected(link("Dining"), "Dining hover");
    const start = await measure();
    assert.match(start.blur, /blur/);
    await nav.evaluate((el) => {
      window.glassFrames = [];
      function sample(t) {
        window.glassFrames.push([
          t,
          new DOMMatrixReadOnly(
            getComputedStyle(el.querySelector(".glass-indicator")).transform,
          ).m41,
        ]);
        if (window.glassFrames.length < 120) requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    await link("Activities").hover();
    await checkSelected(link("Activities"), "Pointer transition");
    const end = await measure();
    const frames = await page.evaluate(() => window.glassFrames);
    assert.ok(
      frames.some(
        ([, x]) =>
          x > Math.min(start.x, end.x) + 1 && x < Math.max(start.x, end.x) - 1,
      ),
      "Interpolated position",
    );
    receipt.start = start;
    receipt.end = end;
    receipt.samples = frames;
    await link("Our story").hover();
    await link("Dining").hover();
    await nav.getByRole("button", { name: /Stays/ }).hover();
    await checkSelected(
      nav.getByRole("button", { name: /Stays/ }),
      "Rapid pointer reversal",
    );
    await page.mouse.move(550, 180);
    await checkClear("Pointer leave clears the highlight");
    await link("Activities").focus();
    const nextLink = engine === "webkit" ? "Alt+Tab" : "Tab";
    await page.keyboard.press(nextLink);
    assert.equal(
      await link("Dining").evaluate((el) => el === document.activeElement),
      true,
    );
    assert.ok(await link("Dining").evaluate(el => el.matches(":focus-visible")));
    await checkClear("Keyboard focus uses its outline");
    await page.keyboard.press(nextLink);
    assert.ok(await link("Our story").evaluate(el => el.matches(":focus-visible")));
    await page.evaluate(() => {
      window.menuRouteSamples = [];
      const start = performance.now();
      function sample() {
        const elapsed = performance.now() - start;
        const animations = document
          .getAnimations()
          .map((animation) => ({
            name: animation.animationName,
            pseudo: animation.effect?.pseudoElement,
            duration: animation.effect?.getTiming().duration,
            phase: animation.effect?.getComputedTiming().progress,
          }))
          .filter(
            (a) =>
              a.name?.includes("view-transition") ||
              a.pseudo?.includes("view-transition"),
          );
        window.menuRouteSamples.push({
          elapsed,
          route: location.pathname,
          animations,
        });
        if (elapsed < 3000) requestAnimationFrame(sample);
      }
      sample();
    });
    await link("Activities").click();
    await page.waitForURL("**/activities");
    await checkSelected(link("Activities"), "Dining to Activities after click");
    await page.waitForFunction(() =>
      window.menuRouteSamples?.some((sample) =>
        sample.animations.some(
          (a) =>
            a.pseudo?.includes("main-menu-pill") &&
            a.duration === 580 &&
            a.phase > 0 &&
            a.phase < 1,
        ),
      ),
    );
    receipt.routeFrames = await page.evaluate(() =>
      window.menuRouteSamples.filter((s) => s.animations.length),
    );
    receipt.checks.push("Client route transition rendered intermediate frames");
    await page.waitForFunction(
      () => !document.documentElement.matches(":active-view-transition"),
    );
    await nav.getByRole("button", { name: /Stays/ }).focus();
    await page.keyboard.press("Enter");
    assert.ok(
      await page
        .getByRole("dialog", { name: "Stays", exact: true })
        .isVisible(),
    );
    const popover = page.locator("#stays-popover");
    await popover.evaluate((el) =>
      Promise.all(el.getAnimations().map((animation) => animation.finished)),
    );
    const trigger = nav.getByRole("button", { name: "Stays", exact: true });
    await page.mouse.move(550, 180);
    await checkClear("Open Stays has no persistent glass");
    const popBounds = await popover.boundingBox(),
      triggerBounds = await trigger.boundingBox();
    assert.ok(Math.abs(popBounds.x - triggerBounds.x) < 2);
    assert.ok(
      Math.abs(popBounds.y - triggerBounds.y - triggerBounds.height - 12) < 2,
    );
    assert.equal(await popover.getByRole("link").count(), 6);
    await page.screenshot({ path: folder + "/stays-1038.png" });
    receipt.checks.push("Anchored desktop popover and six destinations");
    await page.keyboard.press("Escape");
    assert.ok(
      await nav
        .getByRole("button", { name: /Stays/ })
        .evaluate((el) => el === document.activeElement),
    );
    receipt.checks.push("Stays dialog and focus return");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await link("Home").click();
    await page.waitForURL(base + "/");
    assert.equal(await link("Home").getAttribute("aria-current"), "page");
    receipt.checks.push("Desktop Home opens the homepage");
    await link("Activities").hover();
    await checkSelected(link("Activities"), "Reduced-motion hover");
    assert.ok(
      (await measure()).duration.split(",").every((v) => parseFloat(v) === 0),
    );
    await page.setViewportSize({ width: 961, height: 900 });
    const navBounds = await nav.boundingBox();
    const logoBounds = await page
      .locator("header > .brand")
      .first()
      .boundingBox();
    assert.ok(navBounds.x + navBounds.width + 6 <= logoBounds.x);
    receipt.checks.push("Navigation clears the centered logo at 961 px");
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(base + "/restaurants");
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    const drawer = page.getByRole("dialog", {
      name: "Navigation",
      exact: true,
    });
    const drawerBox = await drawer.boundingBox();
    assert.ok(drawerBox.x < 1 && drawerBox.width <= 370);
    await page.screenshot({ path: folder + "/drawer-768.png" });
    const drawerStays = drawer.getByRole("button", {
      name: "Stays",
      exact: true,
    });
    await drawerStays.click();
    assert.equal(
      await drawer.locator("#drawer-stay-list a:visible").count(),
      6,
    );
    await page.screenshot({ path: folder + "/drawer-stays-768.png" });
    await page.keyboard.press("Escape");
    assert.equal(await drawerStays.getAttribute("aria-expanded"), "false");
    assert.ok(await drawer.isVisible());
    await page.mouse.click(660, 250);
    assert.ok(!(await drawer.isVisible()));
    receipt.checks.push(
      "Tablet drawer placement, inline stays, Escape and outside dismissal",
    );
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok((await nav.count()) === 0 || !(await nav.isVisible()));
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    assert.ok(
      await page
        .getByRole("dialog", { name: "Navigation", exact: true })
        .isVisible(),
    );
    await drawerStays.click();
    await page.screenshot({ path: folder + "/drawer-stays-390.png" });
    const stayLink = drawer.locator(
      '#drawer-stay-list a[href="/properties/amani-farmhouse"]',
    );
    await stayLink.click();
    await page.waitForURL("**/properties/amani-farmhouse");
    receipt.checks.push("Phone stay selection opens the correct property");
    receipt.checks.push("Phone menu opens at 390 px");
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await drawer.getByRole("link", { name: "Home", exact: true }).click();
    await page.waitForURL(base + "/");
    assert.ok(!(await drawer.isVisible()));
    receipt.checks.push("Phone Home closes the drawer and opens the homepage");
    const video = page.video();
    await context.close();
    await video.saveAs(folder + "/switching.webm");
    await video.delete();
    results.push(receipt);
    console.log(engine, receipt.checks.length, "checks passed");
  } finally {
    await browser.close();
  }
}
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
