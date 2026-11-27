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
const ORBIT = Object.keys(cards).filter(key => cards[key].faction === 'orbit');
assert.equal(ORBIT.length, 20);
const orbitPacks = JSON.parse(fs.readFileSync('work/fixed-packs-orbit.json', 'utf8')).map(p => p.id);
const isOrbitPack = pack => pack.cards.some(key => ORBIT.includes(key));

let ch1Packs = 0, ch2Orbit = new Set(), enemyRewards = 0, ch2Shops = 0;
for (let i = 1; i <= 60; i++) {
  // Spread the seeds: consecutive small seeds give nearly the same first reward roll.
  const seed = Math.imul(i, 2654435761) >>> 0;
  // Chapter one: no orbit packs, no orbit shop cards, and orbit cards are moved out of the deck.
  const run = C.create(seed, { packChoices: 6 });
  for (const node of run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type))) {
    const r = JSON.parse(JSON.stringify(run));
    r.frontier = [node.id]; C.enter(r, node.id); C.result(r, true, r.hp);
    for (const pack of r.packs || []) { ch1Packs++; assert(!isOrbitPack(pack), 'chapter one pack ' + pack.id); }
  }
  for (const node of run.nodes.filter(n => n.type === 'shop')) {
    const r = JSON.parse(JSON.stringify(run));
    r.deck.push(...ORBIT.slice(0, 6));
    r.frontier = [node.id]; C.enter(r, node.id);
    for (const item of C.stock(r)) assert(!item.cards.some(key => ORBIT.includes(key)), 'chapter one shop ' + item.cards);
    assert(!r.deck.some(key => ORBIT.includes(key)), 'orbit cards stay out of the chapter one deck');
    assert(ORBIT.slice(0, 6).every(key => r.reservedChapterCards.includes(key)), 'orbit cards reserved for chapter two');
  }
  // Chapter two: both orbit encounters exist and give orbit packs as the enemy reward.
  const second = C.create(seed, { packChoices: 6 });
  assert(realm.WorldwalkerChapterTwo.start(C, second, true));
  for (const id of ['c2-orbit-survey', 'c2-orbit-conjunction']) {
    const node = C.node(id, second);
    assert(node && node.faction === 'orbit', id + ' on seed ' + seed);
    const r = JSON.parse(JSON.stringify(second));
    r.frontier = [id]; C.enter(r, id);
    const spec = C.battleSpec(r);
    assert.equal(spec.enemyDeck.length, 30);
    assert(spec.enemyDeck.filter(key => ORBIT.includes(key)).length >= 25);
    C.result(r, true, r.hp);
    assert(orbitPacks.includes(r.packs[0].id) && r.packs[0].enemyReward, 'orbit enemy reward ' + r.packs[0].id);
    enemyRewards++;
    for (const pack of r.packs) if (orbitPacks.includes(pack.id)) ch2Orbit.add(pack.id);
  }
  const shop = second.nodes.find(n => n.chapter === 2 && n.type === 'shop');
  if (shop) {
    const r = JSON.parse(JSON.stringify(second));
    r.deck.push('orbitwatch', 'orbitwatch', 'orbitapprentice', 'longcyclecolossus', 'eccentricring');
    r.frontier = [shop.id]; C.enter(r, shop.id);
    C.stock(r);
    ch2Shops++;
  }
}
assert(ch1Packs > 0);
assert.deepEqual([...ch2Orbit].sort(), [...orbitPacks].sort(), 'all orbit packs reachable in chapter two');
console.log('PASS orbit campaign rules:', ch1Packs, 'chapter one packs checked,', enemyRewards, 'orbit enemy rewards,', ch2Orbit.size, 'orbit packs reachable,', ch2Shops, 'chapter two shops');
