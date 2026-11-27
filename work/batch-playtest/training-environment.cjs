const assert = require('node:assert/strict');
const { loadPlayer } = require('./player.cjs');
const { installTelemetry } = require('./telemetry.cjs');
const { composition } = require('./draft.cjs');
const defaultPolicy = require('./learned-policy.cjs');

function createEnvironment(html, policy = defaultPolicy) {
  const { packValue, editDeck, routeValue, relicValue, installLearnedPolicy } = policy;
  const source = loadPlayer(html), { Game, CARDS, campaign: C, relics, rules } = source;
  const models = installLearnedPolicy(Game), telemetry = installTelemetry(Game);
  const effective = source.config(rules);
  const best = (list, score) => list.reduce((a, x, i) => score(x) > score(list[a]) ? i : a, 0);

  function episode(seed, model, { detailed = false, trace = false, label = 'trained' } = {}) {
    const run = C.create(seed), settings = C.settings(run);
    const data = { runs: [], battles: [], cards: [], combos: [], choices: [] }, traces = [];
    const route = [];
    let attempts = 0, reachedBoss = false, seconds = 0, lastBattle = null;
    const record = (kind, offered, selected, scores) => {
      if (detailed) data.choices.push({ policy: label, seed, nodeId: run.current, kind, offered, selected, scores });
    };
    for (let step = 0; !['won', 'lost'].includes(run.phase); step++) {
      if (step >= 100) throw Error('Campaign did not terminate: ' + seed + ' ' + run.phase);
      const node = C.node(run.current, run);
      switch (run.phase) {
        case 'map': {
          const visible = run.frontier.map(id => C.node(id, run));
          assert(visible.length);
          const scores = visible.map(n => routeValue(n, run, settings, model));
          const chosen = visible[best(visible, n => routeValue(n, run, settings, model))];
          C.enter(run, chosen.id);
          route.push({ id: chosen.id, name: chosen.name, type: chosen.type });
          record('route', visible.map(n => ({ id: n.id, type: n.type })), chosen.id, scores);
          break;
        }
        case 'battle': {
          attempts++;
          lastBattle = node.name;
          reachedBoss ||= node.type === 'boss';
          const spec = C.battleSpec(run, rules);
          const g = relics.attach(C.enemies.setup(Game, spec, true), spec.relics);
          models.set(g, model);
          // Training decisions use the same simulated decision cadence as the released AI.
          g.interactiveOrdering = true;
          g.interactiveTriggers = true;
          if (detailed) telemetry.start(g, [spec.deck, spec.enemyDeck], trace);
          g.running = true;
          const limit = Math.ceil(g.c.matchSeconds / .05) + 20;
          for (let tick = 0; tick < limit && !g.ended; tick++) g.tick(.05);
          if (!g.ended || g.p.some(p => !Number.isFinite(p.hp))) throw Error('Battle stalled: ' + seed + ' ' + node.id);
          const [hp, enemyHp] = g.p.map(p => Math.max(0, p.hp));
          const win = hp > 0 && (enemyHp === 0 || hp > enemyHp);
          seconds += g.now;
          const key = { battleId: [label, seed, node.id].join(':'), policy: label, seed,
            nodeId: node.id, encounter: node.name, faction: node.faction, stage: node.type };
          if (detailed) {
            data.battles.push({ ...key, battleSeed: spec.seed, result: hp === enemyHp ? 'draw' : win ? 'win' : 'loss',
              finish: g.p.some(p => p.hp <= 0) ? 'ko' : 'timeout', seconds: g.now, turns: g.turn,
              hpStart: spec.hp, hpEnd: hp, enemyHpStart: spec.enemyHp, enemyHpEnd: enemyHp,
              deckSize: spec.deck.length, enemyDeckSize: spec.enemyDeck.length, relics: [...spec.relics],
              deckFactions: composition(CARDS, spec.deck), playerPlays: g.metrics.played[0],
              playerAttacks: g.metrics.attacks[0], playerBlockedDraws: g.metrics.burnedDraws[0],
              playerDeckRemaining: g.p[0].deck.length });
            const stats = telemetry.finish(g);
            data.cards.push(...stats.cards.map(row => ({ ...key, win, ...row })));
            data.combos.push(...stats.combos.map(row => ({ ...key, win, ...row })));
            if (trace) traces.push({ ...key, initialSpec: spec, result: { win, hp, enemyHp },
              events: stats.trace, engineLog: g.history });
          }
          C.result(run, win, hp);
          break;
        }
        case 'reward': {
          const packs = run.packs.map(p => ({ name: p.name, cards: [...p.cards] }));
          const scores = packs.map(p => packValue(CARDS, p.cards, run, settings.deckMax, model));
          const index = best(packs, p => packValue(CARDS, p.cards, run, settings.deckMax, model));
          const overflow = C.claim(run, index);
          record('reward', packs, { index, cards: packs[index].cards, overflow }, scores);
          break;
        }
        case 'relic': {
          const offer = [...run.relicOffer];
          const selected = offer.length ? offer[best(offer, id => relicValue(id, model))] : null;
          C.claimRelic(run, selected);
          record('relic', offer, selected, offer.map(id => relicValue(id, model)));
          break;
        }
        case 'camp': {
          const before = { deck: [...run.deck], collection: [...run.collection] };
          const [deck, collection] = editDeck(CARDS, run, settings, model);
          C.edit(run, deck, collection);
          record('deck_edit', before, { deck, collection }, null);
          break;
        }
        case 'shop': {
          const selected = [];
          // Re-evaluate affordability and utility after every purchase. Sold stock cannot be bought twice.
          for (let purchase = 0; purchase < 5; purchase++) {
            const offers = [
              ...C.stock(run).map((item, index) => ({ ...item, index, kind: 'pack',
                value: packValue(CARDS, item.cards, run, settings.deckMax, model) / item.price - .9 })),
              ...C.relicStock(run).map(item => ({ ...item, kind: 'relic', value: relicValue(item.id, model) / 10 - 1 }))
            ].filter(item => !item.sold && item.price <= run.gold);
            if (!offers.length) break;
            const item = offers[best(offers, x => x.value)];
            if (item.value + (model['shop.value'] || 0) * .1 <= 0) break;
            if (item.kind === 'relic') C.buyRelic(run, item.id);
            else C.buy(run, item.index);
            selected.push(item);
          }
          record('shop', { packs: C.stock(run), relics: C.relicStock(run) }, selected, null);
          C.complete(run);
          break;
        }
        case 'rest': C.rest(run); break;
        case 'chest': C.chest(run); break;
        default: throw Error('Unsupported chapter phase: ' + run.phase);
      }
    }
    const result = { policy: label, seed, outcome: run.phase, hp: run.hp, gold: run.gold,
      battles: attempts, wins: run.battles, reachedBoss, lastBattle, seconds,
      deckSize: run.deck.length, deckFactions: composition(CARDS, run.deck),
      relics: [...run.relics], deck: [...run.deck], route };
    // Chapter completion dominates all progress bonuses. Death stops the episode without revival.
    const reward = Number(run.phase === 'won') * 100 + run.battles * 5 + Number(reachedBoss) * 2
      + (run.phase === 'won' ? run.hp / run.maxHp * 3 : 0);
    data.runs.push(result);
    return { result, reward, data, traces };
  }
  return { episode, source, effective };
}

module.exports = { createEnvironment };
