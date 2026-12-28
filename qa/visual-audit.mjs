import sharp from "sharp";
import { Worker } from "node:worker_threads";
import { storeCapture } from "./repeat-evidence.mjs";
import { createHash } from "node:crypto";
import { inspectRows, compareRows } from "./inventory.mjs";
import { createRequire } from "node:module";
import { link, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const inventorySelector = [
  "h1,h2,h3,h4,h5,h6,p,label,summary,li,figcaption,blockquote,legend",
  'a,button,input:not([type="hidden"]),select,textarea,[role="button"],[role="tab"]',
  "[data-audit-text],small,strong,b,output,img,.headline,.activity-name,.intro,.time,.day-number,.tile-top span,.place div>p",
].join(",");

function id(value) {
  if (typeof value !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value)) {
    throw new Error(
      `Expected a short alphanumeric ID, got ${JSON.stringify(value)}`,
    );
  }
  return value;
}

function boundedNumber(value, min, max, label) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${label} must be between ${min} and ${max}`);
  }
  return value;
}

function localRoute(base, route) {
  if (
    typeof route !== "string" ||
    !route.startsWith("/") ||
    route.startsWith("//")
  ) {
    throw new Error("Routes must be paths on the audit origin");
  }
  const url = new URL(route, base);
  if (url.origin !== base.origin)
    throw new Error("Route points outside the audit origin");
  return url;
}

function cleanText(value) {
  return String(value).replace(/\s+/g, " ").trim();
}

function markdown(value) {
  return String(value ?? "")
    .replaceAll("|", "\\|")
    .replace(/\s+/g, " ");
}

async function preciselyOne(locator, label) {
  const count = await locator.count();
  if (count !== 1)
    throw new Error(`${label} matched ${count} elements; expected one`);
  return locator;
}

async function perform(page, step) {
  const target = await preciselyOne(page.locator(step.selector), step.selector);
  if (
    step.action === "click" &&
    !(await target.evaluate((el) => el.closest("dialog,.bottom-bar") !== null))
  ) {
    await target.evaluate((el) =>
      el.scrollIntoView({
        block: "center",
        inline: "center",
        behavior: "instant",
      }),
    );
  }
  switch (step.action) {
    case "click":
      await target.click();
      break;
    case "hover":
      await target.hover();
      break;
    case "focus":
      await target.focus();
      break;
    case "press":
      await target.press(step.key);
      break;
    case "fill":
      await target.fill(step.value);
      break;
    case "select":
      await target.selectOption(step.value);
      break;
    default:
      throw new Error(`Unsupported action ${step.action}`);
  }
  if (step.waitFor)
    await page.locator(step.waitFor).waitFor({ state: "visible" });
}

async function checkElements(scope, checks, width, origin, tolerance) {
  const failures = [];
  const mapped = [];
  for (const check of checks ?? []) {
    if (check.widths && !check.widths.includes(width)) continue;
    const expected = { ...check, ...check.at?.[width] };
    const label = expected.node
      ? `${expected.selector} [Figma ${expected.node}]`
      : expected.selector;
    try {
      const locator = scope.locator(expected.selector);
      if (expected.visible === false && !(await locator.count())) continue;
      const target = await preciselyOne(locator, label);
      if (expected.visible === false) {
        if (await target.isVisible())
          failures.push(`${label} should be hidden`);
        continue;
      }
      if (!(await target.isVisible())) {
        failures.push(`${label} is hidden`);
        continue;
      }
      const actual = await target.evaluate(
        (element, keys) => ({
          text: element.innerText ?? element.textContent,
          attributes: Object.fromEntries(
            keys.attrs.map((key) => [key, element.getAttribute(key)]),
          ),
          styles: Object.fromEntries(
            keys.styles.map((key) => [
              key,
              getComputedStyle(element).getPropertyValue(key),
            ]),
          ),
          focused: document.activeElement === element,
        }),
        {
          attrs: Object.keys(expected.attributes ?? {}),
          styles: Object.keys(expected.styles ?? {}),
        },
      );
      if (
        expected.text !== undefined &&
        cleanText(actual.text) !== cleanText(expected.text)
      ) {
        failures.push(
          `${label} text expected ${JSON.stringify(expected.text)}, got ${JSON.stringify(cleanText(actual.text))}`,
        );
      }
      for (const [group, actualValues] of [
        ["attributes", actual.attributes],
        ["styles", actual.styles],
      ]) {
        for (const [key, value] of Object.entries(expected[group] ?? {})) {
          if (actualValues[key] !== value)
            failures.push(
              `${label} ${key} expected ${value}, got ${actualValues[key]}`,
            );
        }
      }
      if (expected.focused !== undefined && actual.focused !== expected.focused)
        failures.push(`${label} focus state differs`);
      if (expected.box) {
        const box = await target.boundingBox();
        const base = origin ? await origin.boundingBox() : { x: 0, y: 0 };
        if (!box || !base) throw new Error("Could not measure the element");
        for (const [key, value] of Object.entries(expected.box)) {
          if (!["x", "y", "width", "height"].includes(key))
            throw new Error(`Unknown box property ${key}`);
          const measured =
            key === "x" || key === "y" ? box[key] - base[key] : box[key];
          if (Math.abs(measured - value) > tolerance)
            failures.push(
              `${label} ${key} expected ${value}px, got ${measured.toFixed(2)}px`,
            );
        }
      }
      mapped.push(expected.selector);
    } catch (error) {
      failures.push(error.message);
    }
  }
  return { failures, mapped };
}

async function inspectCoverage(section, mapped, ignored) {
  return section.evaluate(
    (root, args) => {
      const checked = new Set(
        args.mapped.flatMap((selector) => [...root.querySelectorAll(selector)]),
      );
      const exempt = new Set(
        args.ignored.flatMap(({ selector }) => [
          ...root.querySelectorAll(selector),
        ]),
      );
      return [...root.querySelectorAll(args.inventorySelector)]
        .filter(
          (element) =>
            element.getClientRects().length &&
            getComputedStyle(element).visibility !== "hidden",
        )
        .filter((element) => !checked.has(element) && !exempt.has(element))
        .map(
          (element) =>
            `${element.localName} ${element.getAttribute("aria-label") ?? (element.innerText ?? "").trim().slice(0, 80)}`,
        );
    },
    { mapped, ignored, inventorySelector },
  );
}

async function settle(page) {
  await page.locator('img[loading="lazy"]').evaluateAll((images) => {
    for (const image of images) image.loading = "eager";
  });
  await page.evaluate(async () => {
    const assets = [
      document.fonts.ready,
      ...[...document.images].map((image) => image.decode().catch(() => {})),
    ];
    let timer;
    try {
      await Promise.race([
        Promise.all(assets),
        new Promise((resolve) => {
          timer = setTimeout(resolve, 5000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  });
}

function makeCanvas(PNG, width, height) {
  const canvas = new PNG({ width, height });
  canvas.data.fill(255);
  return canvas;
}

export function screenshotComparator(PNG, pixelmatch, config, configDir) {
  return async function compare(candidate, referencePath, destination, frame) {
    const reference = resolve(configDir, referencePath);
    const source = await readFile(reference);
    if (
      frame.sha256 &&
      createHash("sha256").update(source).digest("hex") !== frame.sha256
    )
      throw new Error("Reference changed since export");
    const original = PNG.sync.read(
      frame.bounds
        ? await sharp(source)
            .extract({
              left: frame.bounds[0],
              top: frame.bounds[1],
              width: frame.bounds[2],
              height: frame.bounds[3],
            })
            .png()
            .toBuffer()
        : source,
    );
    const width = Math.max(candidate.width, original.width);
    const height = Math.max(candidate.height, original.height);
    if (width * height > 26_000_000)
      throw new Error(
        "Reference is too large for a single diff; split it into sections",
      );
    const sameSize =
      candidate.width === original.width &&
      candidate.height === original.height;
    const align = (source) => {
      if (source.width === width && source.height === height) return source;
      const padded = makeCanvas(PNG, width, height);
      PNG.bitblt(source, padded, 0, 0, source.width, source.height, 0, 0);
      return padded;
    };
    const expected = align(original);
    const received = align(candidate);
    const diff = new PNG({ width, height });
    const pixels = pixelmatch(
      expected.data,
      received.data,
      diff.data,
      width,
      height,
      {
        threshold: config.pixelThreshold,
      },
    );
    const ratio = pixels / (width * height);
    await sharp(diff.data, { raw: { width, height, channels: 4 } })
      .png({ compressionLevel: 2 })
      .toFile(`${destination}.diff.png`);
    const sideBySide = true;
    if (sideBySide) {
      const raw = { width, height, channels: 4 };
      await sharp({ create: { ...raw, width: width * 2, background: "white" } })
        .composite([
          { input: expected.data, raw, left: 0, top: 0 },
          { input: received.data, raw, left: width, top: 0 },
        ])
        .png({ compressionLevel: 2 })
        .toFile(destination + ".pair.png");
    }
    return {
      reference,
      ratio,
      sameSize,
      sideBySide,
      expectedSize: `${original.width}×${original.height}`,
      actualSize: `${candidate.width}×${candidate.height}`,
      status: sameSize && ratio <= config.maxDiffRatio ? "match" : "diff",
    };
  };
}

const comparisonCache = new Map();
async function capture(locator, options, folder, key, spec, width, compare) {
  const { gitRevision, ...screenshotOptions } = options;
  const destination = resolve(folder, id(key));
  const path = destination + ".png";
  let bytes;
  // Snap measured edges once. Locator screenshots otherwise round both edges outwards.
  if (
    spec.snapBounds ||
    spec.extendBottom ||
    (key === "footer" && width <= 700)
  ) {
    const box = await locator.boundingBox();
    const page = locator.page();
    const top = await page.evaluate(() => scrollY);
    const adjacent =
      spec.includeAdjacent && spec.references?.[width]
        ? await page.locator(spec.includeAdjacent).boundingBox()
        : null;
    const bottom = adjacent ? adjacent.y + adjacent.height : box.y + box.height;
    bytes = await page.screenshot({
      ...screenshotOptions,
      fullPage: true,
      clip: {
        x: Math.round(box.x),
        y: Math.round(top + box.y),
        width: Math.round(box.width),
        height:
          Math.round(top + bottom) -
          Math.round(top + box.y) +
          (spec.extendBottom || 0),
      },
    });
  } else bytes = await locator.screenshot(screenshotOptions);
  const hash = await storeCapture(path, bytes);
  const frame = spec.references?.[width];
  const record = {
    name: key,
    sha256: hash,
    candidate: `${destination}.png`,
    figmaNode: frame?.node ?? spec.figmaNode,
    gitRevision,
  };
  if (!frame) {
    return {
      ...record,
      status: spec.requiredReferenceWidths?.includes(width)
        ? "missing required reference"
        : "responsive or state QA only",
    };
  }
  if (!frame.file || !frame.node || !frame.revision)
    return { ...record, status: "invalid reference metadata" };
  try {
    const cacheKey = JSON.stringify([hash, frame]);
    let cached = comparisonCache.get(cacheKey);
    if (cached) {
      const result = await cached.result;
      await link(cached.path + ".diff.png", destination + ".diff.png");
      if (result.sideBySide)
        await link(cached.path + ".pair.png", destination + ".pair.png");
    } else {
      cached = {
        path: destination,
        result: compare(destination, frame),
      };
      comparisonCache.set(cacheKey, cached);
    }
    return {
      ...record,
      figmaRevision: frame.revision,
      ...(await cached.result),
    };
  } catch (error) {
    return {
      ...record,
      status: "reference or diff failed",
      detail: error.message,
    };
  }
}

async function auditCase(
  browser,
  base,
  spec,
  viewport,
  config,
  folder,
  compare,
  gitRevision,
) {
  const result = {
    id: spec.id,
    capturedAt: new Date().toISOString(),
    width: viewport.width,
    height: viewport.height,
    captures: [],
    failures: [],
  };
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  try {
    // Browser QA uses synthetic form responses so repeated runs cannot create leads.
    await context.route("**/*", async (route) => {
      const request = route.request();
      if (["GET", "HEAD", "OPTIONS"].includes(request.method()))
        return route.continue();
      const url = new URL(request.url());
      const mock =
        url.origin === base.origin &&
        spec.mockWrites?.find(
          (item) =>
            item.path === url.pathname && item.method === request.method(),
        );
      if (mock?.pending) {
        await new Promise((done) =>
          route.request().frame().page().once("close", done),
        );
        return;
      }
      if (mock) return route.fulfill({ status: mock.status, json: mock.json });
      return route.abort();
    });
    await mkdir(folder, { recursive: true });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on("pageerror", (error) =>
      result.failures.push(`Uncaught page error (${error.name})`),
    );
    const response = await page.goto(localRoute(base, spec.route).href, {
      waitUntil: "domcontentloaded",
      timeout: 20000,
    });
    result.http = response?.status();
    if (response?.status() !== (spec.expectedStatus ?? 200))
      throw new Error(`Page returned HTTP ${result.http ?? "unknown"}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("load");
    await page.evaluate(() => new Promise(requestAnimationFrame));
    for (const step of spec.steps ?? []) await perform(page, step);
    if (spec.expectedPath)
      await page.waitForURL(localRoute(base, spec.expectedPath).href);
    const observed = new URL(page.url());
    if (observed.origin !== base.origin)
      throw new Error("An interaction navigated off the audit origin");
    await settle(page);
    if (!spec.steps?.some((step) => step.action === "hover"))
      await page.mouse.move(1, 1);
    result.viewport = await page.evaluate(() => ({
      width: innerWidth,
      height: innerHeight,
      dpr: devicePixelRatio,
      scrollHeight: document.documentElement.scrollHeight,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    if (result.viewport.width !== viewport.width || result.viewport.dpr !== 1)
      result.failures.push("Wrong viewport or scale");
    if (
      (spec.frameHeights?.[viewport.width] ||
        (!spec.detail && !spec.expectedPath && viewport.width <= 700)) &&
      !(await page.locator("dialog[open]").count()) &&
      !["sticky", "menu-closed"].includes(spec.id)
    ) {
      if (!config.record)
        await page.screenshot({
          path: resolve(folder, "viewport.png"),
          animations: "disabled",
          timeout: 60000,
        });
      await page.setViewportSize({
        width: viewport.width,
        height:
          spec.frameHeights?.[viewport.width] ?? result.viewport.scrollHeight,
      });
      await page.evaluate(() => scrollTo(0, 0));
      await page.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          ),
      );
      if (
        (await page.evaluate(() => document.documentElement.scrollHeight)) !==
        result.viewport.scrollHeight
      )
        result.failures.push("Frame height changed on full capture");
    }
    result.captureViewport = page.viewportSize();
    if (!config.record && spec.detail) {
      const bytes = await page.screenshot({
        animations: "disabled",
        caret: "hide",
        scale: "css",
      });
      await storeCapture(resolve(folder, "viewport.png"), bytes);
    }
    result.snapshots = {};
    result.computedDifferences = [];
    const health = await page.evaluate(() => ({
      x:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
      badImages: [...document.images].filter(
        (image) => image.getClientRects().length && !image.naturalWidth,
      ).length,
      noAlt: [...document.images].filter(
        (image) => image.getClientRects().length && !image.hasAttribute("alt"),
      ).length,
    }));
    if (health.x > 1)
      result.failures.push(`Horizontal page overflow by ${health.x}px`);
    if (health.badImages)
      result.failures.push(`${health.badImages} visible images did not load`);
    if (health.noAlt)
      result.failures.push(
        `${health.noAlt} visible images are missing alt attributes`,
      );
    result.failures.push(
      ...(
        await checkElements(
          page,
          spec.expect,
          viewport.width,
          null,
          config.boxTolerance,
        )
      ).failures,
    );
    const screenshot = {
      animations: "disabled",
      caret: "hide",
      scale: "css",
      timeout: 60000,
      gitRevision,
    };
    await mkdir(folder, { recursive: true });
    try {
      if (!config.record && spec.capturePage !== false)
        result.captures.push(
          await capture(
            page,
            { ...screenshot, fullPage: true },
            folder,
            "page",
            spec,
            viewport.width,
            compare,
          ),
        );
    } catch (error) {
      result.failures.push(`Full-page screenshot · ${error.message}`);
    }
    for (const section of spec.sections ?? []) {
      try {
        if (section.widths && !section.widths.includes(viewport.width))
          continue;
        const root = await preciselyOne(
          page.locator(section.selector),
          section.selector,
        );
        if (!(await page.locator("dialog[open]").count()))
          await root.evaluate((el) =>
            el.scrollIntoView({
              block: "center",
              inline: "nearest",
              behavior: "instant",
            }),
          );
        const snapKey = spec.id + "/" + viewport.width + "/" + section.id;
        const rows = await inspectRows(root);
        result.snapshots[snapKey] = rows;
        if (config.snapshots && !config.record) {
          const expected = config.database.entries[snapKey];
          if (!expected) result.failures.push("No inventory for " + snapKey);
          else {
            const checked = compareRows(
              expected,
              rows,
              config.database,
              config.engine,
              config.boxTolerance,
            );
            result.failures.push(
              ...checked.failures.map((text) => section.id + " · " + text),
            );
            result.computedDifferences.push(...checked.differences);
          }
        }
        if (config.record) continue;
        if (!spec.detail && section.id === "footer" && viewport.width <= 700) {
          // The standalone Figma footer has 84px of safe area underneath a separate fixed layer.
          // Extend the canvas by that amount for this clip only. The page and viewport retain the bar.
          await page.setViewportSize({
            width: viewport.width,
            height: result.viewport.scrollHeight + 84,
          });
        }
        const { failures, mapped } = await checkElements(
          root,
          section.elements,
          viewport.width,
          root,
          config.boxTolerance,
        );
        result.failures.push(
          ...failures.map((failure) => `${section.id} · ${failure}`),
        );
        if (spec.requireInventory) {
          const ignored = section.ignore ?? [];
          if (ignored.some((entry) => !entry.reason))
            throw new Error("Every inventory exclusion needs a reason");
          const unmapped = await inspectCoverage(root, mapped, ignored);
          result.failures.push(
            ...unmapped.map((item) => `${section.id} · unmapped ${item}`),
          );
        }
        result.captures.push(
          await capture(
            root,
            screenshot,
            folder,
            section.id,
            section,
            viewport.width,
            compare,
          ),
        );
      } catch (error) {
        result.failures.push(`${section.id} · ${error.message}`);
      }
    }
  } catch (error) {
    result.failures.push(error.message);
  } finally {
    await context.close();
  }
  for (const shot of result.captures) {
    if (!["match", "responsive or state QA only"].includes(shot.status))
      result.failures.push(`${shot.name} · ${shot.status}`);
  }
  return result;
}

async function main() {
  const { values } = parseArgs({
    options: {
      base: { type: "string" },
      config: { type: "string", default: "audit.config.json" },
      runs: { type: "string", default: "1" },
      round: { type: "string", default: "1" },
      case: { type: "string" },
      width: { type: "string" },
      out: { type: "string" },
      commit: { type: "string" },
      help: { type: "boolean" },
      engine: { type: "string", default: "chromium" },
      record: { type: "boolean" },
      jobs: { type: "string", default: "2" },
    },
  });
  if (values.help || !values.base) {
    console.log(
      "node visual-audit.mjs --base http://localhost:3000 [--config audit.config.json] [--runs 10] [--round 1] [--case home] [--width 1440] [--out qa/results/run] [--commit SHA]",
    );
    if (!values.help) process.exitCode = 1;
    return;
  }
  const base = new URL(values.base);
  if (
    !["http:", "https:"].includes(base.protocol) ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    base.pathname !== "/"
  ) {
    throw new Error(
      "--base must be an HTTP(S) origin without credentials, path, query or fragment",
    );
  }
  const configPath = resolve(values.config);
  const config = JSON.parse(await readFile(configPath, "utf8"));
  config.engine = values.engine;
  config.record = values.record;
  if (!["chromium", "webkit"].includes(config.engine))
    throw new Error("Unsupported browser engine");
  if (config.snapshots && !config.record)
    config.database = JSON.parse(
      await readFile(resolve(dirname(configPath), config.snapshots), "utf8"),
    );
  config.pixelThreshold = boundedNumber(
    config.pixelThreshold ?? 0.1,
    0,
    1,
    "pixelThreshold",
  );
  config.maxDiffRatio = boundedNumber(
    config.maxDiffRatio ?? 0.01,
    0,
    1,
    "maxDiffRatio",
  );
  config.boxTolerance = boundedNumber(
    config.boxTolerance ?? 2,
    0,
    100,
    "boxTolerance",
  );
  const runs = boundedNumber(Number(values.runs), 1, 15, "--runs");
  const firstRound = boundedNumber(Number(values.round), 1, 15, "--round");
  if (
    !Number.isInteger(runs) ||
    !Number.isInteger(firstRound) ||
    firstRound + runs > 16
  )
    throw new Error("Use whole round numbers from 1 to 15");
  const cases = config.cases.filter(
    (spec) => !values.case || spec.id === values.case,
  );
  const widths = config.viewports.filter(
    (viewport) => !values.width || viewport.width === Number(values.width),
  );
  const work = cases.flatMap((spec) =>
    widths
      .filter(
        (viewport) => !spec.widths || spec.widths.includes(viewport.width),
      )
      .map((viewport) => ({
        spec,
        viewport: {
          ...viewport,
          height: spec.viewportHeights?.[viewport.width] ?? viewport.height,
        },
      })),
  );
  if (!work.length) throw new Error("No cases match the selected widths");
  if (new Set(cases.map((spec) => id(spec.id))).size !== cases.length)
    throw new Error("Case IDs must be unique");
  for (const spec of cases) {
    const names = (spec.sections ?? []).map((section) => id(section.id));
    if (names.includes("page") || new Set(names).size !== names.length)
      throw new Error(`${spec.id} needs unique section IDs other than page`);
  }
  if (new Set(widths.map((viewport) => viewport.width)).size !== widths.length)
    throw new Error("Viewport widths must be unique");

  const require = createRequire(import.meta.url);
  const engine = require("playwright")[config.engine];
  const compare = (destination, frame) =>
    new Promise((accept, reject) => {
      const worker = new Worker(
        new URL("./compare-screenshot.mjs", import.meta.url),
        {
          workerData: {
            destination,
            frame,
            configDir: dirname(configPath),
            pixelThreshold: config.pixelThreshold,
            maxDiffRatio: config.maxDiffRatio,
          },
        },
      );
      worker.once("message", accept);
      worker.once("error", reject);
      worker.once("exit", (code) => {
        if (code !== 0)
          reject(new Error("Screenshot comparison exited with code " + code));
      });
    });
  const out = resolve(
    values.out ??
      `qa/results/${new Date().toISOString().replace(/[:.]/g, "-")}`,
  );
  await mkdir(dirname(out), { recursive: true });
  await mkdir(out); // Preserve existing evidence if the requested output already exists.
  const results = [];
  const browser = await engine.launch({
    executablePath:
      process.env[config.engine.toUpperCase() + "_PATH"] || undefined,
  });
  const recorded = {};
  try {
    for (let round = firstRound; round < firstRound + runs; round++) {
      const queue = work.slice();
      async function worker() {
        while (queue.length) {
          const { spec, viewport } = queue.shift();
          const folder = resolve(
            out,
            `round-${round}`,
            spec.id,
            String(viewport.width),
          );
          const result = await auditCase(
            browser,
            base,
            spec,
            viewport,
            config,
            folder,
            compare,
            values.commit,
          );
          if (result.snapshots) {
            if (config.record) Object.assign(recorded, result.snapshots);
            await writeFile(
              resolve(folder, "elements.json"),
              JSON.stringify(result.snapshots),
            );
            delete result.snapshots;
          }
          await writeFile(
            resolve(folder, "result.json"),
            JSON.stringify(
              {
                round,
                engine: config.engine,
                revision: values.commit,
                ...result,
              },
              null,
              2,
            ),
          );
          results.push({
            round,
            engine: config.engine,
            browser: browser.version(),
            ...result,
          });
          console.log(
            `Round ${round} · ${spec.id} · ${viewport.width}px · ${result.failures.length} findings`,
          );
        }
      }
      await Promise.all(
        Array.from(
          { length: boundedNumber(Number(values.jobs), 1, 4, "jobs") },
          worker,
        ),
      );
      await writeFile(
        resolve(out, "round-" + round, "report.json"),
        JSON.stringify(
          results.filter((r) => r.round === round),
          null,
          2,
        ),
      );
    }
    if (config.record)
      await writeFile(
        resolve(out, "observations.json"),
        JSON.stringify(recorded),
      );
  } finally {
    await browser.close();
  }
  const failed = results.filter((result) => result.failures.length).length;
  const headings = [
    "# Visual audit",
    "",
    `Base ${base.origin} · commit ${values.commit ?? "unspecified"} · ${failed}/${results.length} cases with findings`,
    "",
  ];
  const rows = [
    "| Round | Case | Width | Image | Figma | Result | Diff | Evidence |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  const findings = ["## Findings", ""];
  const link = (label, file) => `[${label}](${encodeURI(relative(out, file))})`;
  for (const result of results) {
    for (const shot of result.captures) {
      const evidence = [link("capture", shot.candidate)];
      const root = shot.candidate.slice(0, -4);
      if (shot.reference)
        evidence.push(
          link("reference", shot.reference),
          link("diff", `${root}.diff.png`),
        );
      if (shot.sideBySide) evidence.push(link("pair", `${root}.pair.png`));
      const delta =
        shot.ratio === undefined ? "" : `${(100 * shot.ratio).toFixed(2)}%`;
      const dimensions =
        shot.sameSize === false
          ? ` (${shot.expectedSize} vs ${shot.actualSize})`
          : "";
      rows.push(
        `| ${result.round} | ${result.id} | ${result.width} | ${shot.name} | ${markdown(shot.figmaNode ?? "—")} | ${markdown(shot.status + dimensions)} | ${delta} | ${evidence.join(" · ")} |`,
      );
    }
    for (const finding of result.failures)
      findings.push(
        `- Round ${result.round} · ${result.id} · ${result.width}px · ${markdown(finding)}`,
      );
    for (const shot of result.captures.filter((capture) => capture.detail))
      findings.push(
        `- Round ${result.round} · ${result.id} · ${result.width}px · ${shot.name} · ${markdown(shot.detail)}`,
      );
  }
  await writeFile(
    resolve(out, "report.json"),
    `${JSON.stringify({ origin: base.origin, commit: values.commit, config: configPath, failed, results }, null, 2)}\n`,
  );
  await writeFile(
    resolve(out, "report.md"),
    `${[...headings, ...rows, "", ...findings].join("\n")}\n`,
  );
  console.log(resolve(out, "report.md"));
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
