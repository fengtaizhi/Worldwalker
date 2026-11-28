const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const { load, runCampaign, round } = require('./run.cjs');
const entryPath = path.resolve(__dirname, '../../competition/worldwalker-gpt.cjs');

function best(items, score) {
  return items.reduce((a, b) => a === undefined || score(b) > score(a) ? b : a, undefined);
}

function adapt(runtime, policy, { shops = false } = {}) {
  const cards = Object.fromEntries(Object.entries(runtime.cards).map(([key, card]) => [key, { ...card, atk: card.attack }]));
  return {
    route: ({ options, run, settings }) => best(options, node => policy.routeValue(node, run, settings)).id,
    pack: ({ options, run, settings }) => best(options.map((pack, i) => i), i => policy.packValue(cards, options[i], run, settings.deckMax)),
    relic: ({ options, run }) => best(options, id => policy.relicValue(id, run)),
    rebuild: ({ phase, run, settings }) => {
      if (phase !== 'camp') return undefined;
      const [deck, collection] = policy.editDeck(cards, run, settings);
      return { deck, collection };
    },
    story: ({ options, run, node }) => policy.storyChoice(run, node, options),
    event: ({ options, run, node }) => {
      const events = runtime.C.routeEvents;
      const a = policy.routeEventChoice(run, events.events[node.routeEvent], options, events);
      return a.fallback ? 'fallback' : a;
    },
    shop: shops ? ({ options, run, settings }) => {
      const merchandise = [
        ...options.cards.map(item => ({ item, action: { type: 'card', index: item.index },
          score: policy.packValue(cards, item, run, settings.deckMax) / Math.max(1, item.price) })),
        ...options.relics.map(item => ({ item, action: { type: 'relic', id: item.id }, score: policy.relicValue(item.id, run) / 10 }))
      ].filter(x => !x.item.sold && x.item.price <= run.gold && x.score > 0);
      return best(merchandise, item => item.score)?.action;
    } : undefined,
    battleBot: policy.battleBot
  };
}

if (require.main === module) {
  const file = path.resolve(__dirname, '../../../outputs/行走异度-电脑开发版-长战役.html');
  const runtime = load(process.env.WORLDWALKER_CONTEST_HTML || file);
  const entryRealm = { module: { exports: {} } };
  const selectedEntry = process.env.WORLDWALKER_CONTEST_ENTRY || entryPath;
  vm.runInNewContext(fs.readFileSync(selectedEntry, 'utf8'), entryRealm, { filename: selectedEntry, timeout: 1000 });
  const entry = entryRealm.module.exports;
  const player = adapt(runtime, entry, { shops: process.argv.includes('--shops') });
  const seeds = (process.argv[2] || '1,2,3,4,5').split(',').map(Number);
  assert(seeds.every(n => Number.isSafeInteger(n) && n >= 0 && n <= 0xffffffff));
  const mirror = process.argv.includes('--mirror');
  const runs = [];
  for (const seed of seeds) {
    const fixture = mirror ? round(runtime, seed, [player, player]) : { seed, campaigns: [runCampaign(runtime, seed, player)] };
    runs.push(fixture);
    const { outcome, chapter, hp, battlesWon, log } = fixture.campaigns[0];
    const battles = log.filter(e => e.type === 'battle');
    console.log(JSON.stringify({ seed, outcome, chapter, hp, battlesWon, lastBattle: battles.at(-1), duels: fixture.duels }));
  }
  const out = process.env.WORLDWALKER_CONTEST_REPORT;
  if (out) fs.writeFileSync(out, JSON.stringify({ engine: runtime.sha256, entrant: entry.meta, runs }, null, 2) + '\n');
}

module.exports = { adapt };
