// Create a separate browser regression baseline after reviewing the recorded run.
// This script does not write the Figma files or their checksums.
import { readFileSync, writeFileSync } from "node:fs";
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const config = read("qa/audit.config.json"),
  figma = read("qa/" + config.designNodes);
const observations = read(process.argv[2]);
const styles = [],
  index = new Map(),
  entries = {};
const norm = (t) => t.replace(/\s+/g, " ").trim();
let mapped = 0,
  total = 0;
for (const key of Object.keys(observations).sort()) {
  const [id, width, part] = key.split("/");
  const state = config.cases.find((c) => c.id === id);
  const area = state.sections.find((s) => s.id === part);
  const home = config.cases[0].sections.find((s) => s.id === part);
  const node =
    area.references?.[width]?.node ||
    (+width <= 700 && home?.mobileNode) ||
    area.figmaNode ||
    home?.figmaNode ||
    state.figmaNode;
  entries[key] = observations[key].map(({ styles: values, ...item }) => {
    total++;
    const k = JSON.stringify(values);
    if (!index.has(k)) {
      index.set(k, styles.length);
      styles.push(values);
    }
    const metric = (l) =>
      Math.abs(l[3] - item.box[0]) + Math.abs(l[4] - item.box[1]);
    const text = (figma[node] || [])
      .filter(
        (l) => l[1] === "TEXT" && item.text && norm(l[2]) === norm(item.text),
      )
      .sort((a, b) => metric(a) - metric(b))[0];
    const row = { ...item, style: index.get(k), node };
    if (text) {
      row.textNode = text[0];
      row.figmaBox = text.slice(3, 7);
      mapped++;
    }
    return row;
  });
}
const lines = (values) => values.map((x) => JSON.stringify(x)).join(",\n");
const sections = Object.entries(entries)
  .map(([key, v]) => JSON.stringify(key) + ":[\n" + lines(v) + "\n]")
  .join(",\n");
writeFileSync(
  process.argv[3],
  '{"styles":[\n' + lines(styles) + '\n],"entries":{\n' + sections + "\n}}\n",
  { flag: "wx" },
);
console.log({
  total,
  mapped,
  sections: Object.keys(entries).length,
  styles: styles.length,
});
