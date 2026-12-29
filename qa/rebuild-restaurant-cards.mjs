import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { base, launch } from "./browser.mjs";

const out = process.env.QA_DIR || "reports/rebuild/restaurant-cards";
await mkdir(out, { recursive: true });
const results = [];
const channels = Array.from({ length: 256 }, (_, value) => {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
});

for (const engine of ["chromium", "webkit"]) {
  const browser = await launch(engine);
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const grid = page.locator(".restaurant-grid");
    await page.goto(base + "/restaurants");
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 768, 1049, 1440, 1792, 2048]) {
      await page.setViewportSize({ width, height: 1074 });
      for (const filter of ["All locations", "Arusha", "Ngorongoro"]) {
        await page.getByRole("button", { name: filter, exact: true }).click();
        const cards = grid.locator(":scope > button");
        assert.equal(await cards.count(), filter === "All locations" ? 4 : 2);
        if (width >= 1440 && filter === "All locations") {
          const bounds = await grid.boundingBox();
          assert.ok(Math.abs(bounds.width - 1360) < 1, "desktop grid width");
          assert.ok(Math.abs(bounds.x - (width - 1360) / 2) < 1, "centered grid");
          for (const card of (await cards.all()).slice(0, 2)) {
            const box = await card.boundingBox();
            assert.ok(Math.abs(box.height - 660) < 1, "desktop card height");
          }
        }
        if (filter === "All locations" && [390, 1049, 1440].includes(width)) {
          await grid.screenshot({
            path: out + "/" + engine + "-" + width + ".png",
          });
        }
        for (const card of await cards.all()) {
          await card.scrollIntoViewIfNeeded();
          const layout = await card.evaluate((el) => {
            const box = el.getBoundingClientRect();
            const badge = el
              .querySelector(":scope > small")
              .getBoundingClientRect();
            const blocks = Array.from(
              el.querySelector(".restaurant-card-copy").children,
              (child) => {
                const rect = child.getBoundingClientRect();
                return { top: rect.top, bottom: rect.bottom };
              },
            );
            const lines = [
              ...el.querySelector(".restaurant-card-copy").children,
            ].flatMap((child) => {
              const range = document.createRange();
              range.selectNodeContents(child);
              return [...range.getClientRects()].map((r) => ({
                x: r.x - box.x,
                y: r.y - box.y,
                right: r.right - box.x,
                bottom: r.bottom - box.y,
              }));
            });
            return {
              id: el.id,
              blocks,
              gap: lines[0].y - (badge.bottom - box.y),
              lines,
              width: box.width,
              height: box.height,
            };
          });
          assert.ok(layout.gap >= 12, layout.id + " badge clearance");
          for (const line of layout.lines) {
            assert.ok(
              line.x >= 0 &&
                line.right <= layout.width + 1 &&
                line.bottom <= layout.height,
              layout.id + " clipped text",
            );
          }
          for (let i = 1; i < layout.blocks.length; i++)
            assert.ok(
              layout.blocks[i].top >= layout.blocks[i - 1].bottom,
              layout.id + " overlapping text blocks",
            );
          // Preserve the photograph and scrim, removing only the glyphs to sample the actual background.
          const shot = await card.screenshot({
            style:
              ".restaurant-card-copy > * {color: transparent !important; text-shadow: none !important;}",
          });
          const { data, info } = await sharp(shot)
            .removeAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });
          let brightest = 0;
          for (const line of layout.lines) {
            for (let y = Math.ceil(line.y); y < Math.floor(line.bottom); y++) {
              for (let x = Math.ceil(line.x); x < Math.floor(line.right); x++) {
                const i = (y * info.width + x) * info.channels;
                brightest = Math.max(
                  brightest,
                  0.2126 * channels[data[i]] +
                    0.7152 * channels[data[i + 1]] +
                    0.0722 * channels[data[i + 2]],
                );
              }
            }
          }
          const contrast = 1.05 / (brightest + 0.05);
          assert.ok(
            contrast >= 4.5,
            layout.id + " white-text contrast " + contrast,
          );
          results.push({
            engine,
            width,
            filter,
            id: layout.id,
            badgeGap: layout.gap,
            minimumContrast: contrast,
          });
        }
      }
    }
    await page
      .getByRole("button", { name: "All locations", exact: true })
      .click();
    for (const card of await grid.locator(":scope > button").all()) {
      await card.click();
      await page.locator('[data-audit-overlay="restaurant-details"]').waitFor();
      await page.keyboard.press("Escape");
      assert.ok(await card.evaluate((el) => el === document.activeElement));
    }
  } finally {
    await browser.close();
  }
}
await writeFile(out + "/results.json", JSON.stringify(results, null, 2));
console.log(
  results.length,
  "card layouts passed; lowest contrast",
  Math.min(...results.map((r) => r.minimumContrast)),
);
