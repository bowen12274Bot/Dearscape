import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const root = "http://127.0.0.1:" + server.httpServer.address().port + "/";
  await page.goto(root + "#index/travel");
  const cover = page.locator('.art-piece[data-work="7"][aria-hidden="false"]');
  await cover.click();
  await page.waitForURL("**/#edit/7");
  const back = page.locator('#edit-form a[href="#index/travel"]');
  await back.waitFor();
  await page.goBack();
  await cover.waitFor();
  await page.goForward();
  await back.click();
  await cover.waitFor();
  await page.goto(root + "#home/4");
  await page.locator('.stage[data-landscape=candle][data-playback=static]').waitFor();
  await page.keyboard.press("5");
  await page.locator('#edit-form a[href="#home/4"]').click();
  await page.waitForURL("**/#home/4");
  await page.goto(root + "#mail/999");
  await page.locator('.desk a[href="#edit/1"]').waitFor();
  await page.goto(root + "#view/999?to=&message=早安");
  assert.equal(await page.locator(".recipient .dedication").textContent(), "");
  assert.equal(await page.locator(".recipient .wish").textContent(), "早安");
  console.log("PASS Back/Forward, gallery selection, numeric origin, legacy mail, unknown work and recipient URL");
} finally {
  await browser?.close();
  await server.close();
}
