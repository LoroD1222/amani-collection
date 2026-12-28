import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import pixelmatch from "pixelmatch";
import assert from "node:assert/strict";
import { base, launch } from "./browser.mjs";
import positions from "../components/rebuild/dish-positions.json" with { type: "json" };
const out = process.env.QA_DIR || "reports/rebuild/verification/dishes";
const results = [];
const revision = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
for (const engine of ["chromium", "webkit"]) {
  const b = await launch(engine);
  try {
    for (const width of [1440, 390, 1146]) {
      const p = await b.newPage({
        viewport: {
          width,
          height: width === 390 ? 844 : width === 1146 ? 1074 : 900,
        },
        reducedMotion: "reduce",
      });
      const folder = out + "/" + engine + "-" + width;
      await mkdir(folder, { recursive: true });
      await p.goto(base + "/restaurants");
      const root = p.locator(".dish-show");
      await root.scrollIntoViewIfNeeded();
      await p.evaluate(() => document.fonts.ready);
      await root
        .locator("img")
        .evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
      for (let j = 0; j < positions.length; j++) {
        const btn = root.locator(".dish-picks button").nth(j);
        await btn.click();
        assert.equal(await btn.getAttribute("aria-pressed"), "true");
        const id = positions[j][width === 390 ? "mobile" : "desktop"],
          name = id.replace(":", "-");
        const clip = await root.evaluate((el) => {
          const r = el.getBoundingClientRect();
          const top = r.top + scrollY;
          return {
            x: Math.round(r.left),
            y: Math.round(top),
            width: Math.round(r.width),
            height: Math.round(top + r.height) - Math.round(top),
          };
        });
        const src = await p.screenshot({
          fullPage: true,
          clip,
          path: folder + "/" + name + ".png",
        });
        const item = {
          engine,
          width,
          figma: id,
          state: await btn.innerText(),
          capture: engine + "-" + width + "/" + name + ".png",
        };
        results.push(item);
        if (width === 1146) {
          item.status = "annotated viewport, no native export";
          continue;
        }
        const file =
          (process.env.DISH_REFERENCE_DIR || out + "/references") +
          "/" +
          name +
          ".png";
        const native = await sharp(file).metadata(),
          site = await sharp(src).metadata();
        const w = Math.max(native.width, site.width),
          h = Math.max(native.height, site.height);
        const aligned = async (s) =>
          sharp({
            create: { width: w, height: h, channels: 4, background: "white" },
          })
            .composite([{ input: s, left: 0, top: 0 }])
            .raw()
            .toBuffer();
        const a = await aligned(file),
          z = await aligned(src),
          diff = Buffer.alloc(w * h * 4);
        item.pixelRatio =
          pixelmatch(a, z, diff, w, h, { threshold: 0.1 }) / (w * h);
        item.sourceSize = [native.width, native.height];
        item.actualSize = [site.width, site.height];
        item.status =
          native.width === site.width &&
          native.height === site.height &&
          item.pixelRatio <= 0.01
            ? "match"
            : "diff";
        const aa = await sharp(a, { raw: { width: w, height: h, channels: 4 } })
            .png()
            .toBuffer(),
          zz = await sharp(z, { raw: { width: w, height: h, channels: 4 } })
            .png()
            .toBuffer();
        await sharp({
          create: { width: 2 * w, height: h, channels: 4, background: "white" },
        })
          .composite([
            { input: aa, left: 0, top: 0 },
            { input: zz, left: w, top: 0 },
          ])
          .png()
          .toFile(folder + "/" + name + ".pair.png");
        await sharp(diff, { raw: { width: w, height: h, channels: 4 } })
          .png()
          .toFile(folder + "/" + name + ".diff.png");
      }
      await p.close();
      await writeFile(
        out + "/report.json",
        JSON.stringify({ revision, results }, null, 2),
      );
    }
  } finally {
    await b.close();
  }
}
