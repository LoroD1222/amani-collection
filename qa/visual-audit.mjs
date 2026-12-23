import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const inventorySelector = [
  'h1,h2,h3,h4,h5,h6,p,label,summary,li,figcaption,blockquote,legend',
  'a,button,input:not([type="hidden"]),select,textarea,[role="button"],[role="tab"]',
  '[data-audit-text],small,strong,b,output,img,.headline,.activity-name,.intro,.time,.day-number,.tile-top span,.place div>p',
].join(',');

function id(value) {
  if (typeof value !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value)) {
    throw new Error(`Expected a short alphanumeric ID, got ${JSON.stringify(value)}`);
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
  if (typeof route !== 'string' || !route.startsWith('/') || route.startsWith('//')) {
    throw new Error('Routes must be paths on the audit origin');
  }
  const url = new URL(route, base);
  if (url.origin !== base.origin) throw new Error('Route points outside the audit origin');
  return url;
}

function cleanText(value) {
  return String(value).replace(/\s+/g, ' ').trim();
}

function markdown(value) {
  return String(value ?? '').replaceAll('|', '\\|').replace(/\s+/g, ' ');
}

async function preciselyOne(locator, label) {
  const count = await locator.count();
  if (count !== 1) throw new Error(`${label} matched ${count} elements; expected one`);
  return locator;
}

async function perform(page, step) {
  const target = await preciselyOne(page.locator(step.selector), step.selector);
  switch (step.action) {
    case 'click': await target.click(); break;
    case 'hover': await target.hover(); break;
    case 'focus': await target.focus(); break;
    case 'press': await target.press(step.key); break;
    case 'fill': await target.fill(step.value); break;
    case 'select': await target.selectOption(step.value); break;
    default: throw new Error(`Unsupported action ${step.action}`);
  }
  if (step.waitFor) await page.locator(step.waitFor).waitFor({ state: 'visible' });
}

async function checkElements(scope, checks, width, origin, tolerance) {
  const failures = [];
  const mapped = [];
  for (const check of checks ?? []) {
    if (check.widths && !check.widths.includes(width)) continue;
    const expected = { ...check, ...check.at?.[width] };
    const label = expected.node ? `${expected.selector} [Figma ${expected.node}]` : expected.selector;
    try {
      const locator = scope.locator(expected.selector);
      if (expected.visible === false && !(await locator.count())) continue;
      const target = await preciselyOne(locator, label);
      if (expected.visible === false) {
        if (await target.isVisible()) failures.push(`${label} should be hidden`);
        continue;
      }
      if (!(await target.isVisible())) {
        failures.push(`${label} is hidden`);
        continue;
      }
      const actual = await target.evaluate((element, keys) => ({
        text: element.innerText ?? element.textContent,
        attributes: Object.fromEntries(keys.attrs.map((key) => [key, element.getAttribute(key)])),
        styles: Object.fromEntries(keys.styles.map((key) => [key, getComputedStyle(element).getPropertyValue(key)])),
        focused: document.activeElement === element,
      }), { attrs: Object.keys(expected.attributes ?? {}), styles: Object.keys(expected.styles ?? {}) });
      if (expected.text !== undefined && cleanText(actual.text) !== cleanText(expected.text)) {
        failures.push(`${label} text expected ${JSON.stringify(expected.text)}, got ${JSON.stringify(cleanText(actual.text))}`);
      }
      for (const [group, actualValues] of [['attributes', actual.attributes], ['styles', actual.styles]]) {
        for (const [key, value] of Object.entries(expected[group] ?? {})) {
          if (actualValues[key] !== value) failures.push(`${label} ${key} expected ${value}, got ${actualValues[key]}`);
        }
      }
      if (expected.focused !== undefined && actual.focused !== expected.focused) failures.push(`${label} focus state differs`);
      if (expected.box) {
        const box = await target.boundingBox();
        const base = origin ? await origin.boundingBox() : { x: 0, y: 0 };
        if (!box || !base) throw new Error('Could not measure the element');
        for (const [key, value] of Object.entries(expected.box)) {
          if (!['x', 'y', 'width', 'height'].includes(key)) throw new Error(`Unknown box property ${key}`);
          const measured = key === 'x' || key === 'y' ? box[key] - base[key] : box[key];
          if (Math.abs(measured - value) > tolerance) failures.push(`${label} ${key} expected ${value}px, got ${measured.toFixed(2)}px`);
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
  return section.evaluate((root, args) => {
    const checked = new Set(args.mapped.flatMap((selector) => [...root.querySelectorAll(selector)]));
    const exempt = new Set(args.ignored.flatMap(({ selector }) => [...root.querySelectorAll(selector)]));
    return [...root.querySelectorAll(args.inventorySelector)]
      .filter((element) => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden')
      .filter((element) => !checked.has(element) && !exempt.has(element))
      .map((element) => `${element.localName} ${element.getAttribute('aria-label') ?? (element.innerText ?? '').trim().slice(0, 80)}`);
  }, { mapped, ignored, inventorySelector });
}

async function settle(page) {
  await page.locator('img[loading="lazy"]').evaluateAll((images) => {
    for (const image of images) image.loading = 'eager';
  });
  await page.evaluate(async () => {
    const assets = [document.fonts.ready, ...[...document.images].map((image) => image.decode().catch(() => {}))];
    let timer;
    try {
      await Promise.race([
        Promise.all(assets),
        new Promise((resolve) => { timer = setTimeout(resolve, 5000); }),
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

function screenshotComparator(PNG, pixelmatch, config, configDir) {
  return async function compare(candidate, referencePath, destination) {
    const reference = resolve(configDir, referencePath);
    const original = PNG.sync.read(await readFile(reference));
    const width = Math.max(candidate.width, original.width);
    const height = Math.max(candidate.height, original.height);
    if (width * height > 26_000_000) throw new Error('Reference is too large for a single diff; split it into sections');
    const sameSize = candidate.width === original.width && candidate.height === original.height;
    const align = (source) => {
      if (source.width === width && source.height === height) return source;
      const padded = makeCanvas(PNG, width, height);
      PNG.bitblt(source, padded, 0, 0, source.width, source.height, 0, 0);
      return padded;
    };
    const expected = align(original);
    const received = align(candidate);
    const diff = new PNG({ width, height });
    const pixels = pixelmatch(expected.data, received.data, diff.data, width, height, {
      threshold: config.pixelThreshold,
    });
    const ratio = pixels / (width * height);
    await writeFile(`${destination}.diff.png`, PNG.sync.write(diff));
    const sideBySide = width * height * 2 <= 26_000_000;
    if (sideBySide) {
      const pair = makeCanvas(PNG, width * 2, height);
      PNG.bitblt(expected, pair, 0, 0, width, height, 0, 0);
      PNG.bitblt(received, pair, 0, 0, width, height, width, 0);
      await writeFile(`${destination}.pair.png`, PNG.sync.write(pair));
    }
    return {
      reference, ratio, sameSize, sideBySide,
      expectedSize: `${original.width}×${original.height}`,
      actualSize: `${candidate.width}×${candidate.height}`,
      status: sameSize && ratio <= config.maxDiffRatio ? 'match' : 'diff',
    };
  };
}

async function capture(locator, options, folder, key, spec, width, compare, PNG) {
  const { gitRevision, ...screenshotOptions } = options;
  const destination = resolve(folder, id(key));
  const bytes = await locator.screenshot({ ...screenshotOptions, path: `${destination}.png` });
  const frame = spec.references?.[width];
  const record = { name: key, candidate: `${destination}.png`, figmaNode: frame?.node ?? spec.figmaNode, gitRevision };
  if (!frame) {
    return { ...record, status: spec.requiredReferenceWidths?.includes(width) ? 'missing required reference' : 'responsive or state QA only' };
  }
  if (!frame.file || !frame.node || !frame.revision) return { ...record, status: 'invalid reference metadata' };
  try {
    return { ...record, figmaRevision: frame.revision, ...(await compare(PNG.sync.read(bytes), frame.file, destination)) };
  } catch (error) {
    return { ...record, status: 'reference or diff failed', detail: error.message };
  }
}

async function auditCase(browser, base, spec, viewport, config, folder, compare, PNG, gitRevision) {
  const result = { id: spec.id, width: viewport.width, height: viewport.height, captures: [], failures: [] };
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
  try {
    // Browser QA uses synthetic form responses so repeated runs cannot create leads.
    await context.route('**/*', (route) => {
      const request = route.request();
      if (['GET', 'HEAD', 'OPTIONS'].includes(request.method())) return route.continue();
      const url = new URL(request.url());
      const mock = url.origin === base.origin && spec.mockWrites?.find((item) => item.path === url.pathname && item.method === request.method());
      if (mock) return route.fulfill({ status: mock.status, json: mock.json });
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', (error) => result.failures.push(`Uncaught page error (${error.name})`));
    const response = await page.goto(localRoute(base, spec.route).href, { waitUntil: 'domcontentloaded', timeout: 20000 });
    result.http = response?.status();
    if (!response?.ok()) throw new Error(`Page returned HTTP ${result.http ?? 'unknown'}`);
    await page.evaluate(() => document.fonts.ready);
    if (spec.steps?.length) await page.waitForLoadState('networkidle');
    for (const step of spec.steps ?? []) await perform(page, step);
    if (spec.expectedPath) await page.waitForURL(localRoute(base, spec.expectedPath).href);
    const observed = new URL(page.url());
    if (observed.origin !== base.origin) throw new Error('An interaction navigated off the audit origin');
    await settle(page);
    const health = await page.evaluate(() => ({
      x: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      badImages: [...document.images].filter((image) => image.getClientRects().length && !image.naturalWidth).length,
      noAlt: [...document.images].filter((image) => image.getClientRects().length && !image.hasAttribute('alt')).length,
    }));
    if (health.x > 1) result.failures.push(`Horizontal page overflow by ${health.x}px`);
    if (health.badImages) result.failures.push(`${health.badImages} visible images did not load`);
    if (health.noAlt) result.failures.push(`${health.noAlt} visible images are missing alt attributes`);
    result.failures.push(...(await checkElements(page, spec.expect, viewport.width, null, config.boxTolerance)).failures);
    const screenshot = { animations: 'disabled', caret: 'hide', scale: 'css', timeout: 60000, gitRevision };
    await mkdir(folder, { recursive: true });
    try {
      if (spec.capturePage !== false) result.captures.push(await capture(page, { ...screenshot, fullPage: true }, folder, 'page', spec, viewport.width, compare, PNG));
    } catch (error) {
      result.failures.push(`Full-page screenshot · ${error.message}`);
    }
    for (const section of spec.sections ?? []) {
      try {
        const root = await preciselyOne(page.locator(section.selector), section.selector);
        if (!(await page.locator("dialog[open]").count())) await root.scrollIntoViewIfNeeded();
        const { failures, mapped } = await checkElements(root, section.elements, viewport.width, root, config.boxTolerance);
        result.failures.push(...failures.map((failure) => `${section.id} · ${failure}`));
        if (spec.requireInventory) {
          const ignored = section.ignore ?? [];
          if (ignored.some((entry) => !entry.reason)) throw new Error('Every inventory exclusion needs a reason');
          const unmapped = await inspectCoverage(root, mapped, ignored);
          result.failures.push(...unmapped.map((item) => `${section.id} · unmapped ${item}`));
        }
        result.captures.push(await capture(root, screenshot, folder, section.id, section, viewport.width, compare, PNG));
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
    if (!['match', 'responsive or state QA only'].includes(shot.status)) result.failures.push(`${shot.name} · ${shot.status}`);
  }
  return result;
}

async function main() {
  const { values } = parseArgs({ options: {
    base: { type: 'string' }, config: { type: 'string', default: 'audit.config.json' },
    runs: { type: 'string', default: '1' }, round: { type: 'string', default: '1' },
    case: { type: 'string' }, width: { type: 'string' }, out: { type: 'string' }, commit: { type: 'string' },
    help: { type: 'boolean' },
  } });
  if (values.help || !values.base) {
    console.log('node visual-audit.mjs --base http://localhost:3000 [--config audit.config.json] [--runs 10] [--round 1] [--case home] [--width 1440] [--out qa/results/run] [--commit SHA]');
    if (!values.help) process.exitCode = 1;
    return;
  }
  const base = new URL(values.base);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash || base.pathname !== '/') {
    throw new Error('--base must be an HTTP(S) origin without credentials, path, query or fragment');
  }
  const configPath = resolve(values.config);
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  config.pixelThreshold = boundedNumber(config.pixelThreshold ?? 0.1, 0, 1, 'pixelThreshold');
  config.maxDiffRatio = boundedNumber(config.maxDiffRatio ?? 0.01, 0, 1, 'maxDiffRatio');
  config.boxTolerance = boundedNumber(config.boxTolerance ?? 2, 0, 100, 'boxTolerance');
  const runs = boundedNumber(Number(values.runs), 1, 15, '--runs');
  const firstRound = boundedNumber(Number(values.round), 1, 15, '--round');
  if (!Number.isInteger(runs) || !Number.isInteger(firstRound) || firstRound + runs > 16) throw new Error('Use whole round numbers from 1 to 15');
  const cases = config.cases.filter((spec) => !values.case || spec.id === values.case);
  const widths = config.viewports.filter((viewport) => !values.width || viewport.width === Number(values.width));
  const work = cases.flatMap((spec) => widths.filter((viewport) => !spec.widths || spec.widths.includes(viewport.width)).map((viewport) => ({ spec, viewport })));
  if (!work.length) throw new Error('No cases match the selected widths');
  if (new Set(cases.map((spec) => id(spec.id))).size !== cases.length) throw new Error('Case IDs must be unique');
  for (const spec of cases) {
    const names = (spec.sections ?? []).map((section) => id(section.id));
    if (names.includes('page') || new Set(names).size !== names.length) throw new Error(`${spec.id} needs unique section IDs other than page`);
  }
  if (new Set(widths.map((viewport) => viewport.width)).size !== widths.length) throw new Error('Viewport widths must be unique');

  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  const { PNG } = require('pngjs');
  const { default: pixelmatch } = await import(pathToFileURL(require.resolve('pixelmatch')).href);
  const compare = screenshotComparator(PNG, pixelmatch, config, dirname(configPath));
  const out = resolve(values.out ?? `qa/results/${new Date().toISOString().replace(/[:.]/g, '-')}`);
  await mkdir(dirname(out), { recursive: true });
  await mkdir(out); // Preserve existing evidence if the requested output already exists.
  const results = [];
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  try {
    for (let round = firstRound; round < firstRound + runs; round++) {
      for (const { spec, viewport } of work) {
        const folder = resolve(out, `round-${round}`, spec.id, String(viewport.width));
        const result = await auditCase(browser, base, spec, viewport, config, folder, compare, PNG, values.commit);
        results.push({ round, ...result });
        console.log(`Round ${round} · ${spec.id} · ${viewport.width}px · ${result.failures.length} findings`);
      }
    }
  } finally {
    await browser.close();
  }
  const failed = results.filter((result) => result.failures.length).length;
  const headings = ['# Visual audit', '', `Base ${base.origin} · commit ${values.commit ?? 'unspecified'} · ${failed}/${results.length} cases with findings`, ''];
  const rows = ['| Round | Case | Width | Image | Figma | Result | Diff | Evidence |', '| --- | --- | --- | --- | --- | --- | --- | --- |'];
  const findings = ['## Findings', ''];
  const link = (label, file) => `[${label}](${encodeURI(relative(out, file))})`;
  for (const result of results) {
    for (const shot of result.captures) {
      const evidence = [link('capture', shot.candidate)];
      const root = shot.candidate.slice(0, -4);
      if (shot.reference) evidence.push(link('reference', shot.reference), link('diff', `${root}.diff.png`));
      if (shot.sideBySide) evidence.push(link('pair', `${root}.pair.png`));
      const delta = shot.ratio === undefined ? '' : `${(100 * shot.ratio).toFixed(2)}%`;
      const dimensions = shot.sameSize === false ? ` (${shot.expectedSize} vs ${shot.actualSize})` : '';
      rows.push(`| ${result.round} | ${result.id} | ${result.width} | ${shot.name} | ${markdown(shot.figmaNode ?? '—')} | ${markdown(shot.status + dimensions)} | ${delta} | ${evidence.join(' · ')} |`);
    }
    for (const finding of result.failures) findings.push(`- Round ${result.round} · ${result.id} · ${result.width}px · ${markdown(finding)}`);
    for (const shot of result.captures.filter((capture) => capture.detail)) findings.push(`- Round ${result.round} · ${result.id} · ${result.width}px · ${shot.name} · ${markdown(shot.detail)}`);
  }
  await writeFile(resolve(out, 'report.json'), `${JSON.stringify({ origin: base.origin, commit: values.commit, config: configPath, failed, results }, null, 2)}\n`);
  await writeFile(resolve(out, 'report.md'), `${[...headings, ...rows, '', ...findings].join('\n')}\n`);
  console.log(resolve(out, 'report.md'));
  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
