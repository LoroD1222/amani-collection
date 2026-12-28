import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { base, launch } from "./browser.mjs";

const groups = JSON.parse(await readFile("qa/rebuild-variants.json"));
const routes = JSON.parse(
  await readFile("components/rebuild/itineraries.json"),
);
const out = process.env.QA_DIR || "reports/rebuild/variants";
const revision = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();

function controlFor(group) {
  const label = group.name;
  if (label.includes("already included"))
    return '[data-audit-section="whats-included"] .feature-strip button';
  if (label.includes("who lives"))
    return '[data-audit-section="who-lives-here"] .feature-strip button';
  if (label.includes("lions for"))
    return '[data-audit-section="lions-for-neighbours"] .feature-strip button';
  if (label.includes("the road")) return ".arrival-map + .feature-strip button";
  if (group.control === ".room-tabs" || group.control === ".excursions")
    return group.control + " button";
  if (group.control === ".faq-split") return ".faq-split .choice-row button";
  if (group.control === ".gallery-stage") return ".gallery-thumbs button";
}

async function select(page, group, variant, index) {
  const control = controlFor(group);
  if (control) {
    const button = page.locator(control).nth(index);
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    return button;
  }
  if (group.control === ".price-card") {
    const [season, people] = /Season=(Low|Peak|High) season, People=(.*)/
      .exec(variant.name)
      .slice(1);
    const picker = page.locator(".price-card");
    const month = { Low: "Mar", Peak: "Jul", High: "Jan" }[season];
    for (const name of [month, people]) {
      const button = picker.getByRole("button", { name, exact: true });
      await button.click();
      assert.equal(await button.getAttribute("aria-pressed"), "true");
    }
    return picker.locator(".rate-picture");
  }
  if (group.control === ".food-slider") {
    if (index) await page.getByRole("button", { name: "Next dish" }).click();
    return page.locator(".food-slider");
  }
  if (group.control === ".route-preview") {
    const card = routes.findIndex((r) => r.id === group.component);
    assert.ok(card >= 0);
    if (!index)
      await page.locator('[data-route-option="' + card + '"]').click();
    const button = page.locator(".route-preview .choice-row button").nth(index);
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    assert.equal(
      await page.locator(".route-preview").getAttribute("data-route-day"),
      String(index + 1),
    );
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    assert.ok(
      overflow <= 1,
      "Selected itinerary day overflows by " + overflow + " px",
    );
    return page.locator(".route-preview article");
  }
  if (group.control === ".trip-builder") {
    if (index) await page.locator("[data-step-next]").click();
    return page.locator(".trip-step-" + (index + 1) + " h1");
  }
  throw new Error("Missing control mapping");
}

for (const engine of ["chromium", "webkit"]) {
  const browser = await launch(engine);
  try {
    for (const width of [390, 1440]) {
      const folder = out + "/" + engine + "/" + width;
      await mkdir(folder, { recursive: true });
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 900 },
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(4500);
      let previous;
      const results = [];
      for (const group of groups
        .filter((g) => g.control)
        .sort((a, b) => a.route.localeCompare(b.route))) {
        if (group.route !== previous) {
          await page.goto(base + group.route);
          await page.evaluate(() => document.fonts.ready);
          previous = group.route;
        }
        try {
          if (group.control === ".gallery-stage")
            await page.locator(".overview-photos button").first().click();
          for (const [index, variant] of group.variants.entries()) {
            const item = {
              component: group.component,
              route: group.route,
              node: variant.node,
              state: variant.name,
            };
            try {
              const active = await select(page, group, variant, index);
              await active.scrollIntoViewIfNeeded();
              item.visibleText = (await active.innerText()).trim();
              const screenshot = variant.node.replace(":", "-") + ".png";
              const bytes = await page.screenshot({
                path: folder + "/" + screenshot,
                animations: "disabled",
              });
              item.file = screenshot;
              item.sha256 = createHash("sha256").update(bytes).digest("hex");
            } catch (error) {
              item.error = error.message;
            }
            results.push(item);
            if (item.error) break;
          }
        } finally {
          if (await page.locator("dialog[open]").count())
            await page.keyboard.press("Escape");
          await writeFile(
            folder + "/report.json",
            JSON.stringify({ revision, engine, width, results }, null, 2),
          );
        }
      }
      console.log(
        engine,
        width,
        results.length,
        "states,",
        results.filter((r) => r.error).length,
        "issues",
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
