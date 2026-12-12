import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

// The same capture script can open an independent checkout for before/after review.
const project = path.resolve(process.env.VISUAL_ROOT || ".");
const output = path.resolve(process.env.VISUAL_OUTPUT || "test-results/visual");
await mkdir(output, { recursive: true });
const server = await createServer({ root: project, server: { host: "127.0.0.1", port: 0 } });
await server.listen();
const root = "http://127.0.0.1:" + server.httpServer.address().port + "/";
let browser;
try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
  for (const [size, viewport] of Object.entries({ desktop: {width:1200,height:800}, mobile: {width:390,height:844} })) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const open = async hash => {
      await page.goto("about:blank");
      await page.goto(root + hash);
    };
    const shot = async name => {
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      });
      await page.screenshot({ path: path.join(output,size+"-"+name+".png"), animations:"disabled", caret:"hide" });
    };
    for (let id=1; id<=7; id++) {
      await open("#home/"+id);
      await page.locator('.stage[data-playback="static"]').waitFor();
      await shot("home-"+id);
      await open("#edit/"+id);
      await page.locator(".photo-target img").evaluate(i => i.decode());
      await shot("desk-"+id);
    }
    for (const room of ["festivals","birthday","travel"]) {
      await open("#index/"+room);
      await page.locator('.room[data-side="here"] .art-piece img').first().waitFor();
      await shot("gallery-"+room);
    }
    await open("#edit/4");
    await page.locator('[name="message"]').fill("給你一盞燭光 🌟\n生日快樂！");
    await page.locator("#edit-form button[type=submit]").click();
    await page.locator('[name=email]').fill("preview@example.org");
    await page.locator("#envelope-form button[type=submit]").click();
    const image = page.frameLocator(".mail-review iframe").locator("img");
    await image.evaluate(i => i.decode());
    const png = await image.getAttribute("src");
    assert.ok(png.startsWith("data:image/png;base64,"));
    await writeFile(path.join(output,size+"-personalized.png"),Buffer.from(png.split(",")[1],"base64"));
    await shot("mail");
    await open("#view/1?to=小海&message=願你平安&from=遠方");
    await shot("recipient");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    for (let id=1; id<=7; id++) {
      await open("#home/"+id);
      await page.locator(".opening-enter:enabled").waitFor({ timeout:60000 });
      // Show the real held frame beneath the gate, without starting its clock.
      await page.addStyleTag({content:".entrance,.entrance::backdrop{opacity:0!important}"});
      await shot("first-"+id);
      if (id === 5) {
        await page.locator(".opening-enter").click();
        const video = page.locator(".hero .stage video");
        await page.waitForFunction(() => document.querySelector(".hero .stage video")?.currentTime > .1);
        await video.evaluate(async v => {
          v.pause();
          const seeked = new Promise(r=>v.addEventListener("seeked",r,{once:true}));
          v.currentTime = 2;
          await seeked;
        });
        await shot("coast-playing");
      }
    }
    await open("#view/4?message=生日快樂");
    await page.locator(".candle-bow-button").waitFor({ timeout:60000 });
    await shot("candle-sealed");
    await page.locator(".candle-bow-button").click();
    await page.waitForFunction(()=>!document.querySelector(".recipient").classList.contains("candle-sealed"));
    await shot("candle-open");
    await page.emulateMedia({ reducedMotion: "reduce" });
    if (size === "desktop") await page.setViewportSize({ width: 1060, height: 528 });
    await open("#edit/1");
    await page.locator('[name=message]').fill("願你走到哪裡，都有人為你留一盞燈。".repeat(9));
    await shot("long-desk");
    await open("#view/1?message="+encodeURIComponent("祝福與你同行。".repeat(25)));
    await shot("long-recipient");
    await page.close();
    console.log("PASS capture",size);
  }
} finally {
  await browser?.close();
  await server.close();
}
