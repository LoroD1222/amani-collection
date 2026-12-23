import { base, launch } from "./browser.mjs";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const dir = process.env.QA_DIR || "reports/review/journeys";
await mkdir(dir, { recursive: true });
const evidence = {
  commit: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  base,
  results: [],
};
async function test(engine, width, b) {
  const touch = width === 390;
  const context = await b.newContext({
    viewport: { width, height: touch ? 844 : 1097 },
    hasTouch: touch,
    reducedMotion: "reduce",
  });
  const run = {
    engine,
    width,
    journeys: [],
    targets: [],
    blocked: [],
    errors: [],
  };
  evidence.results.push(run);
  try {
    const p = await context.newPage();
    p.setDefaultTimeout(6500);
    p.on("pageerror", (e) => run.errors.push(e.message));
    await context.route("**/*", (r) => {
      const req = r.request();
      if (
        new URL(req.url()).origin !== new URL(base).origin ||
        req.method() !== "GET"
      ) {
        run.blocked.push(req.method());
        return r.abort();
      }
      return r.continue();
    });
    await p.goto(base, { waitUntil: "networkidle" });
    // Exercise the actual onClick handlers. Suppress the subsequent external navigation.
    await p.evaluate(() => {
      document.addEventListener("click", (e) => {
        const a = e.target.closest("a");
        if (a && !a.getAttribute("href").startsWith("#")) e.preventDefault();
      });
    });
    const activate = async (el) => {
      if (typeof el === "string") el = p.locator(el);
      await el.evaluate((node) => {
        if (!node.closest(".bottom-bar,dialog"))
          node.scrollIntoView({
            inline: "center",
            block: "center",
            behavior: "instant",
          });
      });
      if (touch) await el.tap();
      else await el.press("Enter");
    };
    const check = async (from, value) => {
      await activate(".send button");
      await p.locator(".enquiry[open]").waitFor();
      const actual = await p.locator(".enquiry select").inputValue();
      assert.equal(actual, value, from);
      run.journeys.push({ from, value });
      await p.keyboard.press("Escape");
      await p.locator("dialog[open]").waitFor({ state: "hidden" });
    };
    run.targets = await p
      .locator("a:visible")
      .evaluateAll((nodes) =>
        nodes.map((a) => [
          a.innerText.trim().slice(0, 90) ||
            a.getAttribute("aria-label") ||
            a.querySelector("img")?.alt,
          a.getAttribute("href"),
        ]),
      );
    for (const [, href] of run.targets) {
      assert.ok(href);
      if (href.startsWith("#")) assert.equal(await p.locator(href).count(), 1);
    }
    for (const category of [".tile", ".safari-grid a"]) {
      const list = await p.locator(category).all();
      assert.equal(list.length, 6);
      for (const link of list) {
        const value = await link.locator("h3").innerText();
        await activate(link);
        if (touch) await activate(".bottom-bar .cta");
        await check(await link.getAttribute("href"), value);
      }
    }
    const names = [
      "Eserian Ngorongoro",
      "Eserian Ngorongoro",
      "Amani Safari Lodge",
      "Amani Farmhouse",
    ];
    for (let i = 0; i < 4; i++) {
      await activate(p.locator(".room-picker button").nth(i));
      await activate(".room-copy .cta");
      await check("room " + i, names[i]);
    }
    for (let i = 0; i < 4; i++) {
      await activate(p.locator(".picker button").nth(i));
      await activate(touch ? ".bottom-bar .cta" : "header>.cta");
      await check(
        "hero " + i,
        [
          "Amani Lamai Luxury Camp",
          "Eserian Ngorongoro",
          "Amani Safari Lodge",
          "Amani Farmhouse",
        ][i],
      );
    }
    for (const link of await p
      .locator(
        '.activities a[href="#plan-your-trip"],.feature a[href="#plan-your-trip"]',
      )
      .all()) {
      await activate(link);
      await check(await link.innerText(), "Amani Farmhouse");
    }
    await activate(".send button");
    await p.locator("input[name=name]").focus();
    await p.keyboard.press("Tab");
    await p.locator("input[name=email]:focus").waitFor();
    const focus = await p.evaluate(() => ({
      visible: document.activeElement.matches(":focus-visible"),
      outline: getComputedStyle(document.activeElement).outlineWidth,
    }));
    run.focus = focus;
    assert.ok(focus.visible && parseInt(focus.outline) >= 2);
    await p.screenshot({
      path: dir + "/" + engine + "-" + width + "-focus.png",
    });
    await p.keyboard.press("Escape");
    if (touch) {
      for (const id of [
        "stays",
        "activities",
        "dining",
        "our-story",
        "questions",
        "ready-made-safaris",
        "plan-your-trip",
      ]) {
        await activate(".bottom-bar button");
        const target =
          {
            activities: "/activities",
            dining: "/restaurants",
            "our-story": "/our-story",
            questions: "/contact#questions",
          }[id] || "#" + id;
        await activate('.menu a[href="' + target + '"]');
        if (target.startsWith("#")) await p.waitForURL("**/#" + id);
        assert.equal(await p.locator("dialog[open]").count(), 0);
      }
      await p.evaluate(() =>
        window.scrollTo(0, document.documentElement.scrollHeight),
      );
      await p.waitForTimeout(180);
      const privacy = await p.locator(".legal a").boundingBox();
      const bar = await p.locator(".bottom-bar").boundingBox();
      assert.ok(privacy.y + privacy.height <= bar.y);
      run.lastControlClearance = bar.y - privacy.y - privacy.height;
      await p.screenshot({ path: dir + "/" + engine + "-last-control.png" });
    }
    assert.deepEqual(run.blocked, []);
    run.result = "passed";
  } catch (e) {
    run.errors.push(e.message);
    process.exitCode = 1;
  } finally {
    await context.close();
  }
}
for (const engine of ["chromium", "webkit"]) {
  const b = await launch(engine);
  try {
    await Promise.all([390, 1440].map((w) => test(engine, w, b)));
  } finally {
    await b.close();
  }
  await writeFile(dir + "/results.json", JSON.stringify(evidence, null, 2));
  console.log(
    evidence.results
      .filter((s) => s.engine === engine)
      .map((x) => [x.engine, x.width, x.journeys.length, x.errors]),
  );
}
