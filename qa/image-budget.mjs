import assert from "node:assert/strict";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const root = "public";
const limit = 250_000;
const images = [];
const icon = "app/icon.png";
const { width, height } = await sharp(icon).metadata();
images.push({ path: icon, width, height, bytes: (await stat(icon)).size });
for (const entry of await readdir(root, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile() || !/\.(avif|webp|png|jpe?g|gif|svg)$/i.test(entry.name))
    continue;
  const path = join(entry.parentPath, entry.name);
  const bytes = (await stat(path)).size;
  const { width, height } = await sharp(path).metadata();
  images.push({ path, width, height, bytes });
}
const heroWidths = JSON.parse(
  await readFile("components/rebuild/hero-widths.json", "utf8"),
);
const assets = new Map(images.map((image) => [image.path, image]));
for (const [photo, widths] of Object.entries(heroWidths)) {
  for (const width of widths) {
    const path = join(root, "media", "heroes", photo + "-" + width + ".avif");
    assert.equal(
      assets.get(path)?.width,
      width,
      "Missing or mis-sized hero photo " + path,
    );
  }
}
images.sort((a, b) => b.bytes - a.bytes);
const failures = images.filter((image) => image.bytes >= limit);
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify({ limit, images, failures }, null, 2),
  );
console.log(
  images.length + " images checked. Largest is " + images[0].bytes + " bytes.",
);
if (failures.length) {
  console.table(failures);
  process.exitCode = 1;
}
