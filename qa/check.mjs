import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import axe from "axe-core";
import { base, launch } from "./browser.mjs";
import { readFileSync } from "node:fs";
const origin = new URL(base);
assert.ok(
  ["localhost", "127.0.0.1"].includes(origin.hostname),
  "Only run synthetic submissions on loopback",
);
const dir = process.env.QA_DIR || "reports/functional";
await mkdir(dir, { recursive: true });
const interactions = JSON.parse(readFileSync("qa/interactions.json"));
const external = interactions["6:44"].flatMap(([, , a]) =>
  a.flatMap((i) => i.actions.filter((x) => x.url).map((x) => x.url)),
);
const errors = [];
const metrics = {
  commit: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  origin: base,
};
const widths = [
  360, 390, 430, 768, 1024, 1280, 1440, 1920, 320, 369, 370, 371, 699, 700, 701,
  959, 960, 961, 1099, 1100, 1101, 1279, 1281, 1599, 1600, 1601, 844, 720,
];
const heights = {
  360: 800,
  390: 844,
  430: 932,
  768: 1024,
  1024: 768,
  1280: 800,
  1440: 1097,
  1920: 1080,
  844: 390,
  720: 450,
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function monitor(page) {
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && !r.url().includes("api/enquiry"))
      errors.push(r.status() + " " + r.url());
  });
}
async function ready(page) {
  await page.goto(base, { waitUntil: "load", timeout: 20000 });
  await page.waitForLoadState("networkidle", { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(220);
}
async function accessibility(page, label, m) {
  if (!(await page.evaluate(() => Boolean(window.axe))))
    await page.addScriptTag({ content: axe.source });
  const issues = await page.evaluate(async () =>
    (await window.axe.run()).violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target),
    ]),
  );
  m.accessibility[label] = issues;
  if (issues.length) errors.push([label, issues]);
}
async function profiles(b, m, engine) {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    hasTouch: true,
  });
  monitor(page);
  if (engine === "chromium") {
    await page.addInitScript(() => {
      window.metrics = { cls: 0 };
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          if (!e.hadRecentInput) window.metrics.cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((list) => {
        window.metrics.lcp = list.getEntries().at(-1)?.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
  }
  await ready(page);
  if (engine === "chromium") {
    await page.waitForTimeout(700);
    m.local390 = await page.evaluate(() => ({
      ...window.metrics,
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
      transfer: performance
        .getEntriesByType("resource")
        .reduce((n, r) => n + r.transferSize, 0),
      js: performance
        .getEntriesByType("resource")
        .filter((r) => r.name.includes(".js"))
        .reduce((n, r) => n + r.transferSize, 0),
    }));
  }
  assert.equal(await page.locator("h1").count(), 1);
  assert.ok(await page.locator("title").textContent());
  assert.ok(
    await page.locator("meta[name=description]").getAttribute("content"),
  );
  assert.match(
    await page.locator("meta[name=robots]").getAttribute("content"),
    /noindex/,
  );
  assert.equal(
    new URL(await page.locator("link[rel=canonical]").getAttribute("href"))
      .href,
    "https://www.amanicollections.com/",
  );
  assert.equal(
    JSON.parse(
      await page.locator('script[type="application/ld+json"]').textContent(),
    ).mainEntity.itemListElement.length,
    6,
  );
  assert.equal(
    (
      await page.request.get(
        await page
          .locator('meta[property="og:image"]')
          .getAttribute("content")
          .then((s) => base + new URL(s).pathname),
      )
    ).status(),
    200,
  );
  const links = await page
    .locator("a")
    .evaluateAll((all) => all.map((a) => a.getAttribute("href")));
  m.linkCount = links.length;
  assert.deepEqual(
    links.filter((href) => href.startsWith("/safaris?itinerary=")),
    external.filter((href) => href !== "https://amanisafari.com/").map((href) =>
      "/safaris?itinerary=" + new URL(href).pathname.split("/")[1] + "#itineraries"),
  );
  assert.equal(await page.locator(".safaris .end-row .cta").getAttribute("href"), "/safaris");
  assert.equal(
    links.filter((a) => a === "https://wa.me/255742136679").length,
    4,
  );
  assert.ok(
    links.includes("mailto:reservations@amanicollections.com") &&
      links.includes("tel:+255742136679"),
  );
  for (const h of links)
    if (h.startsWith("#")) assert.equal(await page.locator(h).count(), 1, h);
  await page.evaluate(async () => {
    const images = [...document.images].filter(
      (i) => i.getClientRects().length,
    );
    for (const i of images) i.loading = "eager";
    await Promise.all(images.map((i) => i.decode()));
  });
  for (const width of widths) {
    const height = heights[width] || 900;
    await page.setViewportSize({ width, height });
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    const state = await page.evaluate(() => {
      const sections = [...document.querySelectorAll("[data-audit-section]")];
      const overflow = sections
        .filter((s) => s.scrollWidth > s.clientWidth + 2)
        .map((s) => s.id);
      const bad = [];
      for (const leaf of document.querySelectorAll(
        "a,button,h1,h2,h3,p,small,span,strong,output,.headline",
      )) {
        if (
          !leaf.getClientRects().length ||
          leaf.closest("dialog,.skip,.sr-only") ||
          (innerWidth <= 700 && leaf.closest(".picker span"))
        )
          continue;
        for (const child of leaf.childNodes) {
          if (child.nodeType !== 3 || !child.textContent.trim()) continue;
          const range = document.createRange();
          range.selectNode(child);
          const strip = leaf.closest(
            ".mosaic,.safari-grid,.review-grid,.filters",
          );
          const scrolls = strip && getComputedStyle(strip).overflowX === "auto";
          const clip = leaf.closest(
            "button,a,.tile,.stage,.feature,.planner-card",
          );
          for (const r of range.getClientRects()) {
            const edge = clip?.getBoundingClientRect();
            if (
              (!scrolls && (r.right > innerWidth + 3 || r.left < -3)) ||
              (edge &&
                getComputedStyle(clip).overflow === "clip" &&
                (r.right > edge.right + 3 || r.bottom > edge.bottom + 3))
            )
              bad.push([leaf.className, child.textContent.slice(0, 22)]);
          }
        }
      }
      return {
        height: document.documentElement.scrollHeight,
        sections: sections.length,
        overflow,
        bad,
        extra: document.documentElement.scrollWidth - innerWidth,
      };
    });
    m.widths[width] = state;
    if (
      state.overflow.length ||
      state.extra ||
      state.sections !== 12 ||
      state.bad.length
    )
      errors.push([engine, width, state]);
    if ([390, 768, 1440].includes(width))
      await accessibility(page, engine + width, m);
    if ([390, 1440, 844].includes(width))
      await page.screenshot({
        path: dir + "/" + engine + "-" + width + ".png",
      });
  }
  const zoom = await b.newPage({
    viewport: { width: 720, height: 450 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  await ready(zoom);
  assert.equal(
    await zoom.evaluate(() => document.documentElement.scrollWidth),
    720,
  );
  await zoom.screenshot({ path: dir + "/" + engine + "-zoom-equivalent.png" });
  await zoom.close();
  await page.close();
}
async function flow(b, m, engine, touch) {
  const page = await b.newPage({
    viewport: touch
      ? { width: 390, height: 844 }
      : { width: 1440, height: 1097 },
    reducedMotion: "reduce",
    hasTouch: touch,
  });
  monitor(page);
  const loc = (s) => page.locator(s);
  async function press(s) {
    const el = typeof s === "string" ? loc(s) : s;
    if (touch) {
      if (!(await el.evaluate((e) => e.closest("dialog,.bottom-bar"))))
        await el.evaluate((e) =>
          e.scrollIntoView({
            block: "center",
            inline: "center",
            behavior: "instant",
          }),
        );
      await el.tap();
    } else await el.press("Enter");
  }
  async function follow(link) {
    const anchor = typeof link === "string" ? loc(link) : link;
    const previous = new URL(page.url());
    const destination = new URL(await anchor.getAttribute("href"), previous);
    assert.equal(destination.origin, origin.origin);
    await press(anchor);
    await page.waitForURL(destination.href);
    if (destination.pathname !== previous.pathname) {
      if (destination.searchParams.has("stay")) {
        const selected = page
          .locator(".lodge-nights output")
          .filter({ hasText: /^[1-9]/ });
        assert.equal(await selected.count(), 1);
      }
      await page.goBack();
      await page.waitForURL(previous.href);
    }
  }
  async function escape(s) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(60);
    assert.equal(await loc("dialog[open]").count(), 0);
    if (s)
      assert.ok(
        await loc(s).evaluate((el) => el === document.activeElement),
        "focus " + s,
      );
  }
  const pressed = async (target) =>
    assert.equal(await target.getAttribute("aria-pressed"), "true");
  await ready(page);
  if (touch) {
    await press(".menu-toggle");
    assert.equal(await loc(".menu[open]").count(), 1);
    await escape();
    await press(".menu-toggle");
    await press('.menu button[aria-controls="drawer-stay-list"]');
    assert.equal(await loc("#drawer-stay-list a:visible").count(), 6);
    await follow("#drawer-stay-list a[href='/properties/amani-safari-lodge']");
    assert.equal(await loc("dialog[open]").count(), 0);
  } else {
    await page.setViewportSize({ width: 844, height: 390 });
    await press(".menu-toggle");
    await escape(".menu-toggle");
    await page.setViewportSize({ width: 1440, height: 1097 });
  }
  for (let i = 0; i < 4; i++) {
    const el = loc(".picker button").nth(i);
    await press(el);
    await pressed(el);
    assert.equal(
      await loc("h1").textContent(),
      await loc(".scene.current .headline").textContent(),
    );
  }
  await loc(".picker button").last().press("ArrowRight");
  await pressed(loc(".picker button").first());
  const props = [
    "lamai",
    "eserian",
    "farmhouse",
    "safari-lodge",
    "lobo-lodge",
    "lobo-camp",
  ];
  for (const [i, expected] of [
    [1, [2, 3]],
    [2, [1]],
    [3, [0, 4, 5]],
    [0, [0, 1, 2, 3, 4, 5]],
  ]) {
    const filter = loc(".filters button").nth(i);
    await press(filter);
    await pressed(filter);
    assert.deepEqual(
      await loc(".tile").evaluateAll((a) => a.map((n) => n.dataset.audit)),
      (touch
        ? [1, 0, 3, 2, 4, 5].filter((n) => expected.includes(n))
        : expected
      ).map((k) => "stay-" + props[k]),
    );
  }
  await page.goBack();
  await page.waitForFunction(
    () => document.querySelectorAll(".tile").length === 3,
  );
  await page.goForward();
  await page.waitForFunction(
    () => document.querySelectorAll(".tile").length === 6,
  );
  for (let i = 0; i < 5; i++) {
    const el = loc(".activity").nth(i);
    await press(el);
    await pressed(el);
    assert.equal(await el.locator(".intro").count(), 1);
    assert.equal(await el.locator(".facts small").count(), 2);
  }
  assert.equal(
    await loc(".activities .light").getAttribute("href"),
    "/activities",
  );
  assert.deepEqual(
    await loc(".restaurants a").evaluateAll((links) =>
      links.map((a) => a.getAttribute("href")),
    ),
    ["/restaurants#olduvai", "/restaurants#farmhouse"],
  );

  if (touch) {
    for (const [i, idx] of [0, 4, 1, 3, 2].entries()) {
      await press(loc(".mobile-pin").nth(i));
      await pressed(loc(".mobile-pin").nth(i));
      assert.equal(
        await loc(".mobile-card a").getAttribute("href"),
        await loc('[data-audit="stay-' + props[idx] + '"]').getAttribute(
          "href",
        ),
      );
    }
    for (const delta of ["Next", "Previous"])
      for (let i = 0; i < 6; i++)
        await press('[aria-label="' + delta + ' stay"]');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForFunction(
      () => scrollY === 0 && !document.querySelector(".bottom-bar").hasAttribute("data-tucked"),
    );
    await page.evaluate(() => window.scrollBy({ top: 120, behavior: "instant" }));
    await page.waitForFunction(
      () => document.querySelector(".bottom-bar").getBoundingClientRect().top >= innerHeight - 1,
    );
    await page.evaluate(() => window.scrollBy({ top: -50, behavior: "instant" }));
    await page.waitForFunction(
      () => document.querySelector(".bottom-bar").getBoundingClientRect().bottom <= innerHeight + 1,
    );
    await press(".bottom-bar button");
    await escape();
    await follow(".bottom-bar .cta");
  } else {
    for (const [i, row] of [5, 3, 2, 1, 0].entries()) {
      await press(loc(".pin").nth(i));
      await pressed(loc(".map-stay button").nth(row));
    }
    for (let row = 0; row < 6; row++) {
      await press(loc(".map-stay button").nth(row));
      await pressed(loc(".pin").nth([4, 3, 2, 1, 1, 0][row]));
      assert.equal(
        await loc(".map-stay a").getAttribute("href"),
        await loc(".tile").nth([2, 3, 1, 4, 5, 0][row]).getAttribute("href"),
      );
    }
  }
  for (const a of await loc(
    ".feature .cta,.hero-bottom .clay,header>.cta:visible,.activities .clay",
  ).all()) {
    await follow(a);
  }
  for (let i = 0; i < 4; i++) {
    const el = loc(".room-picker button").nth(i);
    await press(el);
    await pressed(el);
    assert.equal(
      await loc(".room-copy h3").textContent(),
      (await el.getAttribute("aria-label")).split(" · ")[1],
    );
    assert.equal(
      await loc(".room-art img").getAttribute("src"),
      await el.locator("img").getAttribute("src"),
    );
  }
  await follow(".room-copy .cta");
  for (const [i, el] of (await loc(".review-grid button").all()).entries()) {
    await press(el);
    assert.equal(
      await loc(".gallery .photo").getAttribute("alt"),
      await el.locator("img").getAttribute("alt"),
    );
    await page.keyboard.press("ArrowRight");
    await press('[aria-label="Previous photo"]');
    await escape(
      touch ? null : ".review-grid article:nth-child(" + (i + 2) + ") button",
    );
  }
  for (let i = 0; i < 5; i++) {
    let el = loc(".faq button").nth(i);
    for (let j = 0; j < 2; j++) {
      await press(el);
      assert.equal(
        await el.getAttribute("aria-expanded"),
        String(await loc(".faq p").nth(i).isVisible()),
      );
    }
  }
  for (const el of await loc(".regions button").all()) {
    await press(el);
    await press(el);
  }
  for (const el of await loc(".months button").all()) {
    await press(el);
    await pressed(el);
  }
  for (const k of ["nights", "adults", "children"])
    for (const verb of ["Increase", "Decrease"])
      await press('[aria-label="' + verb + " " + k + '"]');
  await follow(".room-copy .cta");
  const route = page.getByRole("link", { name: "Get my route" });
  assert.equal(await loc(".send button").count(), 0);
  const destination = new URL(await route.getAttribute("href"), origin);
  assert.equal(destination.pathname, "/your-route");
  await press(route);
  await page.waitForURL(destination.href);
  destination.searchParams.set("property", touch ? "" : "Amani Farmhouse");
  destination.searchParams.set("safari", touch ? "Lakes to Lamai" : "");
  await page.goto(destination.href);
  const form = page.getByRole("form", { name: "Send your route" });
  const submit = form.getByRole("button", { name: /Send my route|Testing|Try again/ });
  await press(submit);
  assert.ok(await form.locator("input:invalid").count());
  await form.getByLabel("Your name").fill("Synthetic Guest");
  await form.getByLabel("Email").fill("test@example.invalid");
  await form.locator("textarea").fill("Synthetic preview");
  await accessibility(
    page,
    engine + (touch ? "-touch" : "-keyboard") + "-enquiry",
    m,
  );
  let attempts = 0;
  await page.route("**/api/enquiry", async (route) => {
    attempts++;
    const data = route.request().postDataJSON();
    assert.equal(data.message, "Synthetic preview");
    assert.equal(data.property, touch ? "" : "Amani Farmhouse");
    assert.equal(data.safari, touch ? "Lakes to Lamai" : "");
    if (attempts === 1) {
      await wait(300);
      await route.fulfill({
        status: 503,
        json: { message: "Synthetic failure" },
      });
    } else await route.fulfill({ status: 200, json: { fixture: true } });
  });
  await press(submit);
  assert.ok(await submit.isDisabled());
  await form.getByRole("alert").waitFor();
  await page.screenshot({
    path: dir + "/" + engine + (touch ? "-phone" : "-desktop") + "-retry.png",
  });
  await press(submit);
  await page.waitForURL("**/thank-you");
  assert.equal(new URL(page.url()).search, "");
  await loc(".page-thank-you").waitFor();
  assert.equal(attempts, 2);
  await page.close();
}
async function rotation(b) {
  const p = await b.newPage({ reducedMotion: "no-preference" });
  await p.clock.install();
  await ready(p);
  await p.clock.pauseAt(new Date(Date.now() + 1200));
  for (const title of [
    "Wake up above the plains",
    "The quiet side of Arusha",
    "Wake up on the estate",
    "Lobo Luxury Lodge",
    "Lobo Luxury Camp",
    "Wake up by the Mara",
  ]) {
    await p.clock.fastForward(8100);
    await p.waitForFunction(
      (t) => document.querySelector("h1")?.textContent === t,
      title,
      { timeout: 5000 },
    );
  }
  await p.locator(".picker button").nth(2).press("Enter");
  await p.clock.fastForward(8100);
  assert.match(await p.locator("h1").textContent(), /quiet/);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await ready(p);
  const initialTitle = await p.locator("h1").textContent();
  await p.clock.fastForward(9000);
  assert.equal(await p.locator("h1").textContent(), initialTitle);
  await p.close();
}
async function server() {
  const url = base + "/api/enquiry";
  const body = {
    name: "Synthetic",
    email: "test@example.invalid",
    message: "",
    website: "",
    nights: 7,
    adults: 2,
    children: 0,
    regions: ["Ngorongoro"],
    month: "July",
    property: "",
    safari: "",
  };
  async function submit(change, status) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...body, ...change }),
    });
    assert.equal(res.status, status);
  }
  await submit({}, 200);
  for (const input of [
    { name: " " },
    { email: "bad" },
    { website: "bot" },
    { adults: -1 },
    { regions: ["Moon"] },
    { safari: "unknown" },
  ])
    await submit(input, 422);
  assert.match(
    await (await fetch(base + "/robots.txt")).text(),
    /Disallow: \//,
  );
  assert.doesNotMatch(
    await (await fetch(base + "/sitemap.xml")).text(),
    /<loc>/,
  );
  assert.match((await fetch(base)).headers.get("x-robots-tag"), /noindex/);
}
try {
  for (const engine of ["chromium", "webkit"]) {
    const b = await launch(engine);
    const m = (metrics[engine] = {
      browser: b.version(),
      widths: {},
      accessibility: {},
    });
    try {
      console.log(engine, "profiles");
      await profiles(b, m, engine);
      console.log(engine, "keyboard");
      await flow(b, m, engine, false);
      console.log(engine, "touch");
      await flow(b, m, engine, true);
      console.log(engine, "rotation");
      await rotation(b);
      m.flows = "passed";
    } finally {
      await b.close();
    }
  }
  if (process.env.CHECK_LOCAL_SERVER === "1") await server();
  assert.deepEqual(errors, []);
  console.log(
    process.env.CHECK_LOCAL_SERVER === "1"
      ? "Browser and server assertions passed"
      : "Browser assertions passed with mocked enquiries",
  );
} catch (e) {
  errors.push(String(e));
  throw e;
} finally {
  await writeFile(
    dir + "/results.json",
    JSON.stringify({ ...metrics, errors }, null, 2),
  );
}
