import { checkSequences } from "./rebuild-sequences.mjs";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { base, launch } from "./browser.mjs";

const out = process.env.QA_DIR || "reports/rebuild/motion-check";
await mkdir(out, { recursive: true });
const browser = await launch("chromium");
const results = [];
try {
  for (const width of [390, 1440]) {
    const height = width === 390 ? 844 : 900;
    const folder = out + "/" + width;
    await mkdir(folder, { recursive: true });
    const ctx = await browser.newContext({
      viewport: { width, height },
      hasTouch: width === 390,
      recordVideo: { dir: folder, size: { width, height } },
    });
    const page = await ctx.newPage();
    const video = page.video();
    const cdp = await ctx.newCDPSession(page);
    const rate = width === 390 ? 4 : 1;
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    await page.addInitScript(() => {
      window.motionMetrics = { lcpMs: null, cls: 0 };
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        window.motionMetrics.lcpMs = entries.at(-1).startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (!entry.hadRecentInput) window.motionMetrics.cls += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(base + "/properties/amani-safari-lodge");
    await page.evaluate(() => document.fonts.ready);
    await page
      .locator(".art-bg img")
      .first()
      .evaluate((img) => img.decode());
    await page.waitForTimeout(500);
    const metrics = await page.evaluate(() => window.motionMetrics);
    const opener = page.locator(".overview-photos button").first();
    await opener.click();
    const next = page.getByRole("button", { name: "Next photo" });
    const count = page.locator(".gallery-control [aria-live]");
    const initial = await count.innerText();
    await next.click();
    await next.press("ArrowRight");
    await next.press("ArrowLeft");
    assert.notEqual(await count.innerText(), initial);
    await page.evaluate(() => {
      const stage = document.querySelector(".gallery-stage");
      stage.addEventListener("animationstart", function capture(event) {
        if (!event.target.matches(".gallery-stage > .collection-photo")) return;
        const animation = event.target
          .getAnimations()
          .find((a) => a.animationName === event.animationName);
        if (!animation) return;
        animation.pause();
        window.sampledAnimation = animation;
        stage.removeEventListener("animationstart", capture);
      });
    });
    await next.click();
    await page.waitForFunction(() => Boolean(window.sampledAnimation));
    const sequence = [];
    for (const [label, fraction] of [
      ["start", 0],
      ["midpoint", 0.5],
      ["end", 1],
    ]) {
      const sample = await page.evaluate(async (fraction) => {
        // Read the element's authored CSS animation and seek that animation for a reproducible still.
        const current = document.querySelector(
          ".gallery-stage > .collection-photo",
        );
        const declared = getComputedStyle(current);
        const sample = window.sampledAnimation;
        sample.pause();
        await sample.ready;
        sample.currentTime = sample.effect.getTiming().duration * fraction;
        await new Promise(requestAnimationFrame);
        return {
          opacity: Number(getComputedStyle(current).opacity),
          name: declared.animationName,
          milliseconds: sample.currentTime,
        };
      }, fraction);
      sequence.push({ label, ...sample });
      await page.screenshot({ path: folder + "/" + label + ".png" });
    }
    await page.keyboard.press("Escape");
    assert.equal(
      await opener.evaluate((b) => b === document.activeElement),
      true,
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await opener.click();
    await next.click();
    const reducedAnimations = await page
      .locator(".gallery-stage > .collection-photo")
      .evaluate((el) => el.getAnimations().length);
    assert.equal(reducedAnimations, 0);
    await ctx.close();
    await video.saveAs(folder + "/gallery.webm");
    await video.delete();
    results.push({
      width,
      height,
      cpuThrottleRate: rate,
      metrics,
      sequence,
      reducedAnimations,
    });
    await writeFile(out + "/report.json", JSON.stringify(results, null, 2));
  }
} finally {
  await browser.close();
}

await checkSequences(out);
