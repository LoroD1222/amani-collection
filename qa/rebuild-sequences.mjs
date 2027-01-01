import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { base, launch } from "./browser.mjs";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const expectedDishes = [
  "Crispy cutlets",
  "Garden lunch",
  "Samosas",
  "Avocado salad",
  "Tanzanian lunch",
];
function swipe(page, selector, startX, endX) {
  return page.locator(selector).evaluate(
    (el, [a, b]) => {
      for (const [type, x] of [
        ["touchstart", a],
        ["touchend", b],
      ]) {
        const event = new Event(type, { bubbles: true });
        Object.defineProperty(
          event,
          type === "touchstart" ? "touches" : "changedTouches",
          { value: [{ clientX: x, clientY: 170 }] },
        );
        el.dispatchEvent(event);
      }
    },
    [startX, endX],
  );
}
export async function checkSequences(out) {
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
  const results = [];
  const revision = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  for (const engine of ["chromium", "webkit"]) {
    const browser = await launch(engine);
    try {
      for (const width of [1440, 390]) {
        const folder = out + "/" + engine + "-" + width,
          phone = width === 390,
          height = phone ? 844 : 900;
        await mkdir(folder, { recursive: true });
        const checks = [];
        async function check(name, test, recordVideo = false) {
          const ctx = await browser.newContext({
            viewport: { width, height },
            hasTouch: phone,
            reducedMotion: "no-preference",
            ...(recordVideo
              ? { recordVideo: { dir: folder, size: { width, height } } }
              : {}),
          });
          const page = await ctx.newPage();
          const video = page.video();
          page.setDefaultTimeout(12000);
          try {
            checks.push({ name, passed: true, details: await test(page) });
          } catch (err) {
            checks.push({ name, passed: false, error: err.message });
            await page
              .screenshot({ path: folder + "/" + name + "-failure.png" })
              .catch(() => {});
          } finally {
            await ctx.close();
            if (video) {
              await video.saveAs(folder + "/" + name + ".webm");
              await video.delete();
            }
          }
        }
        await check(
          "turning-table",
          async (p) => {
            await p.goto(base + "/restaurants");
            const table = p.locator(".dish-show"),
              picks = table.locator(".dish-picks button");
            await table.scrollIntoViewIfNeeded();
            await p.evaluate(() => document.fonts.ready);
            await table
              .locator("img")
              .evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())));
            // Record an uninterrupted real-time cycle, including the last-to-first boundary.
            for (let i = 1; i <= 5; i++) {
              await table.getByRole("button", { name: "Next dish" }).click();
              await wait(phone ? 430 : 790);
              assert.equal(
                await picks.nth(i % 5).getAttribute("aria-pressed"),
                "true",
              );
            }
            await picks.nth(3).click();
            await wait(phone ? 430 : 790);
            await table.screenshot({ path: folder + "/avocado.png" });
            await table
              .getByRole("button", { name: "See the restaurant" })
              .click();
            assert.match(
              await p.locator("dialog[open] h2").innerText(),
              /Farmhouse/,
            );
            await p.keyboard.press("Escape");
            // Pause the browser's own transitions and seek all matched plate layers together.
            const timings = await table.evaluate(async (root) => {
              const start = root.querySelector(
                ".dish-picks button:nth-child(2)",
              );
              root.getBoundingClientRect();
              start.click();
              await new Promise(requestAnimationFrame);
              await new Promise(requestAnimationFrame);
              window.dishTransitions = root
                .getAnimations({ subtree: true })
                .filter((a) =>
                  a.effect?.target?.matches(
                    ".dish-plate,.dish-title,.dish-description > div,.dish-shadow,.dish-picks button",
                  ),
                );
              for (const a of window.dishTransitions) a.pause();
              return window.dishTransitions.map((a) => ({
                layer: a.effect.target.className,
                property: a.transitionProperty,
                duration: a.effect.getTiming().duration,
                effectEasing: a.effect.getTiming().easing,
                keyframeEasing: a.effect.getKeyframes()[0].easing,
                cssEasing: getComputedStyle(a.effect.target)
                  .transitionTimingFunction,
              }));
            });
            const plate = timings.filter((t) => t.layer === "dish-plate");
            assert.ok(plate.length);
            assert.ok(plate.every((t) => t.duration === (phone ? 350 : 700)));
            assert.ok(
              plate.every((p) =>
                p.cssEasing
                  .split(", ")
                  .every((v) => v === (phone ? "ease-out" : "ease-in-out")),
              ),
            );
            assert.ok(
              plate.some(
                (t) => t.property === (phone ? "opacity" : "transform"),
              ),
            );
            const samples = [];
            for (const [name, t] of [
              ["trigger", 0],
              ["quarter", 0.25],
              ["half", 0.5],
              ["finish", 1],
            ]) {
              const layers = await table.evaluate(async (root, t) => {
                for (const a of window.dishTransitions)
                  a.currentTime = a.effect.getTiming().duration * t;
                await new Promise(requestAnimationFrame);
                return [...root.querySelectorAll(".dish-plate")].map((el) => ({
                  label: el.getAttribute("aria-label"),
                  opacity: getComputedStyle(el).opacity,
                  transform: getComputedStyle(el).transform,
                }));
              }, t);
              await table.screenshot({
                path: folder + "/dish-" + name + ".png",
                animations: "allow",
              });
              samples.push({ fraction: t, layers });
            }
            assert.notDeepEqual(samples[0].layers, samples[2].layers);
            assert.notDeepEqual(samples[2].layers, samples[3].layers);
            await p.evaluate(() =>
              window.dishTransitions.forEach((a) => a.finish()),
            );
            await table.evaluate((root) => {
              const b = root.querySelectorAll(".dish-picks button");
              b[4].click();
              b[1].click();
              b[3].click();
            });
            await picks.nth(3).press("ArrowRight");
            assert.equal(
              await picks.nth(4).getAttribute("aria-pressed"),
              "true",
            );
            await swipe(p, ".dish-stage", 280, 90);
            await swipe(p, ".dish-stage", 90, 280);
            assert.equal(
              await picks.nth(4).getAttribute("aria-pressed"),
              "true",
            );
            await picks.nth(1).click();
            await p.setViewportSize({ width: phone ? 1146 : 390, height });
            assert.equal(
              await picks.nth(1).getAttribute("aria-pressed"),
              "true",
            );
            await p.emulateMedia({ reducedMotion: "reduce" });
            await picks.nth(4).click();
            await p.waitForTimeout(50);
            assert.equal(
              await table.evaluate(
                (el) =>
                  el
                    .getAnimations({ subtree: true })
                    .filter((a) => a.playState === "running").length,
              ),
              0,
            );
            return {
              selectionOrder: expectedDishes,
              timings,
              samples,
              resizeSelection: "Garden lunch",
              reducedAnimations: 0,
              reference: phone ? "640:10000" : "429:5055",
            };
          },
          true,
        );
        await check(
          "itinerary-map",
          async (p) => {
            await p.goto(base + "/activities#itineraries");
            const map = p.locator(".route-preview");
            const pin = map.getByRole("button", {
              name: /Ngorongoro\s*Day 2/,
            });
            await pin.click();
            assert.equal(await map.getAttribute("data-route-day"), "2");
            assert.equal(await pin.getAttribute("aria-pressed"), "true");
            assert.match(
              await map.locator("article h3").innerText(),
              /Ngorongoro/,
            );
            assert.ok(await map.locator(".day-leg[data-active=true]").count());
            const timing = await map
              .locator(".day-leg")
              .first()
              .evaluate((el) => {
                const css = getComputedStyle(el);
                const index = css.transitionProperty
                  .split(", ")
                  .indexOf("opacity");
                return {
                  duration: css.transitionDuration.split(", ")[index],
                  easing: css.transitionTimingFunction.split(", ")[index],
                };
              });
            assert.deepEqual(timing, {
              duration: "0.45s",
              easing: "ease-in-out",
            });
            await p.waitForTimeout(480);
            const rail = map.locator(".mobile-day-rail");
            if (phone) await rail.press("ArrowRight");
            else
              await map
                .getByRole("button", { name: "Next day", exact: true })
                .click();
            assert.equal(await map.getAttribute("data-route-day"), "3");
            if (phone) await rail.press("ArrowLeft");
            else
              await map
                .getByRole("button", { name: "Previous day", exact: true })
                .press("Enter");
            assert.equal(await map.getAttribute("data-route-day"), "2");
            await p.emulateMedia({ reducedMotion: "reduce" });
            if (phone) await rail.press("ArrowLeft");
            else await map.locator(".day-picker button").first().press("Enter");
            assert.equal(await map.getAttribute("data-route-day"), "1");
            const reduced = await map
              .locator(".day-leg")
              .first()
              .evaluate((el) => getComputedStyle(el).transitionDuration);
            assert.equal(parseFloat(reduced), 0);
            return {
              timing,
              reduced,
              reference: "364:3439",
              stops: ["Tarangire", "Ngorongoro", "Lake Manyara"],
            };
          },
          true,
        );
        await check("hero", async (p) => {
          await p.goto(base);
          await p.locator(".hero .headline").first().waitFor();
          const picker = p.locator(".hero .picker button");
          assert.equal(
            await picker.first().getAttribute("aria-pressed"),
            "true",
          );
          assert.equal(
            await p.locator(".hero .actions a").first().isVisible(),
            true,
          );
          assert.equal(await picker.count(), 6);
          await p.evaluate(() => {
            const hero = document.querySelector(".hero");
            const header = hero.querySelector("header");
            const picker = hero.querySelector(".picker");
            window.scrollTo({
              top: Math.max(
                header.getBoundingClientRect().bottom + 16,
                picker.getBoundingClientRect().bottom - innerHeight + 24,
              ),
              behavior: "instant",
            });
          });
          const sceneClasses = ["lamai", "eserian", "lodge", "estate", "lobo-lodge", "lobo-camp"];
          const cycles = await p.evaluate(async () => {
            const events = [];
            const first = performance.now();
            let last = 0;
            await new Promise((resolve, reject) => {
              const t = setTimeout(() => {
                obs.disconnect();
                reject(Error("Autoplay loop timed out"));
              }, 55000);
              const obs = new MutationObserver(() => {
                const i = [
                  ...document.querySelectorAll(".hero .picker button"),
                ].findIndex((b) => b.getAttribute("aria-pressed") === "true");
                if (i !== last) {
                  events.push({
                    index: i,
                    at: Math.round(performance.now() - first),
                    sceneClass: document.querySelector(".hero .scene.current").className,
                  });
                  last = i;
                  if (events.length === 6) {
                    clearTimeout(t);
                    obs.disconnect();
                    resolve();
                  }
                }
              });
              obs.observe(document.querySelector(".hero .picker"), {
                attributes: true,
                subtree: true,
                attributeFilter: ["aria-pressed"],
              });
            });
            return events;
          });
          assert.deepEqual(
            cycles.map((i) => i.index),
            [1, 2, 3, 4, 5, 0],
          );
          for (const [i, cycle] of cycles.entries()) {
            assert.equal(cycle.sceneClass, "scene " + sceneClasses[cycle.index] + " current");
            if (i > 0) {
              const interval = cycle.at - cycles[i - 1].at;
              assert.ok(interval >= 7000 && interval <= 10000, "Autoplay interval " + interval);
            }
          }
          const sceneTiming = () =>
            p.locator(".scene.current").evaluate((e) => ({
              duration: getComputedStyle(e).transitionDuration,
              easing: getComputedStyle(e).transitionTimingFunction,
            }));
          const autoplay = await sceneTiming();
          assert.equal(autoplay.duration, phone ? "0.8s" : "0.7s");
          assert.equal(autoplay.easing, "ease-in-out");
          await picker.nth(1).click();
          assert.equal(
            await picker.nth(1).getAttribute("aria-pressed"),
            "true",
          );
          const manual = await sceneTiming();
          assert.equal(manual.duration, phone ? "0.35s" : "0.7s");
          assert.equal(manual.easing, phone ? "ease-out" : "ease-in-out");
          await p.emulateMedia({ reducedMotion: "reduce" });
          await wait(8200);
          assert.equal(
            await picker.nth(1).getAttribute("aria-pressed"),
            "true",
          );
          return {
            cycles,
            expectedDelayMs: 8000,
            autoplay,
            manual,
            reference: phone ? "120:1788" : "29:751",
          };
        });
        await check(
          "planner",
          async (p) => {
            await p.goto(base + "/plan-your-trip");
            const next = p.locator("[data-step-next]"),
              back = p.getByRole("button", { name: "Back" });
            await p.evaluate(() => {
              window.pushes = [];
              document.addEventListener("animationstart", (e) => {
                if (e.animationName.startsWith("planner-"))
                  window.pushes.push({
                    name: e.animationName,
                    pseudo: e.pseudoElement,
                    at: performance.now(),
                  });
              });
            });
            await next.click();
            await p.locator(".trip-step-2").waitFor();
            await p.getByRole("button", { name: "Mar", exact: true }).click();
            await next.click();
            await p.locator(".trip-step-3").waitFor();
            await back.evaluate((b) => b.click());
            await p.locator(".trip-step-2").waitFor();
            assert.equal(
              await p
                .getByRole("button", { name: "Mar", exact: true })
                .getAttribute("aria-pressed"),
              "true",
            );
            for (const step of [3, 4, 5]) {
              await next.click();
              await p.locator(".trip-step-" + step).waitFor();
            }
            const form = p.locator("#planner-enquiry");
            await form.locator("[name=name]").fill("Fixture Guest");
            await form.locator("[name=replyTo]").fill("qa@example.test");
            await back.click();
            await next.click();
            assert.equal(
              await form.locator("[name=name]").inputValue(),
              "Fixture Guest",
            );
            let attempt = 0;
            await p.route("**/api/enquiry", async (r) => {
              attempt++;
              await wait(450);
              await r.fulfill(
                attempt === 1
                  ? { status: 503, json: { message: "Fixture unavailable" } }
                  : {
                      status: 200,
                      json: {
                        fixture: true,
                        message: "Preview request complete.",
                      },
                    },
              );
            });
            const send = p
              .getByRole("button", { name: "Send my trip" })
              .filter({ visible: true })
              .first();
            await send.click();
            assert.equal(
              await p.locator('button[form="planner-enquiry"]').isDisabled(),
              true,
            );
            await form.getByRole("alert").waitFor();
            await send.click();
            await p.locator("[data-audit-overlay=trip-sent]").waitFor();
            assert.equal(attempt, 2);
            return {
              attempts: attempt,
              pushes: await p.evaluate(() => window.pushes),
              reference: phone ? "583:8970" : "582:9416",
            };
          },
          true,
        );
        await check("navigation-gallery", async (p) => {
          await p.goto(base + "/properties/amani-safari-lodge");
          const trigger = p.locator(".overview-photos button").first();
          if (phone) {
            const toggle = p.locator(".menu-toggle");
            await toggle.focus();
            await toggle.press("Enter");
            const menu = p.locator("#site-menu[open]");
            assert.ok(await menu.locator("a").count());
            await p.keyboard.press("Escape");
            assert.equal(
              await toggle.evaluate((b) => b === document.activeElement),
              true,
            );
          }
          await trigger.click();
          const count = p.locator(".gallery-control [aria-live]");
          assert.match(await count.innerText(), /^1 of/);
          await p.keyboard.press("ArrowRight");
          assert.match(await count.innerText(), /^2 of/);
          await swipe(p, ".gallery-stage", 280, 90);
          await swipe(p, ".gallery-stage", 90, 280);
          assert.match(await count.innerText(), /^2 of/);
          await p.keyboard.press("Escape");
          await trigger.click();
          assert.match(await count.innerText(), /^1 of/);
          await p.keyboard.press("Escape");
          assert.equal(
            await trigger.evaluate((b) => b === document.activeElement),
            true,
          );
          const status = (
            await p.goto(base + "/verification-missing-page")
          ).status();
          assert.equal(status, 404);
          const home = p.locator('main a[href="/"]').first();
          await home.click();
          await p.waitForURL(base + "/");
          return { http: status, focusReturned: true, swipeReversal: true };
        });
        results.push({ engine, width, height, checks });
        await writeFile(
          out + "/sequences.json",
          JSON.stringify({ revision, results }, null, 2),
        );
        console.log(
          engine,
          width,
          checks.map((c) => c.name + "=" + c.passed).join(" "),
        );
      }
    } finally {
      await browser.close();
    }
  }
  if (results.some((r) => r.checks.some((c) => !c.passed)))
    process.exitCode = 1;
}
