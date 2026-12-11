import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { build, preview } from "vite";
import { chromium } from "playwright";

const dir = "test-results/three-live";
mkdirSync(dir, { recursive: true });
const source = "tests/fixtures/three-live/buoy.js";
function cli(...args) {
  execFileSync(
    process.execPath,
    ["node_modules/three-live/dist/three-live-cli.js", ...args],
    { stdio: "inherit" },
  );
}
cli("validate", source, "--json");
cli(
  "render",
  source,
  "--view=quad",
  "--grid",
  "--annotations",
  "-o",
  dir + "/quad.png",
);
cli("convert", source, "-o", dir + "/buoy.glb");

const config = {
  configFile: false,
  publicDir: false,
  root: path.resolve("tests/fixtures/three-live"),
  base: "/Dearscape/",
  build: { outDir: path.resolve(dir, "site"), assetsInlineLimit: 0 },
};
await build(config);
const server = await preview({
  ...config,
  preview: { port: 0, host: "127.0.0.1" },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  const page = await browser.newPage();
  const url =
    "http://127.0.0.1:" + server.httpServer.address().port + "/Dearscape/";
  const asset = page.waitForResponse(
    (r) => r.url().startsWith(url + "assets/") && r.url().endsWith(".glb"),
  );
  await page.goto(url);
  assert.equal((await asset).status(), 200);
  await page.waitForSelector('canvas[data-mesh="HarborBuoy"]');
  assert.ok(
    Number(await page.locator("canvas").getAttribute("data-triangles")) > 0,
  );
  await page.locator("canvas").screenshot({ path: dir + "/threejs.png" });
  console.log(
    "PASS GLB export, Pages subpath, GLTFLoader, named mesh and WebGL draw",
  );
} finally {
  await browser?.close();
  await server.close();
}
