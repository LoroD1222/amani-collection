// Lossless section clips from the same instant as the full page. Keep the
// actual viewport capture too, since a fixed bar appears once in a long frame.
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { launch, base } from "./browser.mjs";
import sharp from "sharp";
import pixelmatch from "pixelmatch";
const [label, profiles = "390,1440", count = "1", engine = "chromium"] =
  process.argv.slice(2);
if (!label || !/^[a-z0-9-]+$/i.test(label))
  throw Error("Specify a capture name");
const root = "reports/review/" + label;
const audit = JSON.parse(await readFile("qa/audit.config.json"));
const home = audit.cases[0];
const browser = await launch(engine);
const info = {
  base,
  commit: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  changed: execFileSync("git", ["status", "--porcelain"], {
    encoding: "utf8",
  }).trim(),
  engine,
  version: browser.version(),
  runs: [],
};
const hash = (b) => createHash("sha256").update(b).digest("hex");
const reference = async (id) =>
  sharp("qa/references/audit/" + id.replace(":", "-") + ".png")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
const mobile = [
  "118:1080",
  "120:1788",
  "120:1858",
  "121:1535",
  "122:1375",
  "122:1975",
  "123:1480",
  "123:1548",
  "124:1661",
  "124:1691",
  "125:1582",
  "125:1620",
  "125:1743",
  "130:2613",
];
const desktop = [
  home.figmaNode,
  ...home.sections.slice(0, 12).map((s) => s.figmaNode),
];
await mkdir(root, { recursive: false });
try {
  for (let n = 1; n <= Number(count); n++)
    for (let width of profiles.split(",").map(Number)) {
      const nodes = width === 390 ? mobile : width === 1440 ? desktop : [];
      const height =
        audit.viewports.find((p) => p.width === width)?.height || 390;
      const dir = root + "/" + width + "-" + n;
      await mkdir(dir);
      const ctx = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
      });
      await ctx.route("**/*", (route) =>
        ["GET", "HEAD", "OPTIONS"].includes(route.request().method())
          ? route.continue()
          : route.abort(),
      );
      const page = await ctx.newPage();
      const run = { n, width, height, errors: [], shots: [] };
      page.on("pageerror", (e) => run.errors.push(e.message));
      await page.goto(base, { waitUntil: "load", timeout: 60000 });
      await page.waitForLoadState("networkidle");
      // Wait for the mobile order and corresponding srcset selection after hydration.
      await page.waitForFunction(() =>
        document
          .querySelector(".tile:first-child")
          ?.classList.contains(innerWidth <= 700 ? "eserian" : "lamai"),
      );
      run.decode = await page.evaluate(async () => {
        await document.fonts.ready;
        const images = [...document.images];
        images.forEach((image) => (image.loading = "eager"));
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        const errors = [];
        await Promise.all(
          images.map(async (image) => {
            const src = image.currentSrc;
            try {
              await image.decode();
            } catch (e) {
              errors.push({
                previous: src,
                current: image.currentSrc,
                error: e.message,
              });
            }
          }),
        );
        return { count: images.length, errors };
      });
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(420);
      run.images = await page.evaluate(() =>
        [...document.images].map((i) => [
          i.dataset.photo || i.alt,
          i.currentSrc,
          i.naturalWidth,
          i.complete,
        ]),
      );
      for (const image of run.images)
        if (!image[2] || !image[3]) run.errors.push(image);
      const opts = { animations: "disabled", scale: "css", timeout: 60000 };
      const viewport = await page.screenshot({
        ...opts,
        path: dir + "/viewport.png",
      });
      run.viewportHash = hash(viewport);
      const bounds = () =>
        page.evaluate(() => ({
          width: innerWidth,
          dpr: devicePixelRatio,
          documentWidth: document.documentElement.scrollWidth,
          height: document.documentElement.scrollHeight,
          bounds: [
            ...document.querySelectorAll("[data-audit-section],.bottom-bar"),
          ]
            .filter((el) => el.getClientRects().length)
            .map((el) => {
              const box = el.getBoundingClientRect();
              return {
                name: el.dataset.auditSection || "bottom-bar",
                width: box.width,
                top: Math.round(box.top + scrollY),
                height:
                  Math.round(box.bottom + scrollY) -
                  Math.round(box.top + scrollY),
              };
            }),
        }));
      run.normal = await bounds();
      if (width <= 700)
        await page.setViewportSize({ width, height: run.normal.height });
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          ),
      );
      run.canvas = await bounds();
      if (
        run.normal.documentWidth !== width ||
        run.canvas.documentWidth !== width ||
        run.normal.height !== run.canvas.height
      )
        run.errors.push("Width or reflow");
      const bytes = await page.screenshot({
        ...opts,
        fullPage: true,
        path: dir + "/page.png",
      });
      await ctx.close();
      run.sha256 = hash(bytes);
      const pix = await sharp(bytes)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const sections = [
        { name: "page", top: 0, height: pix.info.height },
        ...run.canvas.bounds,
      ];
      for (let [i, { name, top, height: h }] of sections.entries()) {
        const node = nodes[i];
        const data = pix.data.subarray(top * width * 4, (top + h) * width * 4);
        const shot = { name, node, top, height: h, sha256: hash(data) };
        run.shots.push(shot);
        if (i && n === 1)
          await sharp(data, { raw: { width, height: h, channels: 4 } })
            .png({ compressionLevel: 1 })
            .toFile(dir + "/" + name + ".png");
        if (!node || n > 1) continue;
        const ref = await reference(node);
        if (ref.info.width !== width || ref.info.height !== h)
          shot.expected = [ref.info.width, ref.info.height];
        const rows = Math.min(ref.info.height, h);
        const size = rows * width * 4;
        shot.diff = +(
          (100 *
            pixelmatch(
              ref.data.subarray(0, size),
              data.subarray(0, size),
              null,
              width,
              rows,
              { threshold: audit.pixelThreshold },
            )) /
          (rows * width)
        ).toFixed(3);
      }
      info.runs.push(run);
      await writeFile(root + "/log.json", JSON.stringify(info, null, 2));
      console.log(
        width,
        n,
        run.normal.height,
        run.sha256.slice(0, 12),
        run.errors,
        run.shots
          .map(
            (s) =>
              s.name +
              " " +
              s.height +
              (s.expected ? "!" : "") +
              " " +
              (s.diff ?? ""),
          )
          .join(" | "),
      );
    }
} finally {
  await browser.close();
}
