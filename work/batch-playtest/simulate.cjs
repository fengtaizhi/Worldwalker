const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { loadPlayer } = require('./player.cjs');
const { installTelemetry } = require('./telemetry.cjs');
const { packScore, trimDeck, relicPriority, installBattlePolicy } = require('./policy.cjs');
const { collect } = require('./report.cjs');
const { createDraft, composition } = require('./draft.cjs');
const { installCombatCombos } = require('./combat-combos.cjs');
const draftPolicies = ['mixed', 'ember', 'snowline', 'shadow'];

const root = path.resolve(__dirname, '../..');
const { values: args } = parseArgs({ options: {
  runs: { type: 'string', default: '100' },
  seed: { type: 'string', default: '1' },
  policy: { type: 'string', default: 'smart' },
  html: { type: 'string', default: path.join(root, 'outputs', '行走异度-玩家版.html') },
  out: { type: 'string', default: path.join(root, 'outputs', '批量对战报告') },
  draw: { type: 'string' },
  'combat-ai': { type: 'string', default: 'both' },
  'trace-seed': { type: 'string' },
  help: { type: 'boolean' }
} });

if (args.help) {
  console.log('node work/batch-playtest/simulate.cjs [--runs 100] [--seed 1] [--policy smart|baseline|compare|drafts|mixed|ember|snowline|shadow] [--combat-ai both|enemy|player|legacy] [--draw 10] [--trace-seed 42] [--out 路径] [--html 玩家版HTML]');
  process.exit(0);
}

function integer(value, name, min, max) {
  const n = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(n) || n < min || n > max) throw Error(name + ' 超出范围');
  return n;
}
const count = integer(args.runs, 'runs', 1, 100000);
const seed = integer(args.seed, 'seed', 0, 0xffffffff);
const traceSeed = args['trace-seed'] === undefined ? undefined : integer(args['trace-seed'], 'trace-seed', seed, seed + count - 1);
if (seed + count - 1 > 0xffffffff) throw Error('种子范围超过 32 位');
if (!['smart', 'baseline', 'compare', 'drafts', ...draftPolicies].includes(args.policy)) throw Error('无效 policy');
if (!['both', 'enemy', 'player', 'legacy'].includes(args['combat-ai'])) throw Error('无效 combat-ai');
const drawOverride = args.draw === undefined ? undefined : Number(args.draw);
if (drawOverride !== undefined && (!Number.isFinite(drawOverride) || drawOverride <= 0)) throw Error('无效 draw');

const player = loadPlayer(args.html);
const { Game, CARDS, campaign, relics } = player;
const drafts = Object.fromEntries(draftPolicies.map(policy => [policy, createDraft(CARDS, policy)]));
const rules = { ...player.rules, ...(drawOverride === undefined ? {} : { drawInterval: drawOverride }) };
const effective = player.config(rules);
if (drawOverride !== undefined && effective.drawInterval !== drawOverride) throw Error('draw 超出该版本引擎允许范围');
const policies = new WeakMap();
const comboSides = new WeakMap();
installCombatCombos(Game, (game, owner) => comboSides.get(game)?.[owner]);
installBattlePolicy(Game, policies);
const telemetry = installTelemetry(Game);
const columns = { runs: [], battles: [], cards: [], combos: [], choices: [] };
const traces = [];
const bestIndex = (list, score) => list.reduce((best, x, i) => score(x) > score(list[best]) ? i : best, 0);

function fight(run, node, policy) {
  const spec = campaign.battleSpec(run, rules);
  const game = relics.attach(campaign.enemies.setup(Game, spec, true), spec.relics);
  game.interactiveOrdering = true;
  game.interactiveTriggers = true;
  policies.set(game, policy === 'baseline' ? 'baseline' : 'smart');
  const ai = args['combat-ai'];
  const legacyBaseline = policy === 'baseline' && ai === 'both';
  comboSides.set(game, [policy !== 'baseline' && ['both', 'player'].includes(ai), !legacyBaseline && ['both', 'enemy'].includes(ai)]);
  telemetry.start(game, [spec.deck, spec.enemyDeck], run.seed === traceSeed);
  game.running = true;
  const limit = Math.ceil(game.c.matchSeconds / .05) + 20;
  for (let step = 0; step < limit && !game.ended; step++) game.tick(.05);
  if (!game.ended || game.p.some(p => !Number.isFinite(p.hp))) throw Error('战斗未正常结束：' + run.seed + ' ' + node.name + ' ' + game.now);
  const [hp, enemyHp] = game.p.map(p => Math.max(0, p.hp));
  const win = hp > 0 && (enemyHp === 0 || hp > enemyHp);
  const draw = hp === enemyHp;
  const battleId = [policy, run.seed, node.id].join(':');
  const key = { battleId, policy, seed: run.seed, nodeId: node.id, encounter: node.name, faction: node.faction, stage: node.type };
  columns.battles.push({
    ...key, battleSeed: spec.seed, result: draw ? 'draw' : win ? 'win' : 'loss',
    finish: game.p.some(p => p.hp <= 0) ? 'ko' : 'timeout',
    seconds: +game.now.toFixed(2), turns: game.turn, hpStart: spec.hp, hpEnd: hp, enemyHpStart: spec.enemyHp,
    enemyHpEnd: enemyHp, deckSize: spec.deck.length, enemyDeckSize: spec.enemyDeck.length, relics: [...spec.relics],
    deckFactions: composition(CARDS, spec.deck),
    playerPlays: game.metrics.played[0], enemyPlays: game.metrics.played[1],
    playerAttacks: game.metrics.attacks[0], enemyAttacks: game.metrics.attacks[1],
    playerBlockedDraws: game.metrics.burnedDraws[0], enemyBlockedDraws: game.metrics.burnedDraws[1],
    playerDeckRemaining: game.p[0].deck.length, enemyDeckRemaining: game.p[1].deck.length
  });
  const stats = telemetry.finish(game);
  for (const row of stats.cards) columns.cards.push({ ...key, win, ...row });
  for (const row of stats.combos) columns.combos.push({ ...key, win, ...row });
  if (stats.trace) traces.push({ ...key, win, events: stats.trace, engineLog: game.history });
  return { win, hp };
}

function simulate(runSeed, policy) {
  const run = campaign.create(runSeed);
  const settings = campaign.settings(run);
  const smart = policy !== 'baseline';
  const draft = drafts[policy];
  const route = [];
  let battleCount = 0, lastBattle = null;
  const record = (kind, offered, selected, scores) => columns.choices.push({
    policy, seed: runSeed, nodeId: run.current, kind, offered, selected, scores
  });
  for (let step = 0; !['won', 'lost'].includes(run.phase); step++) {
    if (step >= 100) throw Error('战役流程未正常结束：' + runSeed + ' ' + run.phase);
    const node = campaign.node(run.current, run);
    const scorePack = cards => draft ? draft.score(cards, run.deck, settings.deckMax) : packScore(CARDS, cards, run.deck, settings.deckMax);
    switch (run.phase) {
      case 'map': {
        const visible = run.frontier.map(id => campaign.node(id, run));
        const missing = run.maxHp - run.hp;
        const rate = n => ({ rest: missing >= 9 ? 20 + missing : 1, camp: run.deck.length > 36 ? 20 : 8,
          chest: 17, shop: run.gold >= settings.shopBase ? 12 : 2, battle: 8, elite: run.hp < 28 ? -15 : 3, boss: 0 })[n.type];
        const index = smart ? bestIndex(visible, rate) : 0;
        const chosen = visible[index];
        campaign.enter(run, chosen.id);
        route.push({ id: chosen.id, name: chosen.name, type: chosen.type });
        record('route', visible.map(n => ({ id: n.id, name: n.name, type: n.type })), chosen.id, smart ? visible.map(rate) : null);
        break;
      }
      case 'battle': {
        battleCount++;
        lastBattle = node;
        const { win, hp } = fight(run, node, policy);
        campaign.result(run, win, hp);
        break;
      }
      case 'reward': {
        const packs = run.packs.map(p => ({ name: p.name, cards: [...p.cards] }));
        const rate = p => scorePack(p.cards);
        const index = smart ? bestIndex(packs, rate) : 0;
        const overflow = campaign.claim(run, index);
        record('reward', packs, { index, cards: packs[index].cards, overflow }, smart ? packs.map(rate) : null);
        break;
      }
      case 'relic': {
        const offer = [...run.relicOffer];
        const rate = id => relicPriority[id] || 0;
        const selected = offer[smart ? bestIndex(offer, rate) : 0];
        campaign.claimRelic(run, selected);
        record('relic', offer, selected, smart ? offer.map(rate) : null);
        break;
      }
      case 'shop': {
        const stock = campaign.stock(run).map(item => ({ ...item }));
        const relicOffer = campaign.relicStock(run).map(item => ({ ...item }));
        const rate = item => scorePack(item.cards) / item.price;
        const affordable = stock.map((item, index) => ({ ...item, index })).filter(x => x.price <= run.gold);
        const selected = [];
        const bestRelic = relicOffer.find(x => x.price <= run.gold && relicPriority[x.id] >= 10);
        if (smart && bestRelic) {
          campaign.buyRelic(run, bestRelic.id);
          selected.push({ relic: bestRelic.id, price: bestRelic.price });
        } else if (smart && affordable.length && run.deck.length <= 42) {
          const best = affordable[bestIndex(affordable, rate)];
          if (rate(best) >= .9) {
            campaign.buy(run, best.index);
            selected.push({ index: best.index, cards: best.cards, price: best.price });
          }
        }
        record('shop', { packs: stock, relics: relicOffer }, selected, smart ? stock.map(rate) : null);
        campaign.complete(run);
        break;
      }
      case 'camp': {
        const before = { deck: [...run.deck], collection: [...run.collection] };
        const [deck, collection] = draft ? draft.trim(run.deck, run.collection, settings.deckMin, settings.deckMax)
          : smart ? trimDeck(CARDS, run.deck, run.collection, settings.deckMin) : [run.deck, run.collection];
        campaign.edit(run, deck, collection);
        record('deck_edit', before, { deck, collection }, null);
        break;
      }
      case 'rest': campaign.rest(run); break;
      case 'chest': campaign.chest(run); break;
      default: throw Error('未知战役阶段 ' + run.phase);
    }
  }
  columns.runs.push({ policy, seed: runSeed, outcome: run.phase, hp: run.hp, gold: run.gold,
    battles: battleCount, wins: run.battles, reachedBoss: lastBattle?.type === 'boss',
    lastBattle: lastBattle?.name, deckSize: run.deck.length, deckFactions: composition(CARDS, run.deck), relics: [...run.relics], deck: [...run.deck], route });
}

function csv(rows, headers) {
  const cell = value => {
    if (value === undefined || value === null) return '';
    const s = typeof value === 'object' ? JSON.stringify(value) : String(value);
    return /[,\r\n"]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  };
  return rows.map(row => headers.map(k => cell(row[k])).join(',')).join('\r\n') + '\r\n';
}

const variants = args.policy === 'compare' ? ['baseline', 'smart']
  : args.policy === 'drafts' ? ['smart', ...draftPolicies] : [args.policy];
const aggregate = collect(CARDS);
const headers = {};
const files = Object.fromEntries(Object.keys(columns).map(name => [name, path.join(args.out, name + '.csv')]));
fs.mkdirSync(args.out, { recursive: true });
for (const file of Object.values(files)) fs.writeFileSync(file, '\ufeff');
const start = Date.now();
for (let i = 0; i < count; i++) {
  for (const policy of variants) simulate(seed + i, policy);
  if ((i + 1) % 25 === 0 || i + 1 === count) {
    aggregate.add(columns);
    for (const [name, rows] of Object.entries(columns)) {
      if (!rows.length) continue;
      if (!headers[name]) {
        headers[name] = Object.keys(rows[0]);
        fs.appendFileSync(files[name], headers[name].join(',') + '\r\n');
      }
      fs.appendFileSync(files[name], csv(rows, headers[name]));
      rows.length = 0;
    }
  }
  if ((i + 1) % 100 === 0) console.log('已完成种子', i + 1, '/', count);
}
const info = { source: path.basename(args.html), sha256: player.sha256, seed, seeds: count, combatAI: args['combat-ai'],
  rules: { turnSeconds: effective.turnSeconds, matchSeconds: effective.matchSeconds,
    drawInterval: effective.drawInterval, breakerDeploy: effective.cards.breaker.deploy,
    attackCooldown: effective.attackCooldown, attacksPerRecharge: effective.attacksPerRecharge },
  overrides: drawOverride === undefined ? {} : { drawInterval: drawOverride },
  policies: variants, elapsedSeconds: (Date.now() - start) / 1000 };
const { summary, html } = aggregate.finish(info);
fs.writeFileSync(path.join(args.out, 'summary.json'), JSON.stringify(summary, null, 2));
fs.writeFileSync(path.join(args.out, 'report.html'), html);
if (traces.length) fs.writeFileSync(path.join(args.out, 'trace-' + traceSeed + '.json'), JSON.stringify(traces, null, 2));
console.log(JSON.stringify({ rules: info.rules, results: summary.policies, elapsedSeconds: info.elapsedSeconds, output: path.resolve(args.out) }, null, 2));
