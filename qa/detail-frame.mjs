// At full Figma height the sticky booking controls rest at their natural position.
// Keep the initial 900px viewport capture as a separate sticky behavior check.
import { launch, base } from "./browser.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
const root = process.env.QA_DIR || "reports/pages/verified";
for (let engine of ["webkit", "chromium"]) {
  const b = await launch(engine);
  try {
    const p = await b.newPage({
      viewport: { width: 1440, height: 8851 },
      reducedMotion: "reduce",
    });
    await p.goto(base + "/properties/eserian-ngorongoro", { timeout: 60000 });
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    const box = await p.locator(".reserve").boundingBox();
    assert.equal(Math.round(box.y), 8763);
    const path = root + "/" + engine + "/1440/eserian-ngorongoro";
    await p.screenshot({
      path: path + "-frame.png",
      animations: "disabled",
      timeout: 90000,
    });
    fs.writeFileSync(
      path + "-frame.json",
      JSON.stringify({ width: 1440, height: 8851, booking: box }),
    );
  } finally {
    await b.close();
  }
}
