const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const { parseArgs } = require('node:util');
const { embeddedString } = require('../player.cjs');

const scripts = html => [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const hash = value => createHash('sha256').update(value).digest('hex');
const rules = Object.freeze({ turnSeconds: 30, drawInterval: 10, matchSeconds: 300, startingPlayer: 0 });
const first = list => list[0];

function load(file) {
  const html = fs.readFileSync(file, 'utf8');
  const campaign = scripts(embeddedString(html, 'const CAMPAIGN_HTML='));
  const battle = scripts(embeddedString(embeddedString(html, 'const MAIN_HTML='), 'const LOCALIZED_PAGES={"zh":'));
  const realm = vm.createContext({ window: { frameElement: { dataset: { mode: 'campaign' } } } });
  for (const script of campaign.slice(0, 3)) vm.runInContext(script, realm);
  const cardData = campaign[3].slice(campaign[3].indexOf('const CARD_DATA='), campaign[3].indexOf(';const BATTLE_HTML='));
  const shopStart = campaign[4].indexOf('function installCampaignShop(');
  const shopEnd = 'WorldwalkerRelicExpansion.installCampaign(Campaign);';
  assert(shopStart >= 0 && campaign[4].includes(shopEnd), '无法提取战役商店规则');
  vm.runInContext(cardData + ';\n' + campaign[4].slice(shopStart, campaign[4].indexOf(shopEnd) + shopEnd.length), realm);
  const engine = { module: { exports: {} }, console };
  vm.runInNewContext(battle.find(script => script.includes('class Game') && script.includes('const CARDS=')), engine);
  const { Game, CARDS } = engine.module.exports;
  const { Campaign: C, CampaignEnemies: enemies, WorldwalkerRelics: relics, WorldwalkerRelicExpansion: expansion, WorldwalkerChapterTwo: chapterTwo } = realm;
  relics.install(Game);
  expansion.installBattle(Game);
  const cards = Object.freeze(Object.fromEntries(Object.entries(CARDS).map(([k, d]) => [k, Object.freeze({
    key: k, name: d.name, kind: d.kind, faction: d.faction, attack: d.atk, hp: d.hp, deploy: d.deploy, duration: d.duration, text: d.text
  })])));
  return { Game, cards, C, enemies, relics, chapterTwo, sha256: hash(html) };
}

function combat(runtime, spec, entrants, duel = false) {
  const game = runtime.enemies.setup(runtime.Game, spec, true);
  game.setSelectedOpening?.(spec.deckMax ?? 60, [spec.deck.length, spec.enemyDeck.length]);
  if (!duel) {
    runtime.relics.attach(game, spec.relics);
    if (spec.relicOpeningDraw) { game.draw(0); game.relicLog('leyLantern'); }
  } else {
    const matchDeadline = game.matchDeadline.bind(game);
    game.matchDeadline = () => Math.min(rules.matchSeconds, matchDeadline());
  }
  game.autoRoundPause = false;
  game.interactiveOrdering = false;
  game.interactiveTriggers = false;
  const entity = u => u && ({
    id: u.id, key: u.key, kind: u.kind, state: u.state, owner: u.owner, atk: u.atk, hp: u.hp, maxHp: u.maxHp,
    shield: u.shieldTurn === game.turn ? u.shield || 0 : 0, charges: u.charges,
    remaining: Math.max(0, (u.readyAt || 0) - game.now), cooldown: Math.max(0, (u.rechargeAt || 0) - game.now)
  });
  function context(owner) {
    const side = i => {
      const p = game.p[i];
      return { hp: p.hp, maxHp: p.maxHp, protected: game.turn < (p.guardUntilTurn || 0), handCount: p.hand.length,
        deckCount: p.deck.length, board: p.board.map(entity), grave: p.grave.map(entity) };
    };
    const mine = side(owner);
    mine.hand = game.p[owner].hand.map(entity);
    return { owner, active: game.active, turn: game.turn, now: game.now, budget: game.turnEndsAt - game.now,
      windup: game.c.attackWindup, response: game.c.responseWindow, cooldown: game.c.attackCooldown,
      pending: game.events.map(e => ({ source: e.source.id, target: e.target.id, damage: game.get(e.source)?.atk || 0 })),
      mine, enemy: side(1 - owner), cards: runtime.cards };
  }
  function add(policy, ctx) {
    const value = policy(ctx);
    if (value === undefined) return ctx.score;
    assert(Number.isFinite(value), '无效的战斗评分增量');
    return ctx.score + Math.max(-200, Math.min(200, value));
  }
  const aiPlan = game.aiPlan;
  game.aiPlan = function (owner, key) {
    const base = aiPlan.call(this, owner, key);
    const strategy = entrants[owner]?.deploy;
    if (!strategy || base.score <= -50) return base;
    return { ...base, score: add(strategy, { ...context(owner), key, score: base.score }) };
  };
  const attackScore = game.aiAttackScore;
  game.aiAttackScore = function (owner, unit, ref) {
    const score = attackScore.call(this, owner, unit, ref);
    const strategy = entrants[owner]?.attack;
    if (!strategy || score <= -50) return score;
    const target = ref.id === 'hero' ? { id: 'hero', hp: game.p[1 - owner].hp } : entity(game.get(ref));
    return add(strategy, { ...context(owner), unit: entity(unit), target, score });
  };
  const choose = game.choose;
  game.choose = function (owner, id, value) {
    const strategy = entrants[owner]?.choose;
    const choice = strategy && game.choices.find(c => c.id === id && c.owner === owner);
    if (choice) {
      const options = game.choiceOptions(choice).map(o => ({ ...o,
        entity: entity(game.controlSource(o.targetId ?? o.value)),
        handEntity: entity(game.controlSource(o.handId))
      }));
      const selection = strategy({ ...context(owner), choice: structuredClone(choice), options, value });
      if (selection !== undefined) {
        assert(options.some(o => o.value === selection), '效果选择返回了非法目标');
        value = selection;
      }
    }
    return choose.call(this, owner, id, value);
  };
  const bot = game.bot;
  game.bot = function (owner) {
    const policy = entrants[owner]?.battleBot;
    return policy ? policy(this, owner, bot) : bot.call(this, owner);
  };
  game.running = true;
  const limit = duel ? rules.matchSeconds + 1 : 1200;
  for (let step = 0; step < limit * 20 && !game.ended; step++) game.tick(.05);
  const hp = game.p.map(p => Math.max(0, p.hp));
  assert(hp.every(Number.isFinite), '战斗产生了无效生命数据');
  if (process.env.WORLDWALKER_TRACE === String(spec.seed)) console.error(JSON.stringify(game.history, null, 2));
  const winner = !game.ended || hp[0] === hp[1] ? null : hp[0] > hp[1] ? 0 : 1;
  return { ended: game.ended, winner, hp, seconds: +game.now.toFixed(2), turns: game.turn,
    plays: game.metrics.played, attacks: game.metrics.attacks };
}

function runCampaign(runtime, seed, ai) {
  const { C, cards, chapterTwo } = runtime;
  const run = C.create(seed);
  const log = [];
  const info = () => ({ phase: run.phase, run: structuredClone(run), node: structuredClone(C.node(run.current, run)),
    nodes: structuredClone(run.nodes), settings: structuredClone(C.settings(run)), cards });
  const decide = (method, options, fallback) => ai[method]?.({ ...info(), options: structuredClone(options) }) ?? fallback;
  const bought = new Set();
  for (let step = 0; step < 500; step++) {
    const node = C.node(run.current, run);
    if (run.phase === 'lost') break;
    if (run.phase === 'won') {
      if (run.chapter === 2) break;
      assert(chapterTwo.start(C, run), '第一章完成后无法进入第二章');
      continue;
    }
    if (run.phase === 'map' || run.phase === 'camp') {
      const atCamp = run.phase === 'camp';
      const rebuilt = (atCamp || C.fragments(run) >= 2) && ai.rebuild?.(info());
      if (rebuilt) {
        const before = [...run.deck, ...run.collection].sort();
        const after = [...rebuilt.deck, ...rebuilt.collection].sort();
        assert.deepEqual(after, before, '重组必须保留卡牌库存');
        const { deckMin, deckMax } = C.settings(run);
        assert(rebuilt.deck.length >= deckMin && rebuilt.deck.length <= deckMax, '重组牌数不合法');
        if (atCamp) {
          C.edit(run, rebuilt.deck, rebuilt.collection);
          assert(run.phase !== 'camp', '营地未正常结算');
          log.push({ type: 'rebuild', node: node.id, deckSize: run.deck.length });
          continue;
        }
        if (C.editByFragments(run, rebuilt.deck, rebuilt.collection)) log.push({ type: 'fragment rebuild', deckSize: run.deck.length });
      } else if (atCamp) {
        C.skipCamp(run);
        assert(run.phase !== 'camp', '营地未正常跳过');
        continue;
      }
    }
    switch (run.phase) {
      case 'map': {
        const options = run.frontier.map(id => C.node(id, run));
        const id = decide('route', options, first(options)?.id);
        assert(options.some(n => n.id === id), '路线不在合法前沿');
        C.enter(run, id);
        const entered = C.node(id, run);
        log.push({ type: 'route', chapter: run.chapter || 1, id, name: entered.name, stage: entered.type });
        bought.clear();
        break;
      }
      case 'battle': {
        const spec = C.battleSpec(run, rules);
        const result = combat(runtime, spec, [ai, null]);
        log.push({ type: 'battle', id: node.id, name: node.name, stage: node.type, seed: spec.seed, startHp: spec.hp, ...result });
        if (!result.ended) return { outcome: 'unresolved', chapter: run.chapter || 1, log };
        C.result(run, result.winner === 0, result.hp[0]);
        break;
      }
      case 'reward': {
        const index = decide('pack', run.packs, 0);
        const pack = run.packs[index];
        assert(pack, '奖励卡包索引不合法');
        log.push({ type: 'pack', node: node.id, id: pack.id, name: pack.name, cards: [...pack.cards] });
        C.claim(run, index);
        break;
      }
      case 'relic': {
        const id = decide('relic', run.relicOffer, first(run.relicOffer));
        assert(run.relicOffer.includes(id), '遗物不在候选范围');
        C.claimRelic(run, id);
        log.push({ type: 'relic', id });
        break;
      }
      case 'shop': {
        const stock = { cards: C.stock(run).map((item, index) => ({ ...item, index })).filter(i => !bought.has(i.index)),
          relics: C.relicStock(run) };
        const action = decide('shop', stock, null);
        if (!action) { C.complete(run); break; }
        if (action.type === 'card') {
          const item = stock.cards.find(i => i.index === action.index);
          assert(item && item.price <= run.gold, '商店卡牌购买不合法');
          C.buy(run, action.index);
          bought.add(action.index);
        } else {
          assert(action.type === 'relic' && stock.relics.some(i => i.id === action.id && i.price <= run.gold), '商店遗物购买不合法');
          C.buyRelic(run, action.id);
        }
        log.push({ type: 'shop', ...action });
        break;
      }
      case 'routeEvent': {
        const events = C.routeEvents;
        const options = events.events[node.routeEvent].choices.flatMap((choice, index) => events.canChoose(run, choice) ? [{ index, choice }] : []);
        const fallback = first(options);
        const selected = decide('event', options, fallback?.index ?? 'fallback');
        const action = typeof selected === 'object' ? selected : { index: selected };
        const choice = options.find(x => x.index === action.index)?.choice;
        const out = action.out ?? run.deck.find(k => !choice?.swap || run.collection.some(v => v !== k));
        const incoming = action.incoming ?? run.collection.find(k => !choice?.swap || k !== out);
        const trimmed = action.trimmed ?? run.deck.slice(0, events.trimCount(run));
        assert(events.choose(run, action.index, out, incoming, trimmed), '事件选择不合法');
        log.push({ type: 'event', node: node.id, id: node.routeEvent, index: action.index });
        break;
      }
      case 'story': {
        const options = chapterTwo.decisionOptions(node.id);
        const selected = decide('story', options, first(options));
        assert(chapterTwo.finishScene(C, run, selected), '剧情选择不合法');
        break;
      }
      case 'rest': C.rest(run); break;
      case 'chest': C.chest(run); break;
      case 'trail': C.complete(run); break;
      default: throw Error('未知战役阶段：' + run.phase);
    }
  }
  assert(['won', 'lost'].includes(run.phase), '战役流程超出步数限制');
  const chapter = run.chapter || 1;
  return { outcome: run.phase === 'won' && chapter === 2 ? 'clear' : 'loss', chapter, hp: run.hp, gold: run.gold,
    battlesWon: run.battles, deck: [...run.deck], collection: [...run.collection], relics: [...run.relics], log };
}

function round(runtime, seed, entrants) {
  const campaigns = entrants.map(ai => runCampaign(runtime, seed, ai));
  const [a, b] = campaigns.map(x => x.outcome);
  const duels = [];
  if ([a, b].includes('unresolved')) return { seed, winner: 'unresolved', campaigns, duels };
  if (a !== 'clear' || b !== 'clear') return { seed, winner: a === b ? 'tie' : a === 'clear' ? 'A' : 'B', campaigns, duels };
  const duelSeed = (seed ^ 0xc63dc659) >>> 0;
  for (const seats of [[0, 1], [1, 0]]) {
    const [left, right] = seats;
    const result = combat(runtime, { id: 'ai-competition', seed: duelSeed, hp: 30, maxHp: 30, enemyHp: 30, rules,
      deck: campaigns[left].deck, enemyDeck: campaigns[right].deck }, seats.map(i => entrants[i]), true);
    duels.push({ seats: seats.map(i => i ? 'B' : 'A'), seed: duelSeed, ...result,
      entrant: result.winner === null ? null : seats[result.winner] ? 'B' : 'A' });
  }
  const score = side => duels.filter(d => d.entrant === side).length;
  const winner = duels.some(d => !d.ended) ? 'unresolved' : score('A') === score('B') ? 'tie' : score('A') > score('B') ? 'A' : 'B';
  return { seed, winner, campaigns, duels };
}

if (require.main === module) {
  const { values: args } = parseArgs({ options: {
    a: { type: 'string' }, b: { type: 'string' }, seeds: { type: 'string', default: '42,20261128' },
    html: { type: 'string', default: path.resolve(__dirname, '../../../outputs/行走异度-电脑开发版-长战役.html') },
    out: { type: 'string' }
  } });
  assert(args.a, '请提供 --a 策略路径；未提供 --b 时只跑单方验证');
  const entryFiles = [args.a, args.b].filter(Boolean).map(file => path.resolve(file));
  const entrants = entryFiles.map(file => require(file));
  const seedList = args.seeds.split(',').map(s => {
    assert(/^\d+$/.test(s) && Number(s) <= 0xffffffff, '种子须为 32 位无符号整数');
    return Number(s);
  });
  assert.equal(new Set(seedList).size, seedList.length, '比赛种子不得重复');
  const runtime = load(args.html);
  const report = { rules, engine: runtime.sha256, policies: entryFiles.map((file, i) => ({
    name: entrants[i].name || path.basename(file), sha256: hash(fs.readFileSync(file))
  })), rounds: [] };
  for (const seed of seedList) {
    const result = args.b ? round(runtime, seed, entrants) : { seed, campaigns: [runCampaign(runtime, seed, entrants[0])] };
    report.rounds.push(result);
    console.log(JSON.stringify({ seed, winner: result.winner, campaigns: result.campaigns.map(r => ({
      outcome: r.outcome, chapter: r.chapter, hp: r.hp, battlesWon: r.battlesWon, deckSize: r.deck?.length,
      lastBattle: r.log.findLast(e => e.type === 'battle')?.name
    })), duels: result.duels }));
    if (args.out) fs.writeFileSync(args.out, JSON.stringify(report, null, 2) + '\n');
  }
}

module.exports = { load, combat, runCampaign, round };
