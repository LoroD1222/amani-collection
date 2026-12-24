import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const root = process.env.QA_DIR || "reports/site";
const read = (file) => JSON.parse(fs.readFileSync("qa/" + file + ".json"));
const routes = read("site-routes"),
  config = read("audit.config"),
  fig = read("figma-nodes"),
  expect = read("expectations"),
  sources = { ...read("assets"), ...read("page-assets").sources };
const hash = (b) => createHash("sha256").update(b).digest("hex");
const seen = new Map(),
  coverage = [],
  files = {},
  exceptions = [];
for (const [id, name, path, node] of routes) {
  const spec = config.cases.find((x) => x.id === id);
  assert.equal(spec.route, path);
  assert.equal(spec.figmaNode, node);
  for (const width of id === "home" ? [390, 1440] : [1440]) {
    for (const s of spec.sections) {
      const reference = s.references?.[width];
      if (!reference) {
        assert.equal(s.id, "bottom-bar");
        continue;
      }
      const section = reference.node;
      const key = [id, width, s.id].join("/");
      const rows = expect.entries[key];
      assert.ok(rows?.length, key);
      const norm = (t) => t.replace(/\s+/g, " ").trim();
      const compact = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
      const layers = fig[section] || [];
      const copy = layers
        .filter((l) => l[1] === "TEXT" && l[2].trim())
        .map((l) => {
          const literal = rows.find((r) => norm(r.text) === norm(l[2]));
          const combined = rows.find((r) =>
            compact(r.text).includes(compact(l[2])),
          );
          const target = literal || combined;
          const status = literal
            ? "text"
            : combined
              ? "combined text"
              : "manual";
          if (!target) exceptions.push({ key, node: l[0], label: l[2] });
          return {
            node: l[0],
            text: l[2],
            box: l.slice(3, 7),
            status,
            selector: target?.selector,
          };
        });
      coverage.push({
        key,
        name,
        section,
        selector: s.selector,
        copy,
        controls: rows
          .filter((r) =>
            ["a", "input", "button", "select", "textarea", "summary"].includes(
              r.tag,
            ),
          )
          .map(({ selector, attributes, text, box, style }) => ({
            selector,
            attributes,
            text,
            box,
            style,
          })),
        images: rows
          .filter((r) => r.tag === "img")
          .map(({ attributes: a, selector, box }) => ({
            selector,
            box,
            alt: a.alt,
            src: a.src,
            source: sources[a["data-photo"]] || a.src,
          })),
      });
    }
  }
}
for (const [key, rows] of Object.entries(expect.entries))
  for (const row of rows) {
    const url = row.attributes.src;
    if (!url?.startsWith("/media/") || files[url]) continue;
    const b = fs.readFileSync("public" + url);
    assert.ok(b.length, url);
    files[url] = { bytes: b.length, sha256: hash(b), firstSeen: key };
  }
for (const c of config.cases)
  for (const s of [c, ...c.sections])
    for (const f of Object.values(s.references || {})) {
      if (!seen.has(f.file))
        seen.set(f.file, hash(fs.readFileSync("qa/" + f.file)));
      assert.equal(seen.get(f.file), f.sha256);
    }
fs.mkdirSync(root, { recursive: true });
fs.writeFileSync(
  root + "/coverage.json",
  JSON.stringify(
    { references: [...seen], files, coverage, exceptions },
    null,
    2,
  ),
);
console.log({
  sections: coverage.length,
  references: seen.size,
  files: Object.keys(files).length,
  text: coverage.flatMap((s) => s.copy).length,
  manual: exceptions.length,
});
