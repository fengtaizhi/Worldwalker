const { chromium } = require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

async function main() {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(pathToFileURL(path.resolve('outputs/行走异度-电脑开发版.html')).href);
    const view = page.frameLocator('#mainFrame').frameLocator('#gameFrame');
    const frame = await view.locator('#triggerDialog').elementHandle().then(handle => handle.ownerFrame());
    const { ids, enemyId } = await frame.evaluate(() => {
      game = new Game({ bot: false });
      game.running = true;
      game.active = 0;
      game.interactiveTriggers = true;
      side = 0;
      for (const player of game.p) player.board.fill(null);
      const enemy = game.card(1, 'shell');
      // 2026-11-29: 断章冲击 deals 7 (neutral buff); two hits leave 16 → 2.
      Object.assign(enemy, { state: 'ready', atk: 2, hp: 16, maxHp: 16 });
      game.p[1].board[0] = enemy;
      for (let slot = 0; slot < 2; slot++) {
        const spell = game.card(0, 'fracture');
        Object.assign(spell, { state: 'deploying', readyAt: game.now });
        game.p[0].board[slot] = spell;
      }
      game.drain();
      game.prepareTriggerChoice();
      render();
      return { ids: game.triggerRequest.ids, enemyId: enemy.id };
    });
    assert.equal(ids.length, 2);
    const first = view.locator('#triggerUse' + ids[0]);
    const second = view.locator('#triggerUse' + ids[1]);
    await first.check();
    assert(await second.isEnabled());
    await second.check();
    await view.locator('#triggerConfirm').click();
    const chooseTarget = () => frame.evaluate(id => {
      const button = document.querySelector('.slot.vp-eligible[data-id="' + id + '"]');
      if (!button) throw Error('Target not highlighted');
      button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }));
      button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
    }, enemyId);
    await chooseTarget();
    assert(await view.locator('#visualPicker').isVisible());
    await chooseTarget();
    await view.locator('#visualPicker').waitFor({ state: 'hidden', timeout: 3000 });
    assert(await view.locator('#triggerDialog').isHidden());
    const outcome = await frame.evaluate(() => {
      const fracture = game.effects.filter(effect => effect.code === 'fracture1');
      if (game.orderRequest) game.confirmEffectOrder(0, game.orderRequest.ids);
      if (fracture.length) {
        game.now = Math.max(...fracture.map(effect => effect.at));
        game.drain();
      }
      return { trigger: game.triggerRequest, hp: game.p[1].board[0]?.hp };
    });
    assert.deepEqual(outcome, { trigger: null, hp: 2 });

    const brokerIds = await frame.evaluate(() => {
      game = new Game({ bot: false });
      game.active = 0;
      game.running = true;
      game.interactiveTriggers = true;
      for (const player of game.p) player.board.fill(null);
      game.p[0].hand = [game.card(0, 'shell')];
      for (let slot = 0; slot < 2; slot++) {
        const spell = game.card(0, 'broker');
        Object.assign(spell, { state: 'deploying', readyAt: game.now });
        game.p[0].board[slot] = spell;
      }
      game.drain();
      game.prepareTriggerChoice();
      render();
      return game.triggerRequest.ids;
    });
    assert.equal(brokerIds.length, 2);
    const brokerFirst = view.locator('#triggerUse' + brokerIds[0]);
    const brokerSecond = view.locator('#triggerUse' + brokerIds[1]);
    await brokerFirst.check();
    assert(await brokerSecond.isDisabled());
    await brokerFirst.uncheck();
    assert(await brokerSecond.isEnabled());
    console.log('PASS both Fractures resolve on the same monster; Memory Broker keeps its once-per-name limit');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
