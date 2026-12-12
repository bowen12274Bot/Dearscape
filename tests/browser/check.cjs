const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const url = process.env.PREVIEW_URL || "http://127.0.0.1:5173/";
const dest = path.resolve("test-results/browser");
fs.mkdirSync(dest, { recursive: true });
const results = [];
const ok = (label) => {
  results.push(label);
  console.log("PASS " + label);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function run() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  await ctx.addInitScript(() => {
    window.drawCount = 0;
    for (const k of ["drawArrays", "drawElements"]) {
      const original = WebGL2RenderingContext.prototype[k];
      WebGL2RenderingContext.prototype[k] = function (...args) {
        window.drawCount++;
        return original.apply(this, args);
      };
    }
  });
  const active = (page = p) => page.locator('.room[data-side="here"]');
  const room = (i, page = p) =>
    page.waitForFunction(
      (i) =>
        document.querySelector(".exhibition")?.dataset.active === String(i),
      i,
    );
  const fig = (id, page = p) =>
    active(page).locator(`.art-piece[data-work="${id}"][aria-hidden="false"]`);
  const state = async (ids, focus, mode = "auto", page = p) => {
    await page
      .waitForFunction(
        ([v, f, m]) => {
          const el = document.querySelector('.gallery-room[data-side="here"]');
          return (
            el?.dataset.visible === v &&
            el.dataset.focus === String(f) &&
            el.dataset.mode === m
          );
        },
        [ids.join(","), focus, mode],
      )
      .catch(async (err) => {
        console.error(
          "Expected",
          ids,
          focus,
          mode,
          "saw",
          await active(page).evaluate((el) => ({ ...el.dataset })),
        );
        throw err;
      });
  };
  const shot = async (name, page = p) => {
    await page.mouse.move(3, 3);
    await page.evaluate(() =>
      Promise.all(
        document.getAnimations().map((a) => a.finished.catch(() => {})),
      ),
    );
    await page.screenshot({
      path: path.join(dest, name + ".jpg"),
      quality: 90,
    });
  };
  const next = async (page = p) => {
    await page.keyboard.press("ArrowRight");
    await sleep(550);
  };
  try {
    await p.goto(url);
    await room(0);
    await p.waitForFunction(
      () => document.querySelector(".stage canvas")?.style.opacity === "1",
    );
    assert.equal(await p.locator(".scene-dot").count(), 7);
    await shot("01-home");
    await p.locator(".next").click();
    assert.match(await active().locator("h1").innerText(), /璀璨/);
    await p.keyboard.press("ArrowLeft");
    await p.waitForFunction(
      () => document.querySelector(".stage canvas")?.style.opacity === "1",
    );
    await p.locator(".scene-dots").hover();
    await p.locator(".descend").click();
    await room(1);
    await state([1, 2, 3], 1);
    assert.equal(await p.locator(".gallery-room .folio").count(), 0);
    await shot("02-festivals");
    let count = await p.evaluate(() => drawCount);
    await sleep(400);
    assert.equal(await p.evaluate(() => drawCount), count);
    assert.equal(await p.locator(".hero canvas").count(), 0);
    ok("A1/F1 · hero, dots, both arrows, explore, WebGL drawn then released");
    const cover = await fig(1).locator(".art-object").boundingBox();
    assert(Math.abs(cover.width / cover.height - 2 / 3) < 0.002);
    const unhovered = fig(3).locator(".eye");
    assert.equal(
      await unhovered.evaluate((e) => getComputedStyle(e).opacity),
      "0",
    );
    await fig(3).locator(".pin-art").hover();
    await p.waitForFunction(
      (el) => Number(getComputedStyle(el).opacity) === 0.78,
      await unhovered.elementHandle(),
      { timeout: 2500 },
    );
    await state([1, 2, 3], 1);
    const hoveredArt = await fig(3).locator(".art-object").elementHandle();
    assert.equal(await hoveredArt.evaluate((el) => getComputedStyle(el).translate), "0px -2px");
    await p.mouse.down();
    await p.waitForFunction((el) => getComputedStyle(el).translate === "0px 2px", hoveredArt);
    await p.mouse.up();
    await state([1, 2, 3], 3, "pinned");
    assert.match(p.url(), /#index/);
    await p.mouse.move(2, 2);
    await p.waitForFunction(
      (el) => getComputedStyle(el).opacity === "0",
      await unhovered.elementHandle(),
      { timeout: 2500 },
    );
    await shot("02-festivals-pinned");
    assert.equal(await hoveredArt.evaluate((el) => getComputedStyle(el, "::after").opacity), "1");
    assert.equal(await fig(1).locator(".art-object").evaluate((el) => getComputedStyle(el, "::after").opacity), "0");
    const selectedButton = fig(3).locator(".pin-art");
    async function checkPointerSelection(fullscreen) {
      assert.equal(await p.evaluate(() => !!document.fullscreenElement), fullscreen);
      assert.equal(await selectedButton.evaluate((el) => document.activeElement === el), true);
      assert.equal(await selectedButton.evaluate((el) => getComputedStyle(el).outlineStyle), "none");
      assert.equal(await hoveredArt.evaluate((el) => getComputedStyle(el, "::after").opacity), "1");
      assert.equal(await unhovered.evaluate((el) => getComputedStyle(el).pointerEvents), "none");
      await state([1, 2, 3], 3, "pinned");
    }
    await p.keyboard.press("F11");
    await p.evaluate(() => document.documentElement.requestFullscreen());
    await checkPointerSelection(true);
    await p.evaluate(() => document.exitFullscreen());
    await p.keyboard.press("Escape");
    await checkPointerSelection(false);
    await p.keyboard.press("Tab");
    assert.equal(await unhovered.evaluate((el) => document.activeElement === el), true);
    await p.keyboard.press("Shift+Tab");
    assert.equal(await selectedButton.evaluate((el) =>
      document.activeElement === el && getComputedStyle(el).outlineStyle === "solid"), true);
    ok("Fullscreen round trip retains the pointer selection border; Tab restores the keyboard focus ring");
    await fig(2).locator(".pin-art").hover();
    await fig(2).locator(".eye").hover();
    await p.waitForFunction((el) => getComputedStyle(el).opacity === "1", await fig(2).locator(".eye").elementHandle());
    await p.screenshot({ path: path.join(dest, "02-festivals-eye.jpg"), quality: 90 });
    await fig(2).locator(".eye").click();
    await p.locator(".letter").waitFor();
    assert.match(p.url(), /#mail\/2$/);
    await p.goBack();
    await room(1);
    await state([1, 2, 3], 3, "pinned");
    await fig(1).locator(".pin-art").dblclick();
    await p.locator(".letter").waitFor();
    assert.match(p.url(), /#mail\/1$/);
    await p.goBack();
    await room(1);
    ok(
      "D1–6 · eye hover/leave/hover on eye, single pin, eye destination, double-click and one-step Back",
    );
    await p.mouse.move(720, 420);
    await Promise.all(
      Array.from({ length: 14 }, (_, n) =>
        sleep(n * 8).then(() => p.mouse.wheel(0, 36)),
      ),
    );
    await room(2);
    await shot("03-birthday");
    await sleep(650);
    assert.equal(await active().locator("[data-shift]:visible").count(), 0);
    const solo = await fig(4).boundingBox();
    assert(Math.abs(solo.x + solo.width / 2 - 720) < 2);
    await p.mouse.wheel(0, 95);
    await room(3);
    await shot("04-travel");
    await p.mouse.wheel(0, -95);
    await room(2);
    await p.mouse.wheel(0, 95);
    await room(3);
    await sleep(680);
    assert.equal(await active().count(), 1);
    const panel = await active().boundingBox();
    assert(Math.abs(panel.y) < 1 && Math.abs(panel.height - 900) < 1);
    ok(
      "A2–6/B1–3 · full-page wheel, sustained burst, reversed transition, 2:3 plates, single work centered",
    );
    await p.keyboard.press("5");
    await room(3);
    for (let i = 2; i >= 0; i--) {
      await p.keyboard.press("ArrowUp");
      await room(i);
    }
    await p.waitForFunction(
      () => document.querySelector(".hero canvas")?.style.opacity === "1",
    );
    ok(
      "A3/F1 · returned through all rooms, home restored WebGL, gallery ignored numeric shortcut",
    );
    for (let n = 1; n <= 7; n++) {
      await p.goto(url + "#home/1");
      await room(0);
      await p.keyboard.press(String(n));
      await p.locator(".letter").waitFor();
      assert.match(p.url(), new RegExp("#mail/" + n + "$"));
    }
    ok("D7 · all seven original numeric destinations");
    await p.goto(
      url + "tests/fixtures/gallery.html?galleryTest=5#index/festivals",
    );
    await room(1);
    await state([101, 102, 103], 101);
    await next();
    await state([102, 103, 104], 102);
    await fig(104).locator(".pin-art").click();
    await state([102, 103, 104], 104, "pinned");
    const before = await active().evaluate((el) => el.dataset.pigment);
    const sameNode = await fig(104).elementHandle();
    await next();
    await state([103, 104, 105], 104, "pinned");
    await next();
    await state([104, 105, 101], 104, "pinned");
    assert(
      await sameNode.evaluate(
        (el) => el.isConnected && el.dataset.work === "104",
      ),
    );
    assert.equal(await active().evaluate((el) => el.dataset.pigment), before);
    await shot("05-wrap-pinned");
    await next();
    await state([105, 101, 102], 105);
    await next();
    await state([101, 102, 103], 101);
    await next();
    await state([102, 103, 104], 102);
    ok(
      "C1–8 · specified five-work sequence, pinned node survives seam, unpins on exit and stays auto on re-entry",
    );
    await p.locator('.room[data-side="here"] [data-shift="-1"]').click();
    await sleep(550);
    await state([101, 102, 103], 101);
    // Sample a real actor through the backward wrap. All displayed frames must be monotone with three covers across the track.
    const measure = p.evaluate(
      () =>
        new Promise((resolve) => {
          const host = document.querySelector('.room[data-side="here"]'),
            plate = host.querySelector(
              '[data-work="101"][aria-hidden="false"]',
            );
          const samples = [],
            start = performance.now(),
            bounds = host
              .querySelector(".gallery-window")
              .getBoundingClientRect();
          function take(t) {
            const nodes = [...host.querySelectorAll(".art-piece")].map((n) =>
              n.getBoundingClientRect(),
            );
            const sorted = nodes.sort((a, b) => a.left - b.left);
            const continuous =
              sorted[0].left <= bounds.left &&
              sorted.at(-1).right >= bounds.right &&
              sorted.every(
                (r, i) => !i || r.left - sorted[i - 1].right <= 61,
              ) &&
              [...host.querySelectorAll(".art-piece img")].every(
                (img) => img.complete && img.naturalWidth > 0,
              );
            samples.push([
              plate.getBoundingClientRect().x,
              nodes.length,
              continuous,
            ]);
            if (t - start < 750) requestAnimationFrame(take);
            else resolve(samples);
          }
          requestAnimationFrame(take);
        }),
    );
    await p.keyboard.press("ArrowLeft");
    const samples = await measure;
    await state([105, 101, 102], 105);
    assert(samples.length >= 4);
    assert(samples.every((s, i) => i === 0 || s[0] >= samples[i - 1][0] - 0.6));
    assert(samples.at(-1)[0] - samples[0][0] > 100);
    assert(samples.every((s) => s[1] >= 5 && s[1] <= 7 && s[2]));
    await p.keyboard.press("ArrowRight");
    await sleep(100);
    for (const key of [
      "ArrowRight",
      "ArrowLeft",
      "ArrowRight",
      "ArrowRight",
      "ArrowLeft",
    ])
      await p.keyboard.press(key);
    await sleep(650);
    await state([102, 103, 104], 102);
    await p.mouse.wheel(105, 0);
    await sleep(570);
    await state([103, 104, 105], 103);
    await room(1);
    ok(
      "B5–7/F3 · directional wrap sampled across frames, rapid retarget, horizontal wheel isolated",
    );
    await fig(104).locator(".pin-art").click();
    await sleep(120);
    const opacity = await active()
      .locator(".atmosphere canvas")
      .last()
      .evaluate((el) => Number(getComputedStyle(el).opacity));
    assert(opacity > 0 && opacity < 1);
    await fig(105).locator(".pin-art").click();
    await state([103, 104, 105], 105, "pinned");
    await active()
      .locator(".atmosphere canvas")
      .last()
      .evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    assert.equal(await active().getAttribute("data-pigment"), "coast");
    assert.equal(
      await active()
        .locator(".atmosphere canvas")
        .last()
        .evaluate((el) => Number(getComputedStyle(el).opacity)),
      1,
    );
    ok(
      "C9–10 · interpolated fog colors interrupted by second pin and settled on latest work",
    );
    for (const n of [1, 2, 3, 10]) {
      await p.goto(
        url +
          "tests/fixtures/gallery.html?galleryTest=" +
          n +
          "#index/festivals",
      );
      await room(1);
      assert.equal(
        (await active().getAttribute("data-visible")).split(",").length,
        Math.min(n, 3),
      );
      if (n === 10) {
        const cdp = await ctx.newCDPSession(p);
        const listeners = async () => {
          const counts = [];
          for (const exp of [
            "window",
            "document.querySelector('.exhibition')",
          ]) {
            const { result } = await cdp.send("Runtime.evaluate", {
              expression: exp,
            });
            counts.push(
              (
                await cdp.send("DOMDebugger.getEventListeners", {
                  objectId: result.objectId,
                  depth: 0,
                })
              ).listeners.length,
            );
            await cdp.send("Runtime.releaseObject", {
              objectId: result.objectId,
            });
          }
          return counts;
        };
        const initialListeners = await listeners();
        for (let i = 0; i < 12; i++) await p.keyboard.press("ArrowRight");
        await sleep(620);
        await state([103, 104, 105], 103);
        for (let i = 0; i < 10; i++) {
          await p.keyboard.press("ArrowDown");
          await p.keyboard.press("ArrowUp");
        }
        await room(1);
        await sleep(700);
        assert((await p.locator(".art-piece").count()) < 22);
        assert.deepEqual(await listeners(), initialListeners);
        await p.waitForFunction(
          () =>
            document.getAnimations().every((a) => a.playState !== "running"),
          null,
          { timeout: 2000 },
        );
        await cdp.detach();
        await p.keyboard.press("ArrowRight");
        await sleep(600);
        await state([104, 105, 106], 104);
        await p.setViewportSize({ width: 800, height: 680 });
        await state([104, 105], 104);
        await p.setViewportSize({ width: 390, height: 844 });
        await state([104], 104);
        await p.setViewportSize({ width: 1440, height: 900 });
        await state([104, 105, 106], 104);
        await fig(106).locator(".pin-art").dblclick();
        await p.locator(".letter").waitFor();
        assert.match(p.url(), /#mail\/106$/);
        assert.match(await p.locator(".still-title h2").innerText(), /測試 06/);
      }
    }
    ok(
      "B4/F2–5 · counts 1,2,3,5,10, 10 repeated section round trips, bounded DOM, 3/2/1 resize, fixture preview identity",
    );
    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
    });
    const m = await mobile.newPage();
    m.on("pageerror", (e) => errors.push(e.message));
    const cdp = await mobile.newCDPSession(m);
    const touch = async (type, points) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map(([x, y], id) => ({
          x,
          y,
          id,
          radiusX: 3,
          radiusY: 3,
        })),
      });
    const swipe = async (x1, y1, x2, y2) => {
      await touch("touchStart", [[x1, y1]]);
      for (let n = 1; n <= 5; n++) {
        await touch("touchMove", [
          [x1 + ((x2 - x1) * n) / 5, y1 + ((y2 - y1) * n) / 5],
        ]);
        await sleep(12);
      }
      await touch("touchEnd", []);
      await sleep(630);
    };
    await m.goto(url);
    await room(0, m);
    await swipe(160, 590, 149, 260);
    await room(1, m);
    await state([1], 1, "auto", m);
    await shot("06-mobile-festivals", m);
    assert.equal(await active(m).locator(".eye:visible").count(), 0);
    const mobileCover = await fig(1, m).locator(".art-object").elementHandle();
    const mobileBox = await mobileCover.boundingBox();
    await touch("touchStart", [[mobileBox.x + mobileBox.width / 2, mobileBox.y + mobileBox.height / 2]]);
    await m.waitForFunction((el) => getComputedStyle(el).translate === "0px 2px", mobileCover, { timeout: 2000 });
    await touch("touchEnd", []);
    await state([1], 1, "pinned", m);
    await swipe(275, 400, 85, 422);
    await state([2], 2, "auto", m);
    await room(1, m);
    await swipe(281, 401, 79, 420);
    await swipe(279, 402, 82, 418);
    await state([1], 1, "auto", m);
    await swipe(171, 605, 184, 225);
    await room(2, m);
    await swipe(180, 600, 153, 225);
    await room(3, m);
    await shot("07-mobile-travel", m);
    const art = await fig(5, m).locator(".pin-art").boundingBox(),
      x = Math.round(art.x + art.width / 2),
      y = Math.round(art.y + art.height / 2);
    await m.touchscreen.tap(x, y);
    await sleep(75);
    await m.touchscreen.tap(x, y);
    await m.locator(".letter").waitFor();
    assert.match(m.url(), /#mail\/5$/);
    assert.equal(await m.evaluate(() => visualViewport.scale), 1);
    await m.goBack();
    await room(3, m);
    await swipe(175, 260, 161, 645);
    await room(2, m);
    assert.equal(
      await m.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    ok(
      "E1–6 · touch input, eye absent, single/double tap, horizontal wrap, diagonal axis separation, vertical reverse, scale=1 after double tap",
    );
    await touch("touchStart", [
      [150, 370],
      [230, 410],
    ]);
    for (let n = 1; n <= 9; n++) {
      await touch("touchMove", [
        [150 - 9 * n, 370 - 7 * n],
        [230 + 9 * n, 410 + 7 * n],
      ]);
      await sleep(30);
    }
    await touch("touchEnd", []);
    await m.waitForFunction(() => visualViewport.scale > 1.15);
    await room(2, m);
    ok("E7 · browser pinch zoom remained available inside the exhibition");
    await mobile.close();
    await p.goto(url + "#home/2");
    await room(0);
    await p.waitForFunction(
      () =>
        document.querySelector('.scene-dot[aria-current="true"]')?.dataset
          .scene === "3",
      null,
      { timeout: 14000 },
    );
    ok("A1 · live home carousel advanced automatically");
    assert.deepEqual(errors, []);
    ok(
      "No application exceptions or failed desktop asset responses in exercised paths",
    );
    fs.writeFileSync(
      path.join(dest, "browser-results.json"),
      JSON.stringify(
        {
          browser: browser.version(),
          desktop: "1440x900",
          mobile: "390x844 Chromium touch emulation",
          results,
        },
        null,
        2,
      ),
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
