import assert from "node:assert/strict";
import { chromium } from "playwright";

const root = process.env.PREVIEW_URL || "http://127.0.0.1:5173/";
const defaults = ["親愛的你", "願這座小鎮的燈火，陪你度過溫暖的冬夜。", "遠方的朋友"];
const personal = { to: "阿晴", message: "海風與你 🌙\n新的一年平安", from: "遠方 🎁" };
const cases = [
  ["", defaults],
  ["?to=小海", ["小海", defaults[1], defaults[2]]],
  ["?to=&from=&message=", ["", "", ""]],
  ["?" + new URLSearchParams(personal), [personal.to, personal.message, personal.from]],
  ["?" + new URLSearchParams({ to: "林".repeat(42), message: "海".repeat(181), from: "周".repeat(41) }),
    ["林".repeat(40), "海".repeat(180), "周".repeat(40)]],
];
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  for (const editedId of [0, 1, 5]) {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    if (editedId) {
      await page.goto(root + "#edit/" + editedId);
      for (const field of ["to", "message", "from"])
        await page.locator('[name="' + field + '"]').fill("尚未寄出的草稿");
    }
    for (const [query, expected] of cases) {
      // Keep the document and its in-memory editor history alive across routes.
      await page.goto(root + "#view/1" + query);
      const got = await page.locator(".recipient .caption").evaluate(el =>
        [".dedication", ".wish", ".signature"].map(s => el.querySelector(s).textContent));
      assert.deepEqual(got, [expected[0], expected[1], "— " + expected[2]], "edit history " + editedId + " / " + query);
    }
    await page.close();
  }
  console.log("PASS 15 recipient deep links across clean, same-work and other-work edit histories");
} finally {
  await browser.close();
}
