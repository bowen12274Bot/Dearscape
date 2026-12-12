import assert from "node:assert/strict";
import { chromium } from "playwright";

const order = ["winter", "fireworks", "lantern", "candle", "coast", "camp", "case", "winter"];
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
  args: process.env.REEL_GPU === "swift" ? ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] : [],
});
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 }, reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto((process.env.PREVIEW_URL || "http://127.0.0.1:5173/") + "#home/1");
  await page.locator(".opening-enter:enabled").waitFor({ timeout: 60000 });
  await page.evaluate(() => {
    window.reelHistory = [];
    new MutationObserver(() => {
      const stage = document.querySelector(".hero .stage");
      if (stage?.dataset.playback !== "playing") return;
      const work = stage.dataset.landscape;
      if (window.reelHistory.at(-1)?.work !== work)
        window.reelHistory.push({ work, ms: Math.round(performance.now()) });
    }).observe(document.querySelector(".hero"), { subtree: true, attributes: true, attributeFilter: ["data-playback"] });
  });
  await page.locator(".opening-enter").click();
  for (const [i, work] of order.entries()) {
    await page.waitForFunction(i => window.reelHistory.length > i, i, { timeout: 120000 });
    const entry = await page.evaluate(i => window.reelHistory[i], i);
    assert.equal(entry.work, work);
    console.log(entry.ms, work);
  }
  await page.waitForFunction(() => !document.querySelector(".old-frame"));
  assert.deepEqual(errors, []);
  console.log("PASS complete seven-work reel returned to winter without manual skips");
} finally {
  await browser.close();
}
