import { base, launch } from "./browser.mjs";
import { writeFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const dir = process.env.QA_DIR || "reports/review/motion";
await mkdir(dir, { recursive: true });
const info = {
  commit: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  base,
  samples: [],
};
async function sample(b, engine, width) {
  const phone = width === 390;
  const page = await b.newPage({
    viewport: { width, height: phone ? 844 : 1097 },
    reducedMotion: "no-preference",
    hasTouch: phone,
  });
  const entry = { engine, width, version: b.version(), errors: [] };
  info.samples.push(entry);
  page.on("pageerror", (error) => entry.errors.push(error.message));
  await page.route("**/*", (route) =>
    ["GET", "HEAD", "OPTIONS"].includes(route.request().method())
      ? route.continue()
      : route.abort(),
  );
  await page.addInitScript(() => {
    window.trace = { shifts: 0, events: [] };
    if (PerformanceObserver.supportedEntryTypes.includes("layout-shift"))
      new PerformanceObserver((list) => {
        for (let e of list.getEntries())
          if (!e.hadRecentInput) window.trace.shifts += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    else window.trace.shifts = null;
    for (let name of ["transitionstart", "transitioncancel", "transitionend"])
      document.addEventListener(name, (e) => {
        if (e.target.matches(".scene,.activity,.cta i"))
          window.trace.events.push({
            name,
            element: e.target.className,
            property: e.propertyName,
            ms: Math.round(e.elapsedTime * 1000),
            time: Math.round(performance.now()),
          });
      });
  });
  try {
    await page.goto(base, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      const first = document.querySelector(".scene"),
        p = document.querySelector(".picker");
      const rect = p.getBoundingClientRect();
      const frames = (window.trace.frames = []);
      function step(t) {
        const r = p.getBoundingClientRect(),
          o = +getComputedStyle(first).opacity;
        frames.push([
          Math.round(t),
          o,
          Math.abs(r.x - rect.x) + Math.abs(r.y - rect.y),
        ]);
        if (frames.length < 2000) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
    await page.waitForFunction(
      () => document.querySelector(".scene.eserian.current"),
      null,
      { timeout: 10500 },
    );
    await page.waitForTimeout(250);
    await page.screenshot({
      path: dir + "/" + engine + "-" + width + "-dissolve.png",
    });
    await page.waitForFunction(
      () =>
        Number(
          getComputedStyle(document.querySelector(".scene.eserian")).opacity,
        ) === 1,
    );
    const choose = async (j) => {
      const p = page.locator(".picker button").nth(j);
      if (phone) await p.tap();
      else await p.press("Enter");
    };
    await choose(2);
    await page.waitForTimeout(120);
    await choose(3);
    await page.waitForTimeout(950);
    assert.equal(
      await page.locator(".scene.current").getAttribute("class"),
      "scene estate current",
    );
    const trace = await page.evaluate(() => window.trace);
    const fade = trace.events.find(
      (e) => e.name === "transitionend" && e.element.includes("eserian"),
    );
    assert.equal(fade?.ms, phone ? 800 : 700);
    let moving = trace.frames.filter((f) => f[1] > 0 && f[1] < 1);
    const frames = moving
      .map((f, i) => (i ? f[0] - moving[i - 1][0] : 0))
      .sort((a, b) => a - b);
    Object.assign(entry, {
      fadeMs: fade.ms,
      autoMs: fade.time - fade.ms,
      intermediateFrames: frames.length,
      p95FrameGap: frames[Math.floor(frames.length * 0.95)],
      maxFrameGap: frames.at(-1),
      targetDrift: Math.max(...trace.frames.map((f) => f[2])),
      layoutShift: trace.shifts,
      events: trace.events,
    });
    assert.ok(entry.intermediateFrames > 1);
    assert.ok(entry.targetDrift <= 1);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await choose(0);
    await page.waitForTimeout(130);
    entry.reduced = await page.evaluate(() => ({
      transition: getComputedStyle(document.querySelector(".scene"))
        .transitionDuration,
      scroll: getComputedStyle(document.documentElement).scrollBehavior,
      opacity: getComputedStyle(document.querySelector(".scene.current"))
        .opacity,
    }));
    assert.equal(entry.reduced.transition, "0s");
    assert.equal(entry.reduced.opacity, "1");
    assert.equal(entry.reduced.scroll, "auto");
    await page.waitForTimeout(phone ? 6200 : 7200);
    assert.equal(
      await page.locator(".scene.current").getAttribute("class"),
      "scene lamai current",
    );
    entry.result = "passed";
  } catch (e) {
    entry.errors.push(e.message);
    process.exitCode = 1;
  } finally {
    await page.close();
  }
}
for (const engine of ["chromium", "webkit"]) {
  const b = await launch(engine);
  try {
    await Promise.all([390, 1440].map((w) => sample(b, engine, w)));
  } finally {
    await b.close();
  }
  await writeFile(dir + "/results.json", JSON.stringify(info, null, 2));
  console.log(
    info.samples
      .filter((s) => s.engine === engine)
      .map((s) => [
        s.engine,
        s.width,
        s.fadeMs,
        s.p95FrameGap,
        s.targetDrift,
        s.result,
        s.errors,
      ]),
  );
}
