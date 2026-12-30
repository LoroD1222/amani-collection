import assert from "node:assert/strict";
import { base, launch } from "./browser.mjs";

// Chromium exposes native drag input through CDP. Keep the gallery and scroll
// assertions on real gestures so a preventDefault regression is observable.
const browser = await launch();
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const input = await context.newCDPSession(page);
  async function drag(from, to, steps = 12, delay = 24) {
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [from],
    });
    for (let step = 1; step <= steps; step++) {
      const point = {
        x: from.x + ((to.x - from.x) * step) / steps,
        y: from.y + ((to.y - from.y) * step) / steps,
      };
      await input.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [point],
      });
      await page.waitForTimeout(delay);
    }
    await input.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  async function scrollGesture(startY, endY, steps, delay) {
    const before = await page.evaluate(() => scrollY);
    await drag({ x: 180, y: startY }, { x: 180, y: endY }, steps, delay);
    await page.waitForFunction(
      ({ before, direction }) => (scrollY - before) * direction > 30,
      { before, direction: Math.sign(startY - endY) },
    );
  }
  await page.goto(base);
  for (const section of await page.locator(".handoff-out").all()) {
    const geometry = await section.evaluate(async (el) => {
      const start = el.offsetTop;
      const height = el.offsetHeight;
      async function measure(progress) {
        scrollTo({ top: start + progress * height, behavior: "instant" });
        await new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        );
        const edge = el.nextElementSibling.getBoundingClientRect().top;
        return el.getBoundingClientRect().bottom - edge;
      }
      const atStart = await measure(0);
      const overlap = await measure(0.65);
      let heroReadability;
      if (el.id === "home") {
        const title = el.querySelector(".scene.current .headline");
        const staysEdge = el.nextElementSibling.getBoundingClientRect().top;
        const buttons = Array.from(el.querySelectorAll(".picker button"));
        heroReadability = {
          opacity: Number(getComputedStyle(title).opacity),
          pickerClearance: staysEdge - Math.max(...buttons.map(button => button.getBoundingClientRect().bottom)),
        };
      }
      // Restoring focus to a button after a dialog closes must keep the same edge.
      const control = el.querySelector("a.cta, button");
      control.focus({ preventScroll: true, focusVisible: true });
      const focused = await measure(0.65);
      control.blur();
      await measure(1);
      const reversed = await measure(0.65);
      const supported =
        CSS.supports("animation-timeline: view()") &&
        CSS.supports("animation-range: exit-crossing 0% exit-crossing 100%");
      return { supported, atStart, overlap, focused, reversed, heroReadability };
    });
    if (geometry.supported) assert.ok(geometry.overlap > geometry.atStart + 5);
    else assert.equal(geometry.overlap, 0);
    assert.ok(Math.abs(geometry.focused - geometry.overlap) < 2);
    assert.ok(Math.abs(geometry.reversed - geometry.overlap) < 2);
    if (geometry.heroReadability) {
      assert.equal(geometry.heroReadability.opacity, 1);
      assert.ok(geometry.heroReadability.pickerClearance >= 0);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page
      .locator(".handoff-out")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.locator(".menu-toggle").tap();
  await page.getByRole("button", { name: "Close navigation" }).tap();
  await scrollGesture(600, 310);
  await scrollGesture(310, 550);
  await scrollGesture(600, 200, 4, 8);
  await page.setViewportSize({ width: 844, height: 390 });
  await scrollGesture(300, 120);
  await page.setViewportSize({ width: 390, height: 844 });
  await scrollGesture(530, 260);
  console.log(
    "Native slow, reverse and fast swipes, menu close, rotation and portrait recovery passed.",
  );

  await page.goto(base + "/properties/eserian-ngorongoro");
  await page.locator(".overview-photos button").first().tap();
  const thumbs = page.locator("dialog[open] .gallery-thumbs");
  const counter = page.locator("dialog[open] .gallery-control span");
  const firstPhoto = await counter.innerText();
  const thumbBox = await thumbs.boundingBox();
  const thumbY = thumbBox.y + thumbBox.height / 2;
  await drag({ x: 285, y: thumbY }, { x: 80, y: thumbY });
  assert.ok(await thumbs.evaluate((el) => el.scrollLeft > 0));
  assert.equal(await counter.innerText(), firstPhoto);
  await drag({ x: 285, y: 250 }, { x: 80, y: 245 });
  await page.waitForFunction((prev) => document.querySelector(".gallery-control span").textContent !== prev, firstPhoto);
  await page.locator("dialog[open] .panel-close").tap();
  await scrollGesture(570, 340);

  const gallery = page.locator(".food-slider .dish-rail");
  await gallery.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const title = page.locator(".food-slider .dish-caption h4");
  const prev = await title.textContent();
  const box = await gallery.boundingBox();
  const y = Math.max(100, Math.min(600, box.y + box.height / 2));
  await drag({ x: 345, y }, { x: 40, y: y + 6 });
  await page.waitForFunction(
    (prev) => document.querySelector(".dish-caption h4").textContent !== prev,
    prev,
  );
  const active = await title.textContent();
  const before = await page.evaluate(() => scrollY);
  await drag({ x: 240, y }, { x: 165, y: y - 185 });
  await page.waitForFunction((before) => scrollY > before + 40, before);
  assert.equal(await title.textContent(), active);
  console.log(
    "Horizontal gallery swipe changed slides. Diagonal vertical swipe scrolled the page and preserved the slide.",
  );

  await page.locator(".stay-booking-row .cta").first().tap();
  const panel = page.locator("dialog[open]");
  const name = panel.locator('input[name="name"]');
  await name.tap();
  await page.setViewportSize({ width: 390, height: 465 });
  await name.fill("Preview guest");
  await name.scrollIntoViewIfNeeded();
  const field = await name.boundingBox();
  assert.ok(field.y >= 0 && field.y + field.height <= 466);
  await panel.locator(".panel-close").tap();
  await page.setViewportSize({ width: 390, height: 844 });
  await scrollGesture(270, 570);
  console.log(
    "Focused field remained reachable in a shortened viewport. Scroll resumed after booking dialog close.",
  );
} finally {
  await browser.close();
}
