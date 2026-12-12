// Exercise the built site. Every external request is intercepted before dispatch.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const base = "/Dearscape/";
const outDir = process.argv.includes("--test-build") ? "test-results/mail/site" : "dist";
const server = await preview({ configFile: false, base, build: { outDir }, appType: "mpa", preview: { host: "127.0.0.1", port: 0 } });
const root = "http://127.0.0.1:" + server.httpServer.address().port + base;
let browser;
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome",
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
  const page = await browser.newPage();
  const errors = [], posts = [];
  page.on("pageerror", error => errors.push(error.message));
  let scripts = 0, sdkDown = true, networkDown = false;
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url.startsWith(root) || url.startsWith("data:")) return route.continue();
    if (url === "https://accounts.google.com/gsi/client") {
      scripts++;
      if (sdkDown) return route.abort();
      return route.fulfill({ contentType: "text/javascript", body: `
        window.google = { accounts: { oauth2: {
          initTokenClient(config) { return { requestAccessToken() { window.pendingConsent = config; } }; },
          hasGrantedAllScopes(response, scope) { return response.scope === scope; }
        } } };` });
    }
    if (url === "https://gmail.googleapis.com/gmail/v1/users/me/messages/send") {
      posts.push(route.request().postDataJSON().raw);
      return networkDown ? route.abort() : route.fulfill({ json: { id: "mock" } });
    }
    errors.push("Unexpected external request");
    return route.abort();
  });
  const message = "親愛的你 🏮\nAcross the sea & <home>!";
  await page.goto(root + "mail-test/");
  await page.locator("#config").evaluate(el => { el.open = true; });
  await page.locator("[name=clientId]").fill("");
  await page.locator("[name=siteUrl]").fill("");
  await page.locator("[name=email]").fill("card@example.org");
  await page.locator("[name=message]").fill(message);
  await page.locator("[name=warmth]").fill("0.37");
  const prepare = () => page.getByText("產生寄送預覽", { exact: true }).click();
  const state = value => page.locator('#status[data-state="' + value + '"]').waitFor({ timeout: 90000 });
  await prepare();
  await state("preview");
  assert.ok(await page.locator("#confirm").isDisabled());
  await page.locator("#edit").click();
  await page.locator("[name=siteUrl]").fill("https://example.org/Dearscape/");
  await prepare();
  await state("ready");
  assert.ok(await page.locator("#confirm").isDisabled());
  assert.equal(scripts, 0);
  const frame = page.frameLocator("iframe");
  const image = frame.locator("img");
  await image.evaluate(img => img.decode());
  assert.equal(await image.evaluate(img => img.naturalWidth), 1440);
  const link = new URL(await frame.locator("a").getAttribute("href"));
  const qs = new URLSearchParams(link.hash.split("?")[1]);
  assert.equal(link.pathname, base);
  assert.equal(qs.get("message"), message);
  assert.equal(qs.get("warmth"), "0.37");
  assert.deepEqual([...qs.keys()].sort(), ["from", "message", "to", "warmth"]);
  const recipient = await browser.newPage({ reducedMotion: "reduce" });
  await recipient.route("**/*", route => route.request().url().startsWith(root) ? route.continue() : route.abort());
  await recipient.goto(root + link.hash);
  assert.equal(await recipient.locator(".recipient .wish").textContent(), message);
  assert.equal(await recipient.locator(".recipient h1").textContent(), qs.get("to"));
  assert.equal(await recipient.locator(".recipient .signature").textContent(), "— " + qs.get("from"));
  assert.equal(await recipient.locator(".recipient .caption").getByText("萬家燈火", { exact: true }).count(), 0);
  await recipient.getByRole("link", { name: "也試試看製作自己的賀卡" }).click();
  await recipient.waitForURL(/#home(?:\/\d+)?$/);
  await recipient.close();

  await page.locator("#edit").click();
  await page.locator("[name=clientId]").fill("synthetic.apps.googleusercontent.com");
  await prepare();
  await state("failed");
  assert.equal(scripts, 1);
  sdkDown = false;
  await page.locator("#edit").click();
  await prepare();
  await state("ready");
  assert.equal(await page.evaluate(() => window.pendingConsent), undefined);
  await page.locator("#confirm").click();
  await page.evaluate(() => window.pendingConsent.error_callback({ type: "popup_closed" }));
  await state("cancelled");
  assert.equal(await page.inputValue("[name=message]"), message);
  assert.equal(posts.length, 0);

  for (const expected of ["sent", "unknown"]) {
    networkDown = expected === "unknown";
    await page.locator("#edit").click();
    await prepare();
    await state("ready");
    const expectedPng = (await frame.locator("img").getAttribute("src")).split(",")[1];
    await page.locator("#confirm").click();
    await state("authorizing");
    await page.evaluate(() => {
      document.querySelector("#confirm").click();
      document.querySelector("[name=email]").value = "changed@example.org";
      const config = window.pendingConsent;
      config.callback({ access_token: "synthetic", scope: config.scope, expires_in: 3600 });
    });
    await state(expected);
    const serialized = Buffer.from(posts.at(-1), "base64url").toString("ascii");
    const inline = serialized.match(/Content-Disposition: inline; filename="card.png"\r\n\r\n([A-Za-z\d+/=\r\n]+)\r\n--rel_/);
    assert.ok(inline && inline[1].replaceAll("\r\n", "") === expectedPng, "posted PNG must equal the approved preview");
    assert.ok(await page.locator("#confirm").isDisabled());
  }
  assert.equal(posts.length, 2);
  assert.match(Buffer.from(posts[0], "base64url").toString("ascii"), /\r\nTo: card@example.org\r\n/);
  assert.deepEqual(errors, []);
  console.log("PASS local Pages subpath, PNG/HTML preview, recipient route, SDK failure, cancelled consent, frozen envelope, simulated submission and unknown status. No external requests dispatched.");
} finally {
  await browser?.close();
  await server.close();
}
