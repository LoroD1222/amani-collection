import fs from "node:fs";
import { launch, base } from "./browser.mjs";
import assert from "node:assert/strict";
const root = process.env.QA_DIR || "reports/site";
const exceptions = JSON.parse(
  fs.readFileSync(root + "/coverage.json"),
).exceptions;
const fig = JSON.parse(fs.readFileSync("qa/figma-nodes.json"));
const pages = JSON.parse(fs.readFileSync("qa/site-routes.json"));
const report = [];
const b = await launch();
try {
  const p = await b.newPage({ reducedMotion: "reduce" });
  let current;
  for (const { key, node, label } of exceptions) {
    const [id, width, section] = key.split("/");
    const route = pages.find((row) => row[0] === id)[2];
    if (current !== key) {
      await p.setViewportSize({
        width: Number(width),
        height: width === "390" ? 844 : 900,
      });
      await p.goto(base + route, { waitUntil: "load", timeout: 45000 });
      current = key;
    }
    const check = { key, node, label };
    const compare = async (selector, expected, method = "innerText") => {
      check.selector = selector;
      const item = p.locator(selector);
      check.actual =
        method === "placeholder"
          ? await item.getAttribute("placeholder")
          : await item.innerText();
      assert.equal(
        check.actual.trim().replace(/\s+/g, " "),
        expected.replace(/\s+/g, " "),
        key,
      );
    };
    switch (section) {
      case "reviews":
        await compare(".score p", "Amani Safari Lodge");
        check.note = "Review count and award withheld until confirmed.";
        break;
      case "stays":
        await compare(
          '[data-audit="stays-all"]',
          width === "390" ? "All" : "All locations",
        );
        check.note =
          "The desktop and mobile frames use different labels for the unfiltered state.";
        break;
      case "prices": {
        const index = [
          "Single room",
          "Double room",
          "Triple room",
          "Family room or apartment",
        ].indexOf(label);
        const selector = ".nightly > div:nth-child(" + (index + 1) + ")";
        check.selector = selector;
        check.actual = await p
          .locator(selector)
          .evaluate((el) => el.lastChild.textContent.trim());
        assert.equal(check.actual, label);
        break;
      }
      case "map": {
        const layer = fig[id === "your-route" ? "157:2192" : "147:2056"].find(
          (r) => r[0] === node,
        );
        check.figmaBox = layer.slice(3, 7);
        const height = (await p.locator(".detail-map").boundingBox()).height;
        assert.ok(layer[4] >= height - 2);
        check.note =
          "Label baseline falls outside the 860px frame. No legible reference text here.";
        break;
      }
      case "send":
      case "write":
        await compare(".request textarea", label, "placeholder");
        break;
      case "cover":
        await compare(
          ".page-thank-you .cover-copy > div > p:last-child",
          "Test complete. No enquiry was sent or saved.",
        );
        check.note = "Preview confirmation avoids claiming real delivery.";
        break;
      case "policy":
        if (node === "158:2428") await compare("#collection ul", label);
        else {
          assert.ok(await p.locator(".policy-note").isVisible());
          check.note =
            "Unprovided legal section or drafting instruction. Draft notice shown.";
        }
        break;
      default:
        throw Error(key);
    }
    report.push(check);
  }
} finally {
  await b.close();
  fs.writeFileSync(root + "/text-review.json", JSON.stringify(report, null, 2));
}
console.log(
  report.length,
  "reviewed",
  report.filter((r) => !r.note).length,
  "additional matches",
);
