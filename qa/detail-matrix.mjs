import { launch, base } from "./browser.mjs";
import { inspectRows } from "./inventory.mjs";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createHash } from "node:crypto";
const root = process.env.QA_DIR || "reports/pages/verified",
  engine = process.argv[2] || "chromium";
const commit = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
const config = JSON.parse(fs.readFileSync("qa/audit.config.json"));
const pages = config.cases.filter((c) => c.detail && c.capturePage !== false);
const snapshot = {},
  rows = [];
const repeat = process.argv.includes("--repeat");
const hash = (b) => createHash("sha256").update(b).digest("hex");
const scopes = [
  1440, 390, 360, 430, 768, 1024, 1280, 1920, 844, 720, 320, 699, 700, 701, 899,
  900, 901, 959, 960, 961, 1099, 1100, 1101, 1199, 1200, 1201,
];
const queue = (repeat ? [1440, 390] : scopes).map((width) => ({
  width,
  height:
    width === 1440
      ? 900
      : width === 720
        ? 450
        : config.viewports.find((v) => v.width === width)?.height || 820,
}));
const browser = await launch(engine);
const folder = root + "/" + engine;
fs.mkdirSync(folder, { recursive: true });
async function worker() {
  while (queue.length) {
    const viewport = queue.shift(),
      { width } = viewport;
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      serviceWorkers: "block",
      hasTouch: width <= 430,
    });
    const p = await context.newPage();
    p.setDefaultTimeout(35000);
    await context.route("**/*", (r) =>
      r.request().method() === "GET" &&
      new URL(r.request().url()).origin === new URL(base).origin
        ? r.continue()
        : r.abort(),
    );
    const capture =
      repeat ||
      width === 1440 ||
      width === 390 ||
      config.viewports.some((x) => x.width === width) ||
      width === 720;
    const part = folder + "/" + width;
    fs.mkdirSync(part, { recursive: true });
    for (const spec of pages) {
      const dest = part + "/" + spec.id;
      const row = {
        engine,
        commit,
        base,
        ...viewport,
        id: spec.id,
        node: spec.figmaNode,
        route: spec.route,
        failures: [],
      };
      const err = (e) => row.failures.push(e.message);
      p.on("pageerror", err);
      try {
        const response = await p.goto(base + spec.route, {
          waitUntil: "load",
          timeout: 55000,
        });
        row.status = response?.status();
        if (row.status !== spec.expectedStatus)
          row.failures.push("HTTP " + row.status);
        await p.mouse.move(1, 1);
        await p.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            [...document.images].map((n) => {
              n.loading = "eager";
              return n.decode().catch(() => {});
            }),
          );
          await new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          );
        });
        const inspect = () =>
          p.evaluate(() => ({
            width: innerWidth,
            height: innerHeight,
            dpr: devicePixelRatio,
            scrollWidth: document.documentElement.scrollWidth,
            scrollHeight: document.documentElement.scrollHeight,
            broken: [...document.images]
              .filter(
                (n) =>
                  n.offsetWidth && (!n.naturalWidth || !n.hasAttribute("alt")),
              )
              .map((n) => n.src),
            small: [
              ...document.querySelectorAll("a,button,summary,input,textarea"),
            ]
              .filter(
                (n) =>
                  n.offsetWidth &&
                  n.offsetHeight < 24 &&
                  !n.matches(".skip") &&
                  getComputedStyle(n).display !== "inline",
              )
              .map((n) => n.innerText.slice(0, 32)),
            sections: [
              ...document.querySelectorAll("[data-audit-section]"),
            ].map((n) => {
              const b = n.getBoundingClientRect();
              return [
                n.dataset.auditSection,
                Math.round(b.y + scrollY),
                Math.round(b.bottom + scrollY),
                Math.round(b.width),
              ];
            }),
            clipped: [...document.querySelectorAll("h1,h2,h3,p,summary,button")]
              .filter(
                (n) =>
                  n.offsetWidth &&
                  n.scrollWidth > n.clientWidth + 3 &&
                  !n.closest(".route-window") &&
                  !n.matches(".skip"),
              )
              .map((n) => n.textContent.slice(0, 30)),
          }));
        const info = await inspect();
        Object.assign(row, { observed: info });
        if (
          info.width !== width ||
          info.dpr !== 1 ||
          info.scrollWidth > width + 1 ||
          info.broken.length ||
          info.clipped.length
        )
          row.failures.push("layout or media");
        if (capture) {
          const shots = [];
          for (let i = 0; i < (repeat ? 10 : 1); i++) {
            const bytes = await p.screenshot({
              animations: "disabled",
              caret: "hide",
              fullPage: true,
              timeout: 90000,
            });
            const digest = hash(bytes);
            if (!repeat) fs.writeFileSync(dest + ".png", bytes);
            else if (i === 0 || digest !== shots[0])
              fs.writeFileSync(dest + "-repeat" + (i + 1) + ".png", bytes);
            shots.push(digest);
          }
          row.hashes = shots;
          if (new Set(shots).size !== 1) row.failures.push("unstable repeat");
          const again = await inspect();
          if (JSON.stringify(info.sections) !== JSON.stringify(again.sections))
            row.failures.push("geometry changed");
          if (!repeat && [1440, 390].includes(width)) {
            for (const s of spec.sections) {
              const element = p.locator(s.selector);
              if ((await element.count()) !== 1)
                throw Error("Missing " + s.selector);
              if (engine === "chromium")
                snapshot[spec.id + "/" + width + "/" + s.id] =
                  await inspectRows(element);
            }
            if (spec.id === "eserian-ngorongoro") {
              for (const variant of config.cases.filter(
                (v) => v.detail && !v.detailState && v.capturePage === false,
              )) {
                const button = p.locator(variant.steps[0].selector);
                await button.press("Enter");
                const s = variant.sections[0],
                  control = p.locator(s.selector);
                await control.waitFor();
                await control.evaluate(async (n) => {
                  await Promise.all(
                    [...n.querySelectorAll("img")].map((i) => i.decode()),
                  );
                  n.scrollIntoView({ block: "center", behavior: "instant" });
                });
                if (engine === "chromium")
                  snapshot[variant.id + "/" + width + "/" + s.id] =
                    await inspectRows(control);
                const box = await control.boundingBox();
                if (width === 1440) {
                  const top = await p.evaluate(() => scrollY);
                  await p.screenshot({
                    animations: "disabled",
                    fullPage: true,
                    clip: {
                      x: Math.round(box.x),
                      y: Math.round(top + box.y),
                      width: Math.round(box.width),
                      height: Math.round(box.height),
                    },
                    path: part + "/" + variant.id + ".png",
                  });
                } else
                  await control.screenshot({
                    animations: "disabled",
                    path: part + "/" + variant.id + ".png",
                  });
              }
            }
          }
        }
      } catch (e) {
        err(e);
      }
      p.off("pageerror", err);
      rows.push(row);
      if (row.failures.length)
        console.log(
          engine,
          width,
          spec.id,
          row.failures.slice(0, 2),
          row.observed?.clipped,
          row.observed?.scrollWidth,
        );
      fs.writeFileSync(
        folder + (repeat ? "/repetitions.json" : "/matrix.json"),
        JSON.stringify(rows, null, 2),
      );
    }
    await context.close();
    console.log(engine, width, "done");
  }
}
try {
  await Promise.all(Array.from({ length: repeat ? 2 : 3 }, worker));
} finally {
  await browser.close();
}
if (!repeat && engine === "chromium")
  fs.writeFileSync(folder + "/observations.json", JSON.stringify(snapshot));
console.log(
  rows.length,
  "samples",
  rows.filter((r) => r.failures.length).length,
  "flagged",
);
