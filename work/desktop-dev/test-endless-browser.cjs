const assert = require('node:assert/strict');
const fs = require('node:fs');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

async function main() {
 const output = resolve('outputs/行走异度-电脑开发版.html');
 const full = process.argv.includes('--full');
 const fixture = full ? output : resolve(`work/desktop-dev/.endless-test-${process.pid}.html`);
 if (!full) {
  const html = fs.readFileSync(output, 'utf8');
  const prefix = /data:[\w/+.-]+;base64,/g;
  const stop = /[^\w+/=]/g;
  const parts = [];
  let cursor = 0;
  while (prefix.exec(html)) {
   parts.push(html.slice(cursor, prefix.lastIndex));
   stop.lastIndex = prefix.lastIndex;
   cursor = stop.exec(html)?.index ?? html.length;
   prefix.lastIndex = cursor;
  }
  parts.push(html.slice(cursor));
  fs.writeFileSync(fixture, parts.join('').replace('const BATTLE_HTML=', 'let BATTLE_HTML='));
 }
 const browser = await chromium.launch({
  headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--disable-gpu', '--disable-software-rasterizer']
 });
 try {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  const errors = [];
  page.on('pageerror', error => { errors.push(error.message); console.error(error.stack); });
  await page.goto(pathToFileURL(fixture).href, {waitUntil:'commit',timeout:60000});
  const openHomeMode = async id => {
   const button = await page.waitForFunction(id => document.getElementById('mainFrame').contentDocument
    ?.getElementById('gameFrame')?.contentDocument?.getElementById(id), id, {polling:100, timeout:15000});
   await button.evaluate(button => button.click());
   await button.dispose();
  };
  const open = () => openHomeMode('enterEndless');
  const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem('worldwalker-endless-v1')));
  const normalSave = () => page.evaluate(() => localStorage.getItem('worldwalker-adventure-v1'));
  const activate = selector => page.evaluate(selector => {
   const doc = document.querySelector('#campaignFrame').contentDocument;
   const button = doc.querySelector(selector);
   if (!button) throw Error(`Missing ${selector}; story=${doc.querySelector('#story')?.textContent}`);
   button.click();
  }, selector);
  const makeBattleLightweight = async () => {
   if (full) return;
   await page.evaluate(() => {
    document.querySelector('#campaignFrame').contentWindow.eval("BATTLE_HTML='<!doctype html><title>Test battle</title>'");
   });
  };
  const finish = (id, won, hp) => page.evaluate(({id, won, hp}) =>
   document.querySelector('#campaignFrame').contentWindow.CampaignBattle.finish(id, won, hp), {id, won, hp});

  const waitForFrame = selector => page.waitForFunction(selector =>
   !!document.querySelector('#campaignFrame').contentDocument?.querySelector(selector), selector, {polling:100, timeout:15000});
  const launchOnly = full && process.argv.includes('--launch-only');
  let normal;
  if (!launchOnly) {
   await openHomeMode('enterCampaign');
   await waitForFrame('[data-chapter-start="preview"]');
   normal = await normalSave();
   assert.ok(normal);
   await page.locator('#returnHome').click();
  }
  await open();
  await waitForFrame('.endless-mode #story [data-action="enter"]');
  await makeBattleLightweight();
  const first = await snapshot();
  assert.equal(first.frontier[0], 'endless-1');
  assert.equal(first.hp, first.maxHp);
  const baseSize = first.deck.length;

  for (let wave = 1; wave <= 6; wave++) {
   console.log('Entering endless stage', wave);
   await activate('#story [data-action="enter"]');
   assert.equal((await snapshot()).phase, 'battle');
   const spec = await page.evaluate(() =>
    document.querySelector('#campaignFrame').contentWindow.CampaignBattle.spec);
   assert.equal(spec.id, 'endless-' + wave);
   assert.ok(spec.enemyDeck.length >= 30);
   if (wave === 1 && full) {
    const enemyHp = await page.waitForFunction(() => {
     const doc = document.querySelector('#campaignFrame').contentDocument;
     const duel = doc.getElementById('battleFrame').contentDocument?.getElementById('gameFrame')?.contentWindow;
     return duel?.eval("typeof game !== 'undefined' && game.campaignId === 'endless-1' && game.p[1].maxHp");
    }, undefined, {polling:100, timeout:15000});
    assert.equal(await enemyHp.jsonValue(), spec.enemyHp);
    await enemyHp.dispose();
    if (launchOnly) {
     assert.deepEqual(errors, []);
     console.log('Full build: endless battle loaded with the correct enemy HP');
     return;
    }
   }
   const before = await snapshot();
   assert.equal(before.nodes[0].type, wave === 3 ? 'elite' : wave === 5 ? 'boss' : 'battle');
   await finish(spec.id, true, 10);
   await waitForFrame('[data-endless-skip]');
   const victory = await snapshot();
   const {restHeal} = victory.settings;
   const heal = (wave % 5 ? Math.ceil(restHeal / 3) : restHeal) + (before.relics.includes('core') ? 3 : 0);
   assert.equal(victory.hp, Math.min(victory.maxHp, 10 + heal));
   if (wave === 1) await activate('[data-claim="0"]');
   else await activate('[data-endless-skip]');
   if (wave === 1 || wave === 3) await activate('[data-relic-skip]');
   assert.equal((await snapshot()).deck.length, baseSize + first.settings.packSize);
   if (wave === 5) {
    assert.equal((await snapshot()).frontier[0], 'endless-camp-5');
    await activate('#story [data-action="enter"]');
    await activate('[data-action="saveDeck"]');
   }
  }
  assert.equal((await snapshot()).frontier[0], 'endless-7');
  await page.evaluate(() => document.getElementById('returnHome').click());
  await openHomeMode('enterCampaign');
  await waitForFrame('[data-chapter-start="preview"]');
  await page.evaluate(() => document.getElementById('returnHome').click());
  await open();
  await waitForFrame('.endless-mode #story [data-action="enter"]');
  await makeBattleLightweight();
  assert.equal((await snapshot()).frontier[0], 'endless-7');
  await activate('.endless-mode #story [data-action="enter"]');
  await finish('endless-7', false, 0);
  await activate('#story [data-endless-restart]');
  assert.equal((await snapshot()).frontier[0], 'endless-1');
  assert.equal(await page.evaluate(() => localStorage.getItem('worldwalker-endless-best-v1')), '6');
  await page.locator('#returnHome').click();
  await openHomeMode('enterCampaign');
  await waitForFrame('[data-chapter-start="preview"]');
  assert.equal(await normalSave(), normal);
  assert.deepEqual(errors, []);
  console.log('Endless browser flow passed: combat launch, waves 1–7, rewards, camp, resume, defeat, best and campaign isolation');
 } finally {
  await browser.close();
  if (!full) fs.unlinkSync(fixture);
 }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
