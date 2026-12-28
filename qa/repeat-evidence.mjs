// Share exact duplicate files across runs while preserving an individual path for each observation.
import { createHash } from "node:crypto";
import { link, rename, writeFile } from "node:fs/promises";
const seen = new Map();
export async function storeCapture(path, bytes) {
  const hash = createHash("sha256").update(bytes).digest("hex");
  const previous = seen.get(hash);
  if (previous) {
    await previous.ready;
    await link(previous.path, path + ".link");
    await rename(path + ".link", path);
  } else {
    const ready = writeFile(path, bytes);
    seen.set(hash, { path, ready });
    await ready;
  }
  return hash;
}
