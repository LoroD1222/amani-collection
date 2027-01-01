import { launch, base } from "./browser.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
const root = process.env.QA_DIR || "reports/site/traversal";
fs.mkdirSync(root, { recursive: true });
const config = JSON.parse(fs.readFileSync("qa/audit.config.json"));
const pages = config.cases.filter((c) => c.capturePage !== false);
const results = {
  base,
  commit: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  runs: [],
};
assert.equal(pages.length, 10);
assert.ok(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
async function run(b, engine, width) {
  const touch = width === 390,
    tag = engine + "-" + width;
  const row = {
    engine,
    width,
    checks: [],
    errors: [],
    routes: [],
    payloads: [],
  };
  results.runs.push(row);
  const context = await b.newContext({
    hasTouch: touch,
    reducedMotion: "reduce",
    viewport: { width, height: touch ? 844 : 900 },
  });
  let fail = false;
  await context.route("**/*", async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    if (url.origin !== base) return route.abort();
    if (request.method() === "GET") return route.continue();
    if (url.pathname !== "/api/enquiry" || request.method() !== "POST")
      return route.abort();
    row.payloads.push(request.postDataJSON());
    return route.fulfill(
      fail
        ? { status: 503, json: { message: "Please try again." } }
        : { status: 200, json: { fixture: true } },
    );
  });
  const p = await context.newPage(),
    loc = (s) => p.locator(s);
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => row.errors.push(e.message));
  p.on("console", (m) => {
    if (
      m.type() === "error" &&
      !/Failed to load resource.*(404|503)/.test(m.text())
    )
      row.errors.push(m.text().slice(0, 180));
  });
  const shot = async (name) =>
    p.screenshot({
      path: root + "/" + tag + "-" + name + ".png",
      animations: "disabled",
    });
  async function ready(path = "/") {
    await p.goto(base + path, { waitUntil: "load", timeout: 30000 });
    await p.evaluate(() => document.fonts.ready);
  }
  async function hit(selector, to) {
    const el = loc(selector);
    await el.evaluate((e) =>
      e.scrollIntoView({
        block: "center",
        inline: "center",
        behavior: "instant",
      }),
    );
    if (touch) await el.tap();
    else await el.press("Enter");
    if (to) await p.waitForURL((u) => u.pathname + u.hash === to);
  }
  async function check(name, fn) {
    try {
      await fn();
      row.checks.push(name);
    } catch (e) {
      row.errors.push(name + " " + e.message.slice(0, 330));
      await shot("failed-" + name).catch(() => {});
      console.log(tag, row.errors.at(-1));
    }
  }
  async function anchor(id) {
    await p.waitForFunction((id) => {
      const box = document.getElementById(id)?.getBoundingClientRect();
      return box && box.top >= -2 && box.top < innerHeight - 90;
    }, id);
  }
  async function send(kind) {
    const name = loc(".request [name=name]"),
      email = loc(".request [name=email]"),
      msg = loc(".request textarea");
    await name.fill("Synthetic Guest");
    await email.fill("example@example.invalid");
    await msg.fill("Fixture notes");
    fail = true;
    await hit(".request button");
    await loc(".request [role=alert]").waitFor();
    await shot(kind + "-retry");
    assert.equal(await name.inputValue(), "Synthetic Guest");
    assert.equal(await msg.inputValue(), "Fixture notes");
    fail = false;
    await hit(".request button", "/thank-you");
    assert.equal(p.url(), base + "/thank-you");
    assert.equal(row.payloads.at(-1).message, "Fixture notes");
    assert.deepEqual(row.payloads.at(-2), row.payloads.at(-1));
    await loc(".page-thank-you").waitFor();
  }
  await check("deep-links", async () => {
    for (const spec of pages) {
      await ready(spec.route);
      const response = await p.reload({ waitUntil: "load", timeout: 30000 });
      assert.equal(response.status(), spec.expectedStatus ?? 200);
      const meta = await p.evaluate(() => ({
        url: location.pathname,
        title: document.title,
        robots: document.querySelector("meta[name=robots]")?.content,
        canonical: document.querySelector("link[rel=canonical]")?.href,
        anchors: [...document.querySelectorAll("a[href]")].map((a) => a.href),
        targets: [...document.querySelectorAll("[id]")].map((n) => n.id),
        current: [...document.querySelectorAll("header a[aria-current]")].map(
          (n) => n.textContent,
        ),
      }));
      row.routes.push(meta);
      assert.equal(meta.url, spec.route);
      assert.equal(await loc("h1").count(), 1);
      assert.match(meta.robots, /noindex/);
      if (spec.expectedStatus !== 404)
        assert.equal(new URL(meta.canonical).pathname, spec.route);
      const active = {
        "eserian-ngorongoro": "Stays",
        activities: "Activities",
        restaurants: "Dining",
        "our-story": "Our story",
        "your-route": "Plan your trip",
        contact: "Questions",
      }[spec.id];
      if (active) assert.ok(meta.current.includes(active), spec.id);
    }
    for (const page of row.routes)
      for (const href of page.anchors) {
        const url = new URL(href);
        if (url.origin !== base) continue;
        const target = row.routes.find((r) => r.url === url.pathname);
        assert.ok(target, href);
        if (url.hash)
          assert.ok(target.targets.includes(url.hash.slice(1)), href);
      }
  });
  await check("stay", async () => {
    await ready();
    await hit(".tile.eserian", "/properties/eserian-ngorongoro");
    await hit('[data-room="King room"]');
    await hit('[data-season="Peak"]');
    const selection = p.url();
    await p.reload();
    await loc('[data-room="King room"][aria-pressed=true]').waitFor();
    await loc('[data-season="Peak"][aria-pressed=true]').waitFor();
    await hit(".reserve a", "/contact#write");
    await anchor("write");
    await shot("selected");
    await p.goBack();
    await p.waitForURL(selection);
    await p.goForward();
    await p.waitForURL("**/contact?**#write");
    await send("stay");
    assert.equal(row.payloads.at(-1).property, "Eserian Ngorongoro");
    assert.equal(row.payloads.at(-1).season, "Peak");
    assert.equal(row.payloads.at(-1).room, "King room");
  });
  await check("route", async () => {
    await ready();
    await hit(touch ? ".bottom-bar .cta" : "header>.cta", "/#plan-your-trip");
    await anchor("plan-your-trip");
    if (await loc(".party-toggle").isVisible()) await hit(".party-toggle");
    await hit('[aria-label="Increase nights"]');
    await hit('[aria-label="Increase children"]');
    await hit(".send a", "/your-route");
    await p.reload();
    assert.match(await loc("h1").innerText(), /8 nights/);
    await send("route");
    const trip = row.payloads.at(-1);
    assert.equal(trip.nights, 8);
    assert.equal(trip.children, 1);
    assert.deepEqual(trip.regions, ["Ngorongoro", "Serengeti"]);
  });
  await check("activities", async () => {
    await ready();
    await hit(".activities .light", "/activities");
    await hit('a[href="#arusha"]', "/activities#arusha");
    await anchor("arusha");
    await hit(
      'main a[href="/#plan-your-trip"]:not(header a)',
      "/#plan-your-trip",
    );
    await anchor("plan-your-trip");
  });
  await check("dining", async () => {
    for (const id of ["farmhouse", "safari-lodge"]) {
      await ready();
      await hit('a[href="/restaurants#' + id + '"]', "/restaurants#" + id);
      await anchor(id);
      assert.equal(
        await loc("#" + id + " a.cta").getAttribute("href"),
        "https://wa.me/255742136679",
      );
    }
  });
  await check("story-contact", async () => {
    await ready();
    await hit(
      touch ? ".story a.cta" : 'header>nav a[href="/our-story"]',
      "/our-story",
    );
    await hit('footer a[href="/contact"]', "/contact");
    await hit('footer a[href="/contact#questions"]', "/contact#questions");
    await anchor("questions");
    await hit("details:first-of-type summary >> nth=0");
    await loc("#write form").waitFor({ state: "attached" });
  });
  await check("privacy", async () => {
    await ready();
    await hit('footer .legal a[href="/privacy-policy"]', "/privacy-policy");
    for (const id of ["company", "collection", "use", "marketing"]) {
      await hit('a[href="#' + id + '"]', "/privacy-policy#" + id);
      await anchor(id);
    }
  });
  await check("recovery", async () => {
    const r = await p.goto(base + "/unknown/qa/sample");
    assert.equal(r.status(), 404);
    await hit(".cover-copy .clay", "/");
  });
  if (touch)
    await check("menu", async () => {
      await ready();
      await hit(".bottom-bar button");
      await p.keyboard.press("Escape");
      await loc(".menu").waitFor({ state: "hidden" });
      for (const id of [
        "stays",
        "ready-made-safaris",
        "activities",
        "dining",
        "our-story",
        "questions",
      ]) {
        await hit(".bottom-bar button");
        await hit('.menu a[href="#' + id + '"]', "/#" + id);
        await anchor(id);
        assert.equal(await loc(".menu[open]").count(), 0);
      }
    });
  await context.close();
  console.log(tag, row.checks.length, row.errors.length);
}
for (const engine of ["chromium", "webkit"]) {
  const browser = await launch(engine);
  try {
    await Promise.all([390, 1440].map((w) => run(browser, engine, w)));
  } finally {
    await browser.close();
    fs.writeFileSync(root + "/results.json", JSON.stringify(results, null, 2));
  }
}
if (results.runs.some((r) => r.errors.length)) process.exitCode = 1;
