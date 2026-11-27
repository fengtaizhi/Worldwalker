// Captures reference screenshots of the player web edition, used as the visual target for the Godot UI.
// Usage (repo root): node work/worldwalker-godotjs/tools/capture-reference.cjs [player.html]
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const input = path.resolve(process.argv[2] || 'outputs/行走异度-玩家网页版-20261127-长地图.html');
const outDir = path.resolve(__dirname, '../reference');
fs.mkdirSync(outDir, { recursive: true });

async function capture(browser, label, viewport, mobile) {
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const shot = async name => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(outDir, `${label}-${name}.png`) }); console.log(label, name); };
  await page.goto(pathToFileURL(input).href, { waitUntil: 'commit', timeout: 60000 });
  await page.waitForFunction(() => !!window.PlayerHost, undefined, { polling: 100, timeout: 40000 });
  await page.evaluate(() => localStorage.setItem('ww-player-v1:preferences', JSON.stringify({ language: 'zh', sound: false, volume: .35, motion: true })));
  await page.reload({ waitUntil: 'commit' });
  await page.waitForFunction(() => !!window.PlayerHost, undefined, { polling: 100, timeout: 40000 });
  await shot('01-menu');
  await page.locator('#start').evaluate(b => b.click());
  const tutorial = page.frameLocator('#playFrame').frameLocator('#gameFrame');
  await tutorial.locator('#tutorialPanel').waitFor({ state: 'visible' });
  await shot('02-tutorial');
  await page.evaluate(() => { PlayerHost.home(); localStorage.setItem('ww-player-v1:tutorial-complete', '1'); document.getElementById('start').click(); });
  const map = page.frameLocator('#playFrame');
  await map.locator('#story').waitFor();
  await shot('03-map');
  await map.locator('#story').evaluate(() => action('enter'));
  const battle = map.frameLocator('#battleFrame').frameLocator('#gameFrame');
  await battle.locator('#board0').waitFor();
  const frame = await battle.locator('#board0').elementHandle().then(n => n.ownerFrame());
  await shot('04-battle-start-pause');
  // Resume, let both sides deploy, then pause again on the player's turn.
  await frame.evaluate(() => {
    game.running = true; game.autoRoundPause = false; game.roundPausePending = 0; game.interactiveOrdering = false; game.interactiveTriggers = false;
    for (const p of game.p) for (const u of p.hand.slice(0, 3)) { const slot = p.board.indexOf(null); if (slot >= 0 && p.owner === game.active) game.play(p.owner, u.id, undefined, slot); }
    const adv=n=>{for(let i=0;i<n;i++){const r=game.orderRequest;if(r)game.confirmEffectOrder(r.owner,r.ids);const q=game.triggerRequest;if(q)game.confirmTriggers(q.owner,[]);game.running=true;game.tick(.05);}}; adv(60);
    last = performance.now(); render();
  });
  await shot('05-battle-deploying');
  await frame.evaluate(() => { const adv=n=>{for(let i=0;i<n;i++){const r=game.orderRequest;if(r)game.confirmEffectOrder(r.owner,r.ids);const q=game.triggerRequest;if(q)game.confirmTriggers(q.owner,[]);game.running=true;game.tick(.05);}}; adv(140); last = performance.now(); render(); });
  await shot('06-battle-board');
  await frame.evaluate(() => { const adv=n=>{for(let i=0;i<n;i++){const r=game.orderRequest;if(r)game.confirmEffectOrder(r.owner,r.ids);const q=game.triggerRequest;if(q)game.confirmTriggers(q.owner,[]);game.running=true;game.tick(.05);}}; game.requestEndTurn(0); adv(260); game.running = false; last = performance.now(); render(); });
  await shot('07-battle-enemy-turn');
  const handCard = battle.locator('[data-hand], .hand .card, #hand0 button').first();
  if (await handCard.count()) { await handCard.click({ force: true }).catch(() => {}); await shot('08-battle-card-selected'); }
  fs.writeFileSync(path.join(outDir, `${label}-battle-dom.html`), await frame.content());
  if (errors.length) console.log('page errors', errors);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
    args: ['--allow-file-access-from-files'] });
  try {
    await capture(browser, 'mobile', { width: 844, height: 390 }, true);
    await capture(browser, 'desktop', { width: 1280, height: 720 }, false);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
