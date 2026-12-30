import { launch, base } from "./browser.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import axe from "axe-core";
import { execFileSync } from "node:child_process";
const root = process.env.QA_DIR || "reports/pages/checks",
  routes = JSON.parse(fs.readFileSync("qa/audit.config.json")).cases.filter(
    (s) => s.detail && s.capturePage !== false,
  );
fs.mkdirSync(root, { recursive: true });
const commit = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
const results = [];
async function exercise(b, engine, width) {
  const touch = width === 390,
    tag = engine + "-" + width;
  const row = {
    commit,
    base,
    engine,
    width,
    errors: [],
    checks: [],
    motion: [],
    pages: [],
    forms: [],
  };
  results.push(row);
  const ctx = await b.newContext({
    viewport: { width, height: touch ? 844 : 900 },
    hasTouch: touch,
    reducedMotion: "reduce",
  });
  let pending, release;
  await ctx.route("**/*", (route) => {
    const req = route.request();
    if (new URL(req.url()).origin !== new URL(base).origin)
      return route.abort();
    if (req.method() === "GET") return route.continue();
    if (!req.url().endsWith("/api/enquiry")) return route.abort();
    row.forms.push(req.postDataJSON());
    if (pending)
      return new Promise((resolve) => {
        release = async () => {
          await route.fulfill({
            status: 503,
            json: { message: "Fixture unavailable" },
          });
          resolve();
        };
      });
    return route.fulfill({ status: 200, json: { fixture: true } });
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(9000);
  const loc = (s) => p.locator(s);
  const activate = async (l) => {
    if (typeof l === "string") l = loc(l);
    await l.evaluate((n) =>
      n.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    if (touch) await l.tap();
    else await l.press("Enter");
  };
  const shot = async (name, l) => {
    const target = l ? loc(l) : p;
    await target.screenshot({
      path: root + "/" + tag + "-" + name + ".png",
      animations: "disabled",
      caret: "hide",
    });
  };
  const ready = async (path) => {
    let response = await p.goto(base + path, {
      waitUntil: "load",
      timeout: 30000,
    });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    return response;
  };
  p.on("pageerror", (e) => row.errors.push(e.message));
  async function check(name, fn) {
    try {
      await fn();
      row.checks.push(name);
    } catch (e) {
      row.errors.push(name + " " + e.message.slice(0, 300));
      console.log(tag, name, e.message.slice(0, 240));
      await shot("failure-" + name).catch(() => {});
    }
    fs.writeFileSync(root + "/" + tag + ".json", JSON.stringify(row, null, 2));
  }
  for (let c of routes)
    await check(c.id, async () => {
      let response = await ready(c.route);
      let info = await p.evaluate(() => ({
        title: document.title,
        canonical: document.querySelector("link[rel=canonical]")?.href,
        robots: [...document.querySelectorAll("meta[name=robots]")].map(
          (n) => n.content,
        ),
        description: document.querySelector("meta[name=description]")?.content,
        headings: [...document.querySelectorAll("h1,h2")].map(
          (n) => n.innerText,
        ),
        links: [...document.querySelectorAll("a")].map((a) =>
          a.getAttribute("href"),
        ),
        alt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
        reduced: getComputedStyle(document.querySelector(".cta"))
          .transitionDuration,
        lcp: performance.getEntriesByType("navigation")[0].loadEventEnd,
        bytes: performance
          .getEntriesByType("resource")
          .reduce((n, e) => n + e.transferSize, 0),
      }));
      info.status = response.status();
      info.id = c.id;
      row.pages.push(info);
      assert.equal(info.status, c.expectedStatus);
      assert.equal(info.alt, 0);
      assert.equal(await loc("h1").count(), 1);
      assert.ok(info.robots.some((r) => r.includes("noindex")));
      if (c.expectedStatus !== 404) {
        assert.ok(info.title && info.description);
        assert.equal(new URL(info.canonical).pathname, c.route);
      }
      for (let href of info.links) {
        assert.ok(href);
        if (href.startsWith("#"))
          assert.equal(await loc(href).count(), 1, href);
      }
      if (engine === "chromium") {
        await p.addScriptTag({ content: axe.source });
        info.axe = await p.evaluate(async () => {
          const r = await window.axe.run(document, {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
          });
          return r.violations.map((v) => [
            v.id,
            v.nodes.map((n) => n.target.join(" ")),
          ]);
        });
      }
      await p.keyboard.press("Tab");
      if (
        !(await p.evaluate(() =>
          document.activeElement.matches(":focus-visible"),
        ))
      )
        await loc(".skip").focus();
      assert.ok(
        await p.evaluate(
          () =>
            document.activeElement.matches(":focus-visible") &&
            getComputedStyle(document.activeElement).outlineStyle !== "none",
        ),
      );
      if (touch) {
        await activate(".menu-toggle");
        await loc("#site-menu[open]").waitFor();
        if (c.id === "activities") await shot("menu");
        await p.keyboard.press("Escape");
        await loc("#site-menu").waitFor({ state: "hidden" });
      } else {
        await p.emulateMedia({ reducedMotion: "no-preference" });
        const link = loc("header > .cta");
        await link.hover();
        await p.waitForTimeout(50);
        const motion = await link.evaluate((n) => ({
          animations: n
            .getAnimations({ subtree: true })
            .map((a) => a.playState),
          duration: getComputedStyle(n.querySelector("span"))
            .transitionDuration,
          box: n.getBoundingClientRect().toJSON(),
        }));
        await p.mouse.move(1, 1);
        await p.waitForTimeout(50);
        await link.hover();
        const final = await link.boundingBox();
        assert.ok(Math.abs(final.x - motion.box.x) < 1);
        row.motion.push([c.id, motion]);
        await p.emulateMedia({ reducedMotion: "reduce" });
      }
    });
  await check("areas", async () => {
    await ready("/activities");
    for (let id of ["serengeti", "ngorongoro", "arusha"]) {
      await activate('.cover-copy a[href="#' + id + '"]');
      await p.waitForURL((url) => url.hash === "#" + id);
      assert.ok(Math.abs((await loc("#" + id).boundingBox()).y) < 2);
    }
  });
  await check("rooms", async () => {
    await ready(routes[0].route);
    for (let [k, values] of [
      ["room", ["kingSuite", "twinView", "kingRoom", "twinRoom"]],
      ["season", ["$288", "$450", "$469"]],
    ]) {
      for (let [i, value] of values.entries()) {
        const btn = loc("[data-" + k + "]").nth(i);
        await activate(btn);
        assert.equal(await btn.getAttribute("aria-pressed"), "true");
        if (k === "room") {
          assert.equal(
            await loc(".suites img.photo").getAttribute("data-photo"),
            value,
          );
          await loc(".suites img.photo").evaluate((img) => img.decode());
        } else
          assert.equal(await loc(".nightly span").first().textContent(), value);
        await shot(k + i, k === "room" ? ".suites" : ".tariff");
      }
    }
    const bar = await loc(".reserve").boundingBox();
    assert.ok(Math.abs(bar.y + bar.height - (touch ? 844 : 900)) < 2);
    await activate(".reserve a");
    await p.waitForURL("**/contact?**#write");
    await loc("#write").waitFor();
    assert.match(
      await loc(".request").innerText(),
      /Eserian Ngorongoro · Twin room · Peak season/,
    );
  });
  await check("questions", async () => {
    await ready("/contact#questions");
    for (let i = 0; i < 9; i++) {
      let q = loc("summary").nth(i),
        a = loc("details p").nth(i);
      const open = await a.isVisible();
      await activate(q);
      assert.equal(await a.isVisible(), !open);
      if (!open)
        await loc("details")
          .nth(i)
          .screenshot({ path: root + "/" + tag + "-question" + i + ".png" });
      await activate(q);
      assert.equal(await a.isVisible(), open);
    }
  });
  await check("planner", async () => {
    await ready("/");
    await activate(loc(".picker button").nth(1));
    await activate(touch ? ".bottom-bar .cta" : "header>.cta");
    if (await loc(".party-toggle").isVisible()) await activate(".party-toggle");
    await activate('[aria-label="Increase children"]');
    await activate('[aria-label="Increase nights"]');
    await activate(".send a");
    await p.waitForURL("**/your-route?**");
    assert.match(await loc("h1").innerText(), /8 nights/);
    assert.match(await loc(".request").innerText(), /Eserian Ngorongoro/);
    assert.match(await loc(".cover-copy").innerText(), /1 child/);
    await activate(".cover-copy a");
    await p.waitForURL(
      (url) => url.hash === "#plan-your-trip" && url.pathname === "/",
    );
    await p.waitForFunction(() =>
      document.querySelector(".send h3")?.textContent.includes("8 nights"),
    );
  });
  for (let kind of ["contact", "route"])
    await check(kind + "-form", async () => {
      await ready(
        kind === "contact"
          ? "/contact?stay=eserian&room=King+room&season=High#write"
          : "/your-route",
      );
      let submit = loc(".request button");
      await activate(submit);
      assert.ok(await loc(".request :invalid").count());
      await loc(".request [name=name]").fill("Test Visitor");
      await loc(".request [name=email]").fill("preview@example.invalid");
      await loc(".request [name=message]").fill("Synthetic enquiry only");
      pending = true;
      await activate(submit);
      await loc(".request button:disabled").waitFor();
      await shot(kind + "-pending", ".request");
      assert.ok(release);
      await release();
      pending = false;
      await loc(".request [role=alert]").waitFor();
      await shot(kind + "-error", ".request");
      assert.equal(
        await loc(".request [name=name]").inputValue(),
        "Test Visitor",
      );
      await activate(submit);
      await p.waitForURL("**/thank-you");
      assert.match(await loc("main").innerText(), /No enquiry was sent/);
      if (kind === "contact") assert.equal(row.forms.at(-1).room, "King room");
      else assert.equal(row.forms.at(-1).nights, 7);
      await activate(".cover-copy a");
      await p.waitForURL(base + "/");
    });
  await ctx.close();
}
for (let engine of ["chromium", "webkit"]) {
  const b = await launch(engine);
  try {
    await Promise.all([390, 1440].map((w) => exercise(b, engine, w)));
  } finally {
    await b.close();
  }
}
fs.writeFileSync(root + "/journeys.json", JSON.stringify(results, null, 2));
console.log(
  results.map((r) => [r.engine, r.width, r.checks.length, r.errors.length]),
);
if (results.some((r) => r.errors.length)) process.exitCode = 1;
