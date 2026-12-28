// Compare large frames away from the browser connection's event loop.
import { parentPort, workerData } from "node:worker_threads";
import { readFile } from "node:fs/promises";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { screenshotComparator } from "./visual-audit.mjs";
const { destination, frame, configDir, pixelThreshold, maxDiffRatio } =
  workerData;
const compare = screenshotComparator(
  PNG,
  pixelmatch,
  { pixelThreshold, maxDiffRatio },
  configDir,
);
parentPort.postMessage(
  await compare(
    PNG.sync.read(await readFile(destination + ".png")),
    frame.file,
    destination,
    frame,
  ),
);
