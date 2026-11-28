const { chromium } = require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1400 }, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:61888', { waitUntil: 'domcontentloaded' });
  await page.fill('#seed', '20261203');
  await page.click('#run');
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('完成：GPT'), null, { timeout: 180000 });
  await page.screenshot({ path: 'C:/Users/30639/Documents/deepseek-harness/default-workspace/competition-official.png', fullPage: true });
  await browser.close();
  console.log('shot official ok');
})().catch(error => { console.error(error); process.exit(1); });
