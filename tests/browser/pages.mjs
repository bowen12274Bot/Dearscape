// Exercise the files that will actually be uploaded, under a project-site prefix.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {preview} from 'vite';
import {chromium} from 'playwright';

const base = '/Dearscape/';
const server = await preview({configFile:false, appType:'mpa', base, preview:{host:'127.0.0.1', port:0}});
let browser;
try {
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + base;
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome', args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  const errors = [];
  const requests = [];
  page.on('response', response => {
    if (response.url().startsWith('http')) {
      requests.push(response.url());
      if (response.status() >= 400) errors.push(response.url());
    }
  });
  page.on('pageerror', err => errors.push(err.message));
  mkdirSync('test-results/pages',{recursive:true});
  for (const id of [1,2,3,4,5,6,7]) {
    await page.goto(url + '#home/' + id);
    if (id === 1) await page.locator('.opening-enter:enabled').click({timeout:60000});
    await page.waitForFunction(id => location.hash === '#home/' + id &&
      (id === 5 ? document.querySelector('.stage video')?.readyState >= 3 :
        document.querySelector('.stage canvas')?.style.opacity === '1'), id, {timeout:60000});
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({path:'test-results/pages/home-' + id + '.jpg'});
  }
  await page.keyboard.press('5');
  await page.locator('.letter').waitFor();
  await page.locator('.primary').click();
  await page.locator('[name="message"]').fill('靜態子路徑測試');
  await page.locator('#edit-form .primary').click();
  await page.locator('[name="email"]').fill('prototype@example.org');
  await page.locator('#envelope-form .primary').click();
  await page.locator('[data-act="confirm"]').click();
  await page.locator('.recipient').waitFor();
  await page.reload();
  assert.equal(await page.locator('.wish').innerText(), '靜態子路徑測試');
  await page.goto(url + '#index/travel');
  const images = page.locator('.room[data-side="here"] [aria-hidden="false"] .art-object img');
  await images.first().waitFor();
  assert.equal(await images.count(), 3);
  await images.evaluateAll(nodes => Promise.all(nodes.map(img => img.decode())));
  assert.ok(requests.some(request => request.endsWith('.woff')));
  assert.ok(requests.every(request => request.startsWith(url)));
  assert.ok(requests.every(request => !/three-live|fixtures|review|authoring/.test(request)));
  assert.deepEqual(errors, []);
  console.log('PASS production subpath, six WebGL works, coast film, fonts/covers, mail editing and recipient deep link');
} finally {
  await browser?.close();
  await server.close();
}
