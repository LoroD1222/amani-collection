import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";

const inventory = JSON.parse(
  await readFile(new URL("./rebuild-frames.json", import.meta.url), "utf8"),
);
const widths = [
  [360, 800],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [844, 390],
];
const { values } = parseArgs({
  options: {
    project: { type: "string", default: "." },
    config: { type: "string", default: "qa/audit.rebuild.config.json" },
    base: { type: "string" },
    out: { type: "string" },
    runs: { type: "string", default: "15" },
    round: { type: "string", default: "1" },
    jobs: { type: "string", default: "2" },
    parallelEngines: { type: "boolean" },
    init: { type: "boolean" },
    help: { type: "boolean" },
  },
});

function createConfig() {
  const cases = inventory.cases.map(({ id, route, kind, frames }) => {
    const references = Object.fromEntries(
      frames.map(({ node, width }) => [
        width,
        {
          node,
          file: `references/rebuild/${node.replace(":", "-")}.png`,
          revision: null,
          sha256: null,
        },
      ]),
    );
    const imageChecks = {
      references,
      requiredReferenceWidths: frames.map(({ width }) => width),
    };
    const entry = {
      id,
      route,
      figmaNode: frames[0].node,
      detail: true,
      sections: [],
    };
    if (kind === "page") return { ...entry, ...imageChecks };
    const state = {
      ...entry,
      widths: frames.map(({ width }) => width),
      viewportHeights: Object.fromEntries(
        frames.map(({ width, height }) => [width, height]),
      ),
      steps: [],
    };
    if (kind === "step") return { ...state, ...imageChecks };
    return {
      ...state,
      capturePage: false,
      sections: [
        {
          id: "overlay",
          selector: `[data-audit-overlay="${id}"]`,
          figmaNode: frames[0].node,
          ...imageChecks,
        },
      ],
    };
  });
  return {
    pixelThreshold: 0.1,
    maxDiffRatio: 0.01,
    boxTolerance: 2,
    viewports: widths.map(([width, height]) => ({ width, height })),
    cases,
  };
}

async function preflight(config, configPath) {
  const problems = [];
  const cases = config.cases ?? [];
  const byId = new Map(cases.map((spec) => [spec.id, spec]));
  if (byId.size !== cases.length) problems.push("Duplicate capture case IDs.");
  for (const [width, height] of widths) {
    if (
      !config.viewports?.some(
        (viewport) => viewport.width === width && viewport.height === height,
      )
    ) {
      problems.push(`Missing ${width}×${height} viewport.`);
    }
  }
  const referenceJobs = [];

  for (const { id, kind, frames } of inventory.cases) {
    const spec = byId.get(id);
    if (!spec) {
      problems.push(`${id}: missing capture case`);
      continue;
    }
    if (
      typeof spec.route !== "string" ||
      !spec.route.startsWith("/") ||
      spec.route.startsWith("//")
    ) {
      problems.push(`${id}: expected a same-site route`);
    }
    if (kind !== "page" && !spec.steps?.length)
      problems.push(`${id}: capture actions are missing`);
    if (kind === "page") {
      if (!spec.sections?.length)
        problems.push(`${id}: section mapping is missing`);
      if (
        spec.widths &&
        widths.some(([width]) => !spec.widths.includes(width))
      ) {
        problems.push(`${id}: full-page responsive coverage is incomplete`);
      }
    }
    const scopes = [
      ...(spec.capturePage === false ? [] : [spec]),
      ...(spec.sections ?? []),
    ];

    for (const { node, width, height } of frames) {
      const key = `${id} · ${width}px · Figma ${node}`;
      if (
        !config.viewports?.some((v) => v.width === width) ||
        (spec.widths && !spec.widths.includes(width))
      ) {
        problems.push(`${key}: viewport is excluded`);
      }
      const frame = scopes.find(
        (s) =>
          s.requiredReferenceWidths?.includes(width) &&
          s.references?.[width]?.node === node,
      )?.references[width];
      if (
        !frame?.file ||
        !frame.revision ||
        !/^[a-f0-9]{64}$/i.test(frame.sha256 ?? "")
      ) {
        problems.push(
          `${key}: original PNG, Figma revision and SHA-256 are required`,
        );
        continue;
      }
      referenceJobs.push({ key, width, height, frame });
    }
  }

  for (const { key, width, height, frame } of referenceJobs) {
    try {
      const png = await readFile(resolve(dirname(configPath), frame.file));
      if (
        png.length < 24 ||
        png.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a"
      ) {
        problems.push(`${key}: reference must be a PNG`);
      } else if (
        png.readUInt32BE(16) !== width ||
        png.readUInt32BE(20) !== height
      ) {
        problems.push(`${key}: expected an original ${width}×${height} export`);
      }
      if (
        createHash("sha256").update(png).digest("hex") !==
        frame.sha256.toLowerCase()
      ) {
        problems.push(`${key}: reference hash changed`);
      }
    } catch {
      problems.push(`${key}: reference file could not be read`);
    }
  }

  if (problems.length)
    throw new Error(
      `Amani screenshot coverage is incomplete\n${problems.map((p) => `- ${p}`).join("\n")}`,
    );
  console.log(
    `Verified frame gate for ${referenceJobs.length} original PNGs across ${inventory.cases.length} cases.`,
  );
}

async function main() {
  if (values.help) {
    console.log(
      "node audit-rebuild.mjs --project PATH [--init | --base http://127.0.0.1:3124 --out REPORT_DIR] [--runs 15] [--round 1]\nOmit --base for a coverage and reference preflight.",
    );
    return;
  }
  const project = resolve(values.project);
  const configPath = resolve(project, values.config);
  if (values.init) {
    await mkdir(dirname(configPath), { recursive: true });
    await writeFile(
      configPath,
      `${JSON.stringify(createConfig(), null, 2)}\n`,
      { flag: "wx" },
    );
    console.log(
      `Created ${configPath}. Map the live sections and state actions, then attach the frozen Figma exports.`,
    );
    return;
  }

  await preflight(JSON.parse(await readFile(configPath, "utf8")), configPath);
  if (!values.base) return;
  if (!values.out)
    throw new Error("Set --out to a new directory for this capture run.");

  const runner = join(project, "qa/visual-audit.mjs");
  await readFile(runner);
  const git = spawnSync("git", ["rev-parse", "HEAD"], {
    cwd: project,
    encoding: "utf8",
  });
  if (git.status !== 0)
    throw new Error("The tested checkout must have a Git revision.");

  const engines = ["chromium", "webkit"];
  const run = (engine) =>
    new Promise((accept, reject) => {
      const child = spawn(
        process.execPath,
        [
          runner,
          "--base",
          values.base,
          "--config",
          configPath,
          "--runs",
          values.runs,
          "--round",
          values.round,
          "--jobs",
          values.jobs,
          "--engine",
          engine,
          "--out",
          resolve(values.out, engine),
          "--commit",
          git.stdout.trim(),
        ],
        { cwd: project, stdio: "inherit" },
      );
      child.on("error", reject);
      child.on("exit", (code) => accept(code === 0));
    });
  const statuses = [];
  if (values.parallelEngines)
    statuses.push(...(await Promise.all(engines.map(run))));
  else for (const engine of engines) statuses.push(await run(engine));
  if (statuses.includes(false)) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
