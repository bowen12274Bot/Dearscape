const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const url = process.env.PREVIEW_URL || "http://127.0.0.1:5173/";

// Compare the same part of the illustrated sky with and without the live layer.
// Small flakes, texture filtering and the moving foreground should not affect framing.
async function checkFraming(page) {
  const options = { clip: { x: 0, y: 60, width: page.viewportSize().width, height: 190 } };
  const live = await page.screenshot(options);
  const poster = await page.screenshot({
    ...options,
    style: ".stage canvas { visibility: hidden !important; }",
  });
  const error = await page.evaluate(async (images) => {
    const pixels = await Promise.all(images.map(async (data) => {
      const img = new Image();
      img.src = "data:image/png;base64," + data;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(0, 0, img.width, img.height).data;
    }));
    let difference = 0;
    for (let i = 0; i < pixels[0].length; i++)
      difference += Math.abs(pixels[0][i] - pixels[1][i]);
    return difference / (pixels[0].length * 0.75);
  }, [live, poster].map((image) => image.toString("base64")));
  console.log(page.url(), page.viewportSize().width, "poster/live RGB error", error.toFixed(2));
  assert(error < 4, "The live scene no longer aligns with its poster");
}

async function run() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  try {
    const page = await browser.newPage();
    {
      await page.goto(url + "#home/5");
      await page.locator(".opening-enter:enabled").click();
      await page.waitForFunction(() => document.querySelector(".stage canvas")?.style.opacity === "1");
      for (const width of [1180, 700, 390]) {
        await page.setViewportSize({ width, height: 760 });
        await page.waitForTimeout(450);
        await checkFraming(page);
      }
    }
    await page.locator(".next").click();
    const oldCoast = page.locator(".old-frame");
    assert.equal(await oldCoast.evaluate(el => getComputedStyle(el).backgroundPositionX), "60%");
    for (const selector of [".next", '.scene-dot[data-scene="5"]']) {
      const control = page.locator(selector);
      await control.click();
      await page.keyboard.press("F11");
      await page.evaluate(() => document.documentElement.requestFullscreen());
      assert.equal(await control.evaluate(el => getComputedStyle(el).outlineStyle), "none");
      await page.evaluate(() => document.exitFullscreen());
      await page.keyboard.press("Escape");
      assert.equal(await control.evaluate(el => getComputedStyle(el).outlineStyle), "none");
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), "solid");
    }
    console.log("PASS hero control focus after fullscreen and Tab");
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
