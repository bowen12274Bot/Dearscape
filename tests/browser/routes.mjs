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
  const fixture = root + "tests/fixtures/new-work/index.html";
  await page.goto(fixture + "#index/birthday");
  await page.locator('.art-piece[data-work="120"][aria-hidden="false"]').click();
  await page.locator('#edit-form a[href="#index/birthday"]').waitFor();
  assert.equal(await page.locator('[name=message]').inputValue(), "來自試件");
  await page.goto(fixture + "#view/120");
  await page.locator('.recipient [data-fixture=sample]').waitFor();
  await page.goto(fixture + "#home/1");
  assert.equal(await page.locator(".scene-dot").count(), 7);
  assert.equal(await page.locator("[data-fixture]").count(), 0);
  console.log("PASS separately registered work: gallery, editor, independent mount and seven featured slots");
  console.log("PASS Back/Forward, gallery selection, numeric origin, legacy mail, unknown work and recipient URL");
} finally {
  await browser?.close();
  await server.close();
}
