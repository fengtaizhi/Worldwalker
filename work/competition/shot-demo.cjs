const { chromium } = require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1400 }, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:61888', { waitUntil: 'domcontentloaded' });
  await page.fill('#seed', '20261128');
  await page.click('#demo');
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('不计入正式比分'), null, { timeout: 180000 });

  await page.screenshot({ path: 'C:/Users/30639/Documents/deepseek-harness/default-workspace/competition-replay.png', fullPage: true });
  await browser.close();
  console.log('shot replay ok');
})().catch(error => { console.error(error); process.exit(1); });
