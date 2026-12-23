import fs from "node:fs";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import sharp from "sharp";
import { screenshotComparator } from "./visual-audit.mjs";
const root = process.env.QA_DIR || "reports/pages/verified",
  engine = process.argv[2] || "chromium";
const config = JSON.parse(fs.readFileSync("qa/audit.config.json"));
const cases = config.cases.filter((c) => c.detail && !c.detailState);
const dir = root + "/" + engine,
  results = [];
const records = JSON.parse(fs.readFileSync(dir + "/matrix.json")).filter(
  (v) => v.width === 1440,
);
const compare = screenshotComparator(PNG, pixelmatch, config, "qa");
for (let spec of cases) {
  const fixedFrame =
    spec.id === "eserian-ngorongoro" &&
    fs.existsSync(dir + "/1440/" + spec.id + "-frame.png");
  const original =
    dir + "/1440/" + spec.id + (fixedFrame ? "-frame" : "") + ".png";
  const path = dir + "/compare/" + spec.id;
  fs.mkdirSync(path, { recursive: true });
  const data = fs.readFileSync(original);
  const info = await sharp(data).metadata();
  const row = records.find((a) => a.id === spec.id);
  async function check(name, frame, bytes) {
    const out = path + "/" + name;
    const diff = await compare(PNG.sync.read(bytes), frame.file, out, frame);
    fs.writeFileSync(out + ".png", bytes);
    results.push({
      id: spec.id,
      section: name,
      node: frame.node,
      frame,
      route: spec.route,
      ...diff,
    });
    console.log(
      spec.id,
      name,
      diff.actualSize,
      diff.expectedSize,
      (diff.ratio * 100).toFixed(2),
    );
  }
  if (spec.capturePage !== false)
    await check("page", spec.references[1440], data);
  for (let s of spec.sections) {
    let bytes = data;
    if (row) {
      const [, top, bottom] =
        fixedFrame && s.id === "booking"
          ? ["booking", 8763, 8851]
          : row.observed.sections.find(([id]) => s.id === id);
      bytes = await sharp(data)
        .extract({
          left: 0,
          top,
          width: info.width,
          height:
            Math.min(
              spec.id === "eserian-ngorongoro" && s.id === "footer"
                ? bottom + 88
                : bottom,
              info.height,
            ) - top,
        })
        .png({ compressionLevel: 1 })
        .toBuffer();
    }
    await check(s.id, s.references[1440], bytes);
  }
  fs.writeFileSync(dir + "/diffs.json", JSON.stringify(results, null, 2));
}
