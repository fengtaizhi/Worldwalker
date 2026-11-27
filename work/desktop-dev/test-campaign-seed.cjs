const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Campaign = require('../adventure/campaign.js');
const Enemies = require('../adventure/enemies.js');

for (const language of ['zh', 'en']) {
  const html = fs.readFileSync(`work/desktop-dev/pages/${language}.html`, 'utf8');
  const engine = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
    .find(([, script]) => script.includes('const CARDS='))[1];
  const context = { module: { exports: {} } };
  vm.runInNewContext(engine, context);
  const { Game } = context.module.exports;

  function deal(seed) {
    const run = Campaign.create(seed);
    // Use the same opponent and initial deck to isolate the shuffle.
    const spec = {
      seed: run.seed, id: 'seed-test', hp: 30, maxHp: 30, enemyHp: 30,
      deck: run.deck, enemyDeck: run.deck,
      rules: { seed: 42, fixedOpening: true }
    };
    const game = Enemies.setup(Game, spec);
    assert.equal(game.c.seed, seed >>> 0);
    assert.equal(game.c.fixedOpening, false);
    const order = player => Array.from([...player.hand, ...player.deck], card => card.key);
    return { hands: game.p.map(player => order(player).slice(0, 6)), decks: game.p.map(order) };
  }

  const seed = 3_987_654_321;
  const first = deal(seed);
  assert.deepEqual(deal(seed), first);
  assert.notDeepEqual(deal(seed + 1).hands, first.hands);
  assert.notDeepEqual(deal(seed + 1).decks, first.decks);
  deal(0);
  deal(0xffffffff);
}
console.log('PASS campaign shuffle uses full seed and reproduces the deal in both languages');
