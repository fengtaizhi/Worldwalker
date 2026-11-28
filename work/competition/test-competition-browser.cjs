const { chromium } = require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, timeout: 15000 });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto('http://127.0.0.1:61888', { waitUntil: 'domcontentloaded', timeout: 30000 });
    assert.equal(await page.title(), '行走异度 · AI 通关赛');
    await page.fill('#seed', '20269130');
    await page.click('#run');
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('完成'), null, { timeout: 300000 });
    assert.equal(await page.locator('#campaigns .side').count(), 2);
    assert.match(await page.locator('#campaigns').innerText(), /Claude/);
    assert.match(await page.locator('#campaigns').innerText(), /GPT/);
    await page.fill('#count', '1');
    await page.click('#batch');
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('批量完成'), null, { timeout: 300000 });
    assert.equal(await page.locator('#batchTable tbody tr').count(), 1);
    assert.equal(await page.locator('#summary .stat').count(), 6);
    await page.fill('#seed', '20269130');
    await page.click('#demo');
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('不计入正式比分'), null, { timeout: 300000 });
    assert(await page.locator('#replay').evaluate(el => el.classList.contains('on')));
    assert(Number(await page.locator('#scrub').getAttribute('max')) > 0);
    // 用最小假回放验证回放面板本身
    await page.evaluate(() => {
      setupReplay({
        decks: [['spark'], ['shell']],
        snapshots: [
          { time: 0, turn: 1, active: 0, hp: [30, 30], hand: [1, 1], deck: [1, 1], board: [[{ key: 'spark', name: '火花', atk: 2, hp: 2, state: 'ready', shield: 0 }], []] },
          { time: 1, turn: 1, active: 1, hp: [30, 28], hand: [1, 1], deck: [1, 1], board: [[], [{ key: 'shell', name: '空壳载体', atk: 1, hp: 7, state: 'ready', shield: 0 }]] }
        ],
        history: [{ time: 0, text: '开始' }, { time: 1, text: '空壳载体登场' }]
      });
    });
    assert(await page.locator('#replay').evaluate(el => el.classList.contains('on')));
    assert.equal(await page.locator('#rBoard0 .unit').count(), 1);
    assert.equal(await page.locator('#rBoard1 .unit').count(), 0);
    await page.locator('#scrub').evaluate(el => { el.value = 1; el.dispatchEvent(new Event('input', { bubbles: true })); });
    assert.equal(await page.locator('#rBoard1 .unit').count(), 1);
    assert.equal(errors.length, 0, errors.join('\n'));
    console.log('PASS competition page: seed run, batch, replay panel');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
