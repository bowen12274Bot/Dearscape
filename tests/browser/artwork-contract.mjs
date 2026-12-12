import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/contract-host", route => route.fulfill({ contentType: "text/html", body: '<main style="width:100vw;height:100vh"></main>' }));
  await page.goto("http://127.0.0.1:" + server.httpServer.address().port + "/contract-host");
  const ids = await page.evaluate(async () => (await import("/works/catalog.js")).featured.map(w => w.id));
  assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 7]);
  for (const id of ids) {
    const result = await page.evaluate(async id => {
      const { featured } = await import("/works/catalog.js");
      const work = featured.find(w => w.id === id);
      for (const key of ["num","key","title","en","occasion","wish","ink","accent","pigments","loadScene","firstFrame","cover","art"])
        if (!work[key]) throw Error(work.key + " missing " + key);
      for (const src of [work.cover, work.art, work.firstFrame.wide, work.firstFrame.portrait]) {
        const picture = new Image();
        picture.src = src;
        await picture.decode();
      }
      const module = await work.loadScene();
      const host = document.querySelector("main");
      const controller = new AbortController();
      const scene = await module.prepareScene(host, work, { signal: controller.signal });
      const medium = host.querySelector("canvas,video");
      const ready = medium instanceof HTMLVideoElement ? medium.paused && medium.currentTime === 0 && medium.readyState >= 2 : medium?.width > 0 && medium?.height > 0;
      const ending = scene.hasEnding;
      scene.dispose(); // Leave a ready film before start.
      scene.dispose();
      const clear = !host.querySelector("video,canvas");
      const stop = module.mountScene(host, work);
      stop(); // Leave even if recipient preparation is still pending.
      stop();
      return { ready, ending, clear, recipientClosed: typeof stop === "function" };
    }, id);
    assert.deepEqual(result, { ready: true, ending: true, clear: true, recipientClosed: true });
    console.log("PASS prepared, closed before play and recipient unmounted", id);
  }
  await page.evaluate(async () => {
    const { FilmSlot } = await import("/src/features/home/film-slot.js");
    const parent = document.querySelector("main");
    const slotFor = prepareScene => new FilmSlot({ key: "test", loadScene: async () => ({ prepareScene }) }, parent);
    let arrived, resolveScene, disposed = 0;
    const begun = new Promise(resolve => { arrived = resolve; });
    const late = slotFor(() => new Promise(resolve => { resolveScene = resolve; arrived(); }));
    const pending = late.prepare();
    await begun;
    late.dispose();
    resolveScene({ dispose() { disposed++; } });
    await pending;
    if (disposed !== 1 || late.host.isConnected || late.scene) throw Error("Late scene escaped cancellation");
    const failed = slotFor(async () => { throw Error("Unavailable fixture"); });
    await failed.prepare();
    if (failed.state !== "failed" || failed.host.isConnected) throw Error("Failed slot retained");
    const work = (await import("/works/catalog.js")).featured.find(w => w.key === "coast");
    const module = await work.loadScene();
    const controller = new AbortController();
    const scene = await module.prepareScene(parent, work, { signal: controller.signal });
    const video = parent.querySelector("video");
    scene.start();
    await new Promise(resolve => video.addEventListener("playing", resolve, { once: true }));
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
    if (!video.paused) throw Error("Hidden film still playing");
    delete document.hidden;
    const resumed = new Promise(resolve => video.addEventListener("playing", resolve, { once: true }));
    document.dispatchEvent(new Event("visibilitychange"));
    await resumed;
    controller.abort();
    if (video.isConnected || video.hasAttribute("src")) throw Error("Video source still attached");
  });
  assert.deepEqual(errors, []);
  console.log("PASS cancellation, late disposal, prepare failure, simulated visibility pause/resume and video unload");
} finally {
  await browser?.close();
  await server.close();
}
