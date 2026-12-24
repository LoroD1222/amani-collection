import { launch, base } from "./browser.mjs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import sharp from "sharp";
const root = process.env.QA_DIR || "reports/site/stability";
fs.mkdirSync(root, { recursive: true });
const b = await launch("webkit");
const log = {
  base,
  commit: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  runs: [],
};
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 1097 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  await p.goto(base, { waitUntil: "networkidle", timeout: 50000 });
  await p.mouse.move(1, 1);
  async function settled(visibleOnly) {
    await p.evaluate(async (visibleOnly) => {
      await document.fonts.ready;
      const images = Array.from(document.images).filter(
        (n) => !visibleOnly || n.closest(".tile"),
      );
      await Promise.all(
        images.map((n) => {
          if (!visibleOnly) n.loading = "eager";
          return n.decode();
        }),
      );
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      );
    }, visibleOnly);
  }
  async function capture(name, fullPage) {
    const runs = {
      name,
      fullPage,
      viewport: p.viewportSize(),
      hashes: [],
      colours: [],
    };
    log.runs.push(runs);
    const bounds = await p.locator(".tile").evaluateAll((ns) =>
      ns.map((n) => {
        const r = n.getBoundingClientRect();
        return [
          Math.round(r.left + r.width / 2),
          Math.round(r.top + r.height * 0.36 + scrollY),
        ];
      }),
    );
    const offset = fullPage ? 0 : await p.evaluate(() => scrollY);
    for (let i = 0; i < 10; i++) {
      const bytes = await p.screenshot({
        fullPage,
        animations: "disabled",
        caret: "hide",
        timeout: 60000,
      });
      const h = hash(bytes);
      if (!runs.hashes.includes(h))
        fs.writeFileSync(root + "/" + name + "-" + (i + 1) + ".png", bytes);
      runs.hashes.push(h);
      const { data, info } = await sharp(bytes)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      runs.colours.push(
        bounds
          .filter(([, y]) => y >= offset && y - offset < info.height)
          .map(([x, y]) => {
            const idx = ((y - offset) * info.width + x) * 3;
            return data.subarray(idx, idx + 3).toString("hex");
          }),
      );
    }
    console.log(
      name,
      new Set(runs.hashes).size,
      JSON.stringify(runs.colours[0]),
    );
    fs.writeFileSync(root + "/results.json", JSON.stringify(log, null, 2));
  }
  for (let i of [0, 2, 4]) {
    await p
      .locator(".tile")
      .nth(i)
      .evaluate((n) =>
        n.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    await settled(true);
    await capture("stays-row-" + (i / 2 + 1), false);
  }
  await p.evaluate(() => window.scrollTo(0, 0));
  await settled(false);
  await capture("standard", true);
  await p.setViewportSize({ width: 1440, height: 14101 });
  await settled(false);
  await capture("frame", true);
} finally {
  await b.close();
}
