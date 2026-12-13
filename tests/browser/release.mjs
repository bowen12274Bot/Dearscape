import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { preview } from "vite";

const files = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter(file => file.isFile())
  .map(file => path.relative("dist", path.join(file.parentPath, file.name)).split(path.sep).join("/"));
const pages = ["index.html", "privacy.html", "terms.html"];
assert.deepEqual(files.filter(file => file.endsWith(".html")).sort(), pages);
const licensed = ["licenses/Iansui-OFL.txt", "licenses/three-MIT.txt"];
for (const file of ["favicon.svg", ...licensed])
  assert.deepEqual(await readFile("dist/" + file), await readFile("public/" + file));
const assets = files.filter(file => file.startsWith("assets/"));
const reachable = new Set(["index.html", "favicon.svg", ...licensed]);
for (const page of pages.slice(1)) {
  const body = await readFile("dist/" + page, "utf8");
  assert.ok(body.includes('href="./policy.css"'));
  reachable.add(page);
  reachable.add("policy.css");
}
for (const file of reachable) {
  if (!/\.(html|css|js)$/.test(file)) continue;
  const text = await readFile("dist/" + file, "utf8");
  for (const asset of assets) if (text.includes(path.posix.basename(asset))) reachable.add(asset);
}
assert.deepEqual(files.filter(file => !reachable.has(file)), [], "Unreachable files in the upload directory");

const base = "/Dearscape/";
const server = await preview({ configFile: false, base, appType: "mpa", preview: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  const root = "http://127.0.0.1:" + server.httpServer.address().port + base;
  assert.equal((await fetch(root + "mail-test/")).status, 404);
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("response", r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.route(/^https?:/, route => {
    if (route.request().url().startsWith(root)) return route.continue();
    errors.push("Unexpected external request");
    return route.abort();
  });
  await page.goto(root);
  await page.locator('.stage[data-playback="static"]').waitFor();
  assert.equal(await page.locator(".scene-dot").count(), 7);
  for (const [label, file] of [["隱私權政策", "privacy.html"], ["服務條款", "terms.html"]]) {
    const link = page.getByRole("link", { name: label, exact: true });
    await link.click();
    assert.equal(page.url(), root + file);
    assert.equal(await page.locator("h1").textContent(), label);
    await page.getByRole("link", { name: "回到 Dearscape" }).click();
  }
  await page.goto(root + "#index/travel");
  const covers = page.locator('.room[data-side="here"] .art-piece[aria-hidden="false"] img');
  await covers.first().waitFor();
  await covers.evaluateAll(nodes => Promise.all(nodes.map(img => img.decode())));
  await covers.first().click();
  await page.locator("#edit-form").waitFor();
  await page.goto(root + "#view/5?message=" + encodeURIComponent("海風 🌊"));
  assert.equal(await page.locator(".recipient .wish").textContent(), "海風 🌊");
  assert.deepEqual(errors, []);
  console.log("PASS production artifact, licenses, reachable assets, local QA 404 and project-site browser navigation");
} finally {
  await browser?.close();
  await server.close();
}
