const assert = require("node:assert/strict");
const { mkdirSync } = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const url = process.env.PREVIEW_URL || "http://127.0.0.1:5173/";

async function run() {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || "chrome"});
  try {
    const page = await browser.newPage({viewport:{width:580,height:620}});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    let release;
    const held = new Promise(resolve => { release = resolve; });
    await page.route("**/assets/viaduct.glb", async route => {
      await held;
      await route.continue();
    });
    await page.goto(url, {waitUntil:"domcontentloaded"});
    const button = page.locator(".opening-enter");
    const skip = page.getByRole("button", {name:"這次先看靜態圖片"});
    const staticStage = page.locator('.hero .stage[data-playback="static"]');
    await button.waitFor();
    assert(await button.isDisabled());
    await page.mouse.click(30, 30);
    await page.keyboard.press("2");
    await page.mouse.wheel(0, 200);
    assert.equal(await page.locator(".exhibition").getAttribute("data-active"), "0");
    await skip.click();
    await staticStage.waitFor();
    assert.equal(await page.locator(".entrance, .film-slot").count(), 0);
    release();
    await page.reload({waitUntil:"domcontentloaded"});
    await page.locator('.entrance[data-state="ready"]').waitFor({timeout:60000});
    const stage = page.locator(".hero .stage");
    const first = await stage.getAttribute("data-shot");
    assert(first);
    await page.evaluate(() => {
      window.seenShots = [document.querySelector(".stage").dataset.shot];
      new MutationObserver(records => {
        for (const record of records) {
          if (record.target.dataset.landscape !== "winter") continue;
          const shot = record.target.dataset.shot;
          if (shot && shot !== window.seenShots.at(-1)) window.seenShots.push(shot);
        }
      }).observe(document.querySelector(".stage"), {attributes:true,attributeFilter:["data-shot"]});
    });
    mkdirSync("test-results/entrance", {recursive:true});
    assert(await skip.isVisible());
    await page.screenshot({path:"test-results/entrance/ready.jpg"});
    await page.waitForTimeout(7000); // Longer than the opening shot.
    assert.equal(await stage.getAttribute("data-shot"), first);
    assert.equal(await stage.getAttribute("data-playback"), "ready");
    const started = Date.now();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector(".stage")?.dataset.playback === "playing");
    assert.equal(await stage.getAttribute("data-shot"), first);
    await page.screenshot({path:"test-results/entrance/first-shot.jpg"});
    await page.waitForURL("**/#home/2", {timeout:150000});
    const seconds = (Date.now()-started)/1000;
    assert(seconds >= 25.9);
    const shots = await page.evaluate(() => window.seenShots);
    assert.equal(shots.length, 4);
    console.log("PASS delayed entry, keyboard activation, complete film", shots, seconds.toFixed(1)+"s");

    await page.unroute("**/assets/viaduct.glb");
    await page.route("**/assets/viaduct.glb", route => route.abort());
    await page.goto(url + "#home/1");
    await page.reload({waitUntil:"domcontentloaded"});
    await page.locator('.entrance[data-state="error"]').waitFor();
    await page.locator("[data-retry]").click();
    await page.locator('.entrance[data-state="error"]').waitFor();
    await skip.click();
    await staticStage.waitFor();
    assert.equal(await stage.locator("canvas").count(), 0);
    await page.unroute("**/assets/viaduct.glb");
    await page.reload();
    await page.locator('.entrance[data-state="ready"]').waitFor({timeout:60000});
    await skip.click();
    await staticStage.waitFor();
    let allowModel;
    const slowModel = new Promise(resolve => { allowModel = resolve; });
    await page.route("**/assets/viaduct.glb", async route => {
      await slowModel;
      await route.continue();
    });
    const toggle = page.locator(".display-mode");
    const frame = stage.locator(".first-frame img");
    const clip = { x: 10, y: 75, width: 290, height: 120 };
    const illustration = await page.screenshot({clip});
    const requested = page.waitForRequest("**/assets/viaduct.glb");
    await toggle.click();
    await requested;
    assert(await frame.isVisible());
    assert.equal(await stage.locator("canvas").count(), 0);
    assert.equal(await stage.getAttribute("data-playback"), "preparing");
    assert.notDeepEqual(await page.screenshot({clip}), illustration);
    assert.match(await frame.evaluate(img => img.currentSrc), /first-frame-wide/);
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(() => {
      const img = document.querySelector(".first-frame img");
      return img.complete && img.naturalWidth && img.currentSrc.includes("first-frame-portrait");
    });
    await page.screenshot({path:"test-results/entrance/waiting-for-3d.jpg"});
    await toggle.click();
    allowModel();
    await page.waitForFunction(() => document.querySelector(".stage").dataset.playback === "static");
    assert(await frame.isHidden());
    assert.equal(await stage.locator("canvas").count(), 0);
    await page.locator(".display-mode").click();
    await page.waitForFunction(() => document.querySelector(".stage")?.dataset.playback === "playing");
    assert.equal(await stage.getAttribute("data-shot"), first);
    await page.screenshot({path:"test-results/entrance/playing-after-switch.jpg"});
    await page.locator(".display-mode").click();
    assert.equal(await stage.locator("canvas").count(), 0);
    await page.reload();
    await staticStage.waitFor();
    assert.equal(await page.locator(".entrance, .film-slot, .first-frame").count(), 0);
    await toggle.click();
    await page.reload({waitUntil:"domcontentloaded"});
    await page.locator(".entrance[open]").waitFor();
    assert.deepEqual(errors, []);
    console.log("PASS failed model, retry, persistent static selection and live mode switch");
    console.log("PASS visible opening frame before model delivery, responsive portrait framing and cancellation");
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
