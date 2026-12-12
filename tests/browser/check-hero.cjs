const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const url = process.env.PREVIEW_URL || "http://127.0.0.1:5173/";

// Compare the decoded time-zero film frame and its responsive WebP underneath.
async function checkFraming(page) {
  const options = { clip: { x: 0, y: 60, width: page.viewportSize().width, height: 190 } };
  const live = await page.screenshot(options);
  const poster = await page.screenshot({
    ...options,
    style: ".stage video { visibility: hidden !important; }",
  });
  const error = await page.evaluate(async (images) => {
    const pixels = await Promise.all(images.map(async (data) => {
      const img = new Image();
      img.src = "data:image/png;base64," + data;
      await img.decode();
      const canvas = document.createElement("canvas");
      // Compare composition at thumbnail scale. The video compositor and the
      // WebP renderer use different chroma sampling and downscaling filters.
      canvas.width = Math.round(img.width / 4);
      canvas.height = Math.round(img.height / 4);
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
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
    args: process.env.REEL_GPU === "default" ? [] : ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  try {
    const page = await browser.newPage();
    {
      await page.goto(url + "#home/5");
      await page.locator(".opening-enter:enabled").click();
      assert.equal(await page.locator(".scene-dock button").count(), 7);
      assert.equal(await page.locator(".scene-dock a").count(), 1);
      for (const width of [1180, 700, 390]) {
        await page.setViewportSize({ width, height: 760 });
        await page.waitForFunction(() => {
          const video = document.querySelector(".stage video");
          return video?.readyState >= 3 && !video.seeking &&
            (video.videoWidth < video.videoHeight) === (innerWidth < innerHeight);
        });
        await page.locator(".stage video").evaluate(video => video.play());
        await page.waitForFunction(() => document.querySelector(".stage video").currentTime > 0.05);
        await page.locator(".stage video").evaluate(video => {
          video.pause();
          delete video.dataset.firstPresented;
          function presented(now, frame) {
            if (frame.mediaTime === 0) video.dataset.firstPresented = "true";
            else video.requestVideoFrameCallback(presented);
          }
          video.requestVideoFrameCallback(presented);
          video.currentTime = 0;
        });
        await page.waitForFunction(() => {
          const video = document.querySelector(".stage video");
          return video.dataset.firstPresented && !video.seeking && video.paused;
        });
        await checkFraming(page);
      }
    }
    await page.locator(".display-mode").click();
    await page.locator(".next").click();
    const oldCoast = page.locator(".old-frame");
    assert.equal(await oldCoast.evaluate(el => getComputedStyle(el).backgroundPositionX), "60%");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(() => !document.querySelector(".old-frame"));
    assert.equal(await page.locator(".hero .stage").count(), 1);
    assert.equal(await page.locator(".stage").getAttribute("data-landscape"), "camp");
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.keyboard.press("ArrowLeft");
    assert.equal(await page.locator(".old-frame").count(), 0);
    await page.emulateMedia({reducedMotion:"no-preference"});
    for (const selector of [".next", ".prev", '.scene-dot[data-scene="5"]']) {
      const control = page.locator(selector);
      await control.click();
      for (const key of ["ArrowRight", "ArrowLeft"]) {
        const previous = page.url();
        await page.keyboard.press(key);
        assert.notEqual(page.url(), previous);
        const focused = page.locator(":focus");
        assert.equal(await focused.evaluate(el => getComputedStyle(el).outlineStyle), "none");
        if (selector.startsWith(".scene-dot"))
          assert.equal(await focused.getAttribute("aria-current"), "true");
      }
      await page.keyboard.press("F11");
      await page.evaluate(() => document.documentElement.requestFullscreen());
      assert.equal(await control.evaluate(el => getComputedStyle(el).outlineStyle), "none");
      await page.evaluate(() => document.exitFullscreen());
      await page.keyboard.press("Escape");
      assert.equal(await control.evaluate(el => getComputedStyle(el).outlineStyle), "none");
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), "solid");
    }
    console.log("PASS pointer focus across arrow shortcuts and fullscreen, visible focus on Tab");
    await checkContinuousReel(page);
  } finally {
    await browser.close();
  }
}

async function checkContinuousReel(page) {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({width: 560, height: 360});
  let releaseVideo;
  const held = new Promise(resolve => { releaseVideo = resolve; });
  await page.route(/coast-wide[^/]*\.mp4/, async route => {
    await held;
    await route.continue();
  });
  await page.locator(".display-mode").click();
  await page.keyboard.press("ArrowLeft");
  await page.locator(".prev").click();
  await page.locator(".next").click();
  const dot = page.locator('.scene-dot[data-scene="4"]');
  await dot.click();
  await dot.focus();
  await dot.hover();
  const stage = page.locator(".hero .stage");
  await page.locator('.stage[data-landscape="candle"][data-playback="playing"]').waitFor({timeout:60000});
  const nextVideo = page.locator(".hero > .film-slot video");
  await nextVideo.waitFor({state:"attached"});
  const buffered = await nextVideo.elementHandle();
  // The seven-second candle scene ends while the next request is still held.
  await page.locator('.stage[data-landscape="candle"][data-playback="ended"]').waitFor({timeout:60000});
  assert.equal(await stage.getAttribute("data-landscape"), "candle");
  assert.equal(await nextVideo.evaluate(v => v.currentTime), 0);
  await page.evaluate(() => {
    const canvas = document.querySelector(".stage canvas");
    window.reelBlend = null;
    function sample() {
      const outgoing = canvas.closest(".old-frame");
      const video = document.querySelector(".stage video");
      const alpha = outgoing && Number(getComputedStyle(outgoing).opacity);
      if (alpha > 0 && alpha < 1 && video && !video.paused && video.currentTime > 0) {
        window.reelBlend = { opacity: alpha, mediaTime: video.currentTime, ms: performance.now() };
      } else if (canvas.isConnected) requestAnimationFrame(sample);
    }
    sample();
  });
  releaseVideo();
  await page.waitForFunction(v => document.querySelector(".stage video") === v && !v.paused && v.currentTime > 0, buffered);
  await page.waitForFunction(() => window.reelBlend);
  console.log("PASS live canvas over advancing film", await page.evaluate(() => window.reelBlend));
  await page.waitForFunction(() => !document.querySelector(".old-frame"));
  for (const key of ["camp", "case", "winter"]) {
    const selector = '.film-slot[data-work="' + key + '"] canvas';
    const backstage = page.locator(".hero > " + selector);
    await backstage.waitFor({state:"attached", timeout:60000});
    const canvas = await backstage.elementHandle();
    await page.waitForFunction(el => document.querySelector(".stage canvas") === el, canvas, {timeout:90000});
    assert.equal(await stage.getAttribute("data-playback"), "playing");
    assert.equal(await stage.getAttribute("data-landscape"), key);
    console.log("PASS automatically promoted prepared renderer", key);
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.locator('.scene-dot[data-scene="4"]').click();
  await page.locator('.stage[data-landscape="candle"][data-playback="playing"]').waitFor({timeout:60000});
  await page.waitForTimeout(8500);
  assert.equal(await stage.getAttribute("data-landscape"), "candle");
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.locator('.stage[data-landscape="coast"][data-playback="playing"]').waitFor({timeout:60000});
  await page.locator(".display-mode").click();
  assert.equal(await page.locator(".hero .film-slot").count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASS manual selection, slow preload, natural endings, wraparound, reduced motion and cleanup");
}
run().catch(error => { console.error(error); process.exitCode = 1; });
