import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { build, createServer, preview } from "vite";

const base = "/Dearscape/";
const serverOptions = { host: "127.0.0.1", port: 0 };
const outDir = "test-results/mail/site";
await build({ build: { outDir }, define: {
  "import.meta.env.VITE_GOOGLE_CLIENT_ID": '""', "import.meta.env.VITE_PUBLIC_SITE_URL": '""',
} });
const site = await preview({ configFile: false, base, build: { outDir }, preview: serverOptions });
let browser, configured;
const root = server => "http://127.0.0.1:" + server.httpServer.address().port + base;
const warning = "祝福 & <星光>\nHappy birthday 🎂";
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const exceptions = [];
  page.on("pageerror", e => exceptions.push(e.message));
  const open = async (url, id) => {
    await page.goto(url + "#edit/" + id);
    await page.locator('[name="message"]').fill(warning);
    await page.locator('[name="showFooter"]').setChecked(id % 2 === 0);
    if (id === 3) {
      await page.locator(".photo-target").click();
      await page.locator(".art-picker input[type=file]").setInputFiles("works/coast/assets/poster.webp");
      await page.waitForFunction(() => document.querySelector(".photo-target img").src.startsWith("blob:"));
      const target = page.locator('[data-key="message"]');
      await target.click();
      await target.press("Shift+ArrowUp");
      await page.locator('[data-type="size"]').selectOption("30");
      await page.locator('[data-type="family"]').selectOption("kai");
      await page.locator('[data-type="bold"]').click();
    }
    await page.locator("#edit-form button[type=submit]").click();
    await page.locator('[name="email"]').fill("recipient@example.org");
    await page.locator('[name="subject"]').fill("一封山海來信");
  };
  const dialog = page.locator(".mail-review");
  const frame = dialog.frameLocator("iframe");
  const builtRoot = root(site);
  const external = [];
  await page.route("**/*", route => {
    if (route.request().url().startsWith(builtRoot)) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  mkdirSync("test-results/mail", { recursive: true });
  for (let id = 1; id <= 7; id++) {
    await open(builtRoot, id);
    await page.locator("#envelope-form button[type=submit]").click();
    await page.locator('.mail-review[data-state="preview"]').waitFor();
    const hash = new URL(await frame.locator("a").getAttribute("href")).hash;
    assert.ok(hash.startsWith("#view/" + id + "?"));
    assert.equal(new URLSearchParams(hash.split("?")[1]).get("message"), warning);
    assert.ok(!hash.includes("example.org"));
    assert.equal((await frame.locator("img").getAttribute("alt")).includes("Correspondence Nº"), id % 2 === 0);
    assert.equal(await frame.locator("img").getAttribute("src"),
      await page.locator(".print-surface canvas").evaluate(canvas => canvas.toDataURL("image/png")));
    await frame.locator("img").evaluate(img => img.decode());
    assert.ok(await dialog.locator("[data-send]").isHidden());
    if (id === 4) await page.screenshot({ path: "test-results/mail/editor-preview.jpg" });
    await dialog.locator("[data-act=confirm]").click();
    assert.equal(await page.locator(".recipient .wish").textContent(), warning);
  }
  assert.deepEqual(external, []);
  await page.unrouteAll();

  // Test configured editor wiring with synthetic credentials, no Google connection.
  configured = await createServer({ configFile: false, cacheDir: "test-results/mail/vite", base, server: serverOptions, define: {
    "import.meta.env.VITE_GOOGLE_CLIENT_ID": JSON.stringify("synthetic.apps.googleusercontent.com"),
    "import.meta.env.VITE_PUBLIC_SITE_URL": JSON.stringify("https://example.org/Dearscape/"),
  } });
  await configured.listen();
  const configuredRoot = root(configured);
  const posts = [];
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url.startsWith(configuredRoot)) return route.continue();
    if (url === "https://accounts.google.com/gsi/client") return route.fulfill({
      contentType: "text/javascript", body: `window.google={accounts:{oauth2:{
        initTokenClient(options){return {requestAccessToken(){window.consent=options;}}},
        hasGrantedAllScopes(){return true;}
      }}};`,
    });
    if (url === "https://gmail.googleapis.com/gmail/v1/users/me/messages/send") {
      posts.push(route.request().postDataJSON().raw);
      return route.fulfill({ json: { id: "mock" } });
    }
    external.push(url);
    return route.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await open(configuredRoot, 3);
  assert.equal(await page.evaluate(() => window.consent), undefined);
  await page.locator("[data-authorize]").click();
  await page.evaluate(() => window.consent.error_callback({ type: "popup_closed" }));
  assert.equal(await page.locator("#envelope-form button[type=submit]").isDisabled(),true);
  assert.equal(posts.length, 0);
  await page.locator("[data-card-back]").click();
  assert.equal(await page.locator('[name="message"]').inputValue(), warning);
  await page.locator("#edit-form button[type=submit]").click();
  assert.equal(await page.locator('[name="subject"]').inputValue(),"一封山海來信");
  await page.locator("[data-authorize]").click();
  await page.evaluate(() => window.consent.callback({ access_token: "synthetic", expires_in: 3600 }));
  await page.locator("#envelope-form button[type=submit]").click();
  await page.locator('.mail-review[data-state="ready"]').waitFor();
  const image = (await frame.locator("img").getAttribute("src")).split(",")[1];
  assert.equal(posts.length, 0);
  assert.ok((await dialog.locator(".envelope").innerText()).includes("一封山海來信"));
  await dialog.locator("[data-send]").click();
  await page.locator('.mail-review[data-state="sent"]').waitFor();
  assert.equal(posts.length, 1);
  const mime = Buffer.from(posts[0], "base64url").toString("ascii");
  assert.ok(mime.includes("To: recipient@example.org\r\n"));
  assert.ok(mime.replaceAll("\r\n", "").includes(image));
  assert.deepEqual(exceptions, []);
  assert.deepEqual(external, []);
  console.log("PASS seven editor previews, matching recipients/footer/art, configured mobile editor, cancelled consent, confirmed MIME; all external requests mocked.");
} finally {
  await browser?.close();
  await configured?.close();
  await site.close();
}
