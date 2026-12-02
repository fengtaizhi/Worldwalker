const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { embeddedString } = require('../batch-playtest/player.cjs');

const html = fs.readFileSync(process.argv[2] || 'outputs/行走异度-电脑开发版-长战役.html', 'utf8');
const campaign = embeddedString(html, 'const CAMPAIGN_HTML=');
const scripts = [...campaign.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const load = mode => {
 const realm = vm.createContext({ window: { frameElement: { dataset: { mode } } } });
 for (const script of scripts.slice(0, 3)) vm.runInContext(script, realm);
 const start = scripts[3].indexOf('const CARD_DATA='), end = scripts[3].indexOf(';const BATTLE_HTML=', start);
 realm.cards = vm.runInContext(scripts[3].slice(start, end) + ';CARD_DATA', realm);
 return realm;
};
const realm = load('campaign');
const C = realm.Campaign, cards = realm.cards;
const TIDE = Object.keys(cards).filter(key => cards[key].faction === 'tide');
assert.equal(TIDE.length, 26); // 21 original + 5 added in the 2026-11-29 tide system completion
const tidePacks = JSON.parse(fs.readFileSync('work/fixed-packs-tide.json', 'utf8')).map(p => p.id);
const isTidePack = pack => pack.cards.some(key => TIDE.includes(key));

let ch1Packs = 0, enemyRewards = 0;
const seenPacks = new Set();
for (let i = 1; i <= 60; i++) {
 const seed = Math.imul(i, 2654435761) >>> 0;
 const run = C.create(seed, { packChoices: 6 });
 for (const node of run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type))) {
  const r = JSON.parse(JSON.stringify(run));
  r.frontier = [node.id]; C.enter(r, node.id); C.result(r, true, r.hp);
  for (const pack of r.packs || []) { ch1Packs++; assert(!isTidePack(pack), 'chapter one pack ' + pack.id); }
 }
 for (const node of run.nodes.filter(n => n.type === 'shop')) {
  const r = JSON.parse(JSON.stringify(run));
  r.deck.push(...TIDE.slice(0, 6));
  r.frontier = [node.id]; C.enter(r, node.id);
  for (const item of C.stock(r)) assert(!item.cards.some(key => TIDE.includes(key)), 'chapter one shop ' + item.cards);
  assert(!r.deck.some(key => TIDE.includes(key)), 'tide cards stay out of chapter one deck');
  assert(TIDE.slice(0, 6).every(key => r.reservedChapterCards.includes(key)), 'tide cards reserved for chapter two');
 }
 const second = C.create(seed, { packChoices: 6 });
 assert(realm.WorldwalkerChapterTwo.start(C, second, true));
 for (const id of ['c2-tide-ebbwatch', 'c2-tide-verdict']) {
  const node = C.node(id, second);
  assert(node && node.faction === 'tide', id + ' on seed ' + seed);
  const r = JSON.parse(JSON.stringify(second));
  r.frontier = [id]; C.enter(r, id);
  const spec = C.battleSpec(r);
  assert.equal(spec.enemyDeck.length, 30);
  assert(spec.enemyDeck.filter(key => TIDE.includes(key)).length >= 20);
  C.result(r, true, r.hp);
  assert(tidePacks.includes(r.packs[0].id) && r.packs[0].enemyReward, 'tide enemy reward ' + r.packs[0].id);
  enemyRewards++;
  for (const pack of r.packs) if (tidePacks.includes(pack.id)) seenPacks.add(pack.id);
 }
}
assert(ch1Packs > 0);
assert.deepEqual([...seenPacks].sort(), [...tidePacks].sort(), 'all tide packs reachable in chapter two');
console.log('PASS tide campaign rules:', ch1Packs, 'chapter one packs checked,', enemyRewards, 'tide enemy rewards,', seenPacks.size, 'tide packs reachable');
