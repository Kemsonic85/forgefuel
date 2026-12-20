import {chromium} from 'playwright';
import {preview} from 'vite';
import assert from 'node:assert/strict';
const server = await preview({configFile:false,base:'/forgefuel/',build:{outDir:'dist-demo'},preview:{host:'127.0.0.1',port:4173,strictPort:true}});
const browser = await chromium.launch();
const url = 'http://127.0.0.1:4173/forgefuel/';
async function open() {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  page.on('pageerror', error=>console.error(error));
  page.on('console', msg=>console.log(msg.text()));
  await page.goto(url);
  return page;
}
const card = page => page.getByLabel('Hydration tracker');
try {
  const page = await open();
  await card(page).waitFor({timeout:15000}).catch(async err=>{console.error(await page.locator('body').innerText());throw err});
  const initial = await card(page).innerText();
  await card(page).getByText('+250ml',{exact:true}).click();
  await page.waitForFunction(before=>document.querySelector('[aria-label="Hydration tracker"]').innerText!==before,initial);
  const changed = await card(page).innerText();
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});
  await page.reload();
  assert.equal(await card(page).innerText(), changed);
  await page.context().setOffline(true);
  await page.reload();
  assert.equal(await card(page).innerText(), changed);
  const second = await open();
  assert.equal(await card(second).innerText(), initial);
} finally { await browser.close(); server.httpServer.close(); }
