const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const url = process.env.PREVIEW_URL || "http://127.0.0.1:5173/";

// Compare what the compositor painted with each expected cover. DOM visibility
// alone also passes when an opaque fog layer covers a correctly positioned image.
async function checkCovers(page, section) {
  const room = page.locator('.room[data-side="here"]');
  assert.equal(await room.getAttribute("data-room"), String(section));
  const screenshot = await page.screenshot({
    type: "jpeg",
    quality: 95,
    scale: "css",
  });
  const errors = await room.evaluate(async (room, jpeg) => {
    const blob = await (await fetch("data:image/jpeg;base64," + jpeg)).blob();
    const screen = await createImageBitmap(blob);
    const tile = document.createElement("canvas");
    tile.width = tile.height = 12;
    const ctx = tile.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    function sample(source, x, y, width, height) {
      ctx.drawImage(
        source,
        x + width * 0.1,
        y + height * 0.1,
        width * 0.8,
        height * 0.8,
        0,
        0,
        12,
        12,
      );
      return ctx.getImageData(0, 0, 12, 12).data;
    }
    const errors = [
      ...room.querySelectorAll('[aria-hidden="false"] .art-object img'),
    ].map((img) => {
      const box = img.getBoundingClientRect();
      if (!img.naturalWidth || box.width < 20) return Infinity;
      const actual = sample(screen, box.x, box.y, box.width, box.height);
      const expected = sample(img, 0, 0, img.naturalWidth, img.naturalHeight);
      let error = 0;
      for (let i = 0; i < actual.length; i++) {
        if (i % 4 !== 3) error += Math.abs(actual[i] - expected[i]);
      }
      return error / (12 * 12 * 3);
    });
    screen.close();
    return errors;
  }, screenshot.toString("base64"));
  assert.ok(
    errors.length && errors.every((value) => value < 20),
    "Painted covers mismatch in section " + section + ": " + errors,
  );
}

async function run() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1180, height: 760 },
    });
    async function holdCover(filename) {
      let release;
      const held = new Promise((resolve) => {
        release = resolve;
      });
      await page.route(
        "**/works/" + filename + "/assets/cover.webp",
        async (route) => {
          await held;
          await route.continue();
        },
      );
      return release;
    }
    const releaseBirthday = await holdCover("candle");
    const releaseTravel = await holdCover("camp");
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.locator(".opening-enter:enabled").click({timeout:60000});
    const waitForSection = (index) =>
      page.waitForFunction(
        (index) =>
          document.querySelector(".exhibition")?.dataset.active ===
          String(index),
        index,
      );
    const wheel = (dir) => page.mouse.wheel(0, dir * 110);
    await waitForSection(0);
    // Sample both composited rooms during the first dissolve, before they settle.
    await page.evaluate(() => {
      window.firstTurn = new Promise((resolve) => {
        const deck = document.querySelector(".exhibition");
        const incoming = deck.querySelector('[data-room="1"]');
        let samples = 0, maxEdgeDrift = 0;
        function sample() {
          const opacity = Number(getComputedStyle(incoming).opacity);
          if (deck.dataset.active === "1" && opacity > 0 && opacity < 1) {
            samples++;
            for (const room of [deck.firstElementChild, incoming]) {
              const box = room.getBoundingClientRect();
              maxEdgeDrift = Math.max(maxEdgeDrift, Math.abs(box.x), Math.abs(box.y),
                Math.abs(box.right - innerWidth), Math.abs(box.bottom - innerHeight));
            }
          }
          if (deck.dataset.active === "1" && opacity === 1)
            resolve({ samples, maxEdgeDrift });
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
    });
    await wheel(1);
    await waitForSection(1);
    const turn = await page.evaluate(() => window.firstTurn);
    assert(turn.samples > 0 && turn.maxEdgeDrift < 1,
      "Expected a full-viewport dissolve: " + JSON.stringify(turn));
    console.log("First chapter dissolve:", turn);
    await page.waitForTimeout(750);
    await checkCovers(page, 1);
    await wheel(1);
    await page.waitForTimeout(800);
    await checkCovers(page, 1); // Birthday is still downloading.
    await wheel(-1); // Cancel the pending entry.
    releaseBirthday();
    await page.waitForFunction(
      () =>
        document.querySelector('[data-work="4"] .art-object img').naturalWidth > 0,
    );
    await page.waitForTimeout(700);
    await checkCovers(page, 1);
    for (const [dir, section] of [
      [1, 2],
      [1, 3],
      [-1, 2],
      [-1, 1],
      [1, 2],
      [1, 3],
      [-1, 2],
    ]) {
      await wheel(dir);
      if (dir === 1 && section === 3) {
        await page.waitForTimeout(750);
        if (
          !(await page
            .locator('[data-work="6"] .art-object img')
            .first()
            .evaluate((img) => img.complete))
        ) {
          await checkCovers(page, 2);
          releaseTravel(); // The single wheel input must now finish without another event.
        }
      }
      await waitForSection(section);
      await page.waitForTimeout(700);
      await checkCovers(page, section);
    }
    for (let i = 0; i < 4; i++) {
      await wheel(1);
      await waitForSection(3);
      await wheel(-1);
      await waitForSection(2);
    }
    await page.waitForTimeout(750);
    await checkCovers(page, 2);
    console.log(
      "PASS: cold cover, cancellation, seven section changes and four rapid reversals",
    );
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
