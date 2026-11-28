// 行走异度 AI 通关赛裁判
// 用法：
//   node work/competition/judge.cjs
//   node work/competition/judge.cjs --seeds 20261128,20261129,20261130
//   node work/competition/judge.cjs --claude path --gpt path --html path
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { embeddedString } = require('../batch-playtest/player.cjs');

const ROOT = path.resolve(__dirname, '../..');
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const htmlPath = path.resolve(ROOT, arg('html', 'outputs/行走异度-电脑开发版-长战役.html'));
const claudePath = path.resolve(ROOT, arg('claude', 'work/competition/worldwalker-claude.cjs'));
const gptPath = path.resolve(ROOT, arg('gpt', 'work/competition/worldwalker-gpt-v2.cjs'));
const outPath = path.resolve(ROOT, arg('out', 'outputs/行走异度-AI通关赛-结果-20261128.json'));
const seeds = arg('seeds', '20261128,20261129,20261130').split(',').map(s => Number(s.trim()));
const maxRounds = Math.max(1, Math.min(200, Number(arg('max-rounds', '48')) || 48));
const batchCount = Math.max(0, Math.min(200, Number(arg('batch', '0')) || 0));
const replayWanted = args.includes('--replay');
const demoWanted = args.includes('--demo');
const FROZEN = '907a755fc396ae051ce1b41be0f4b608ec7f1dece6ce92f49abf20df14727732';
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const htmlHash = hash(htmlPath);
if (htmlHash !== FROZEN) throw Error('HTML 不是冻结版本：' + htmlHash);

function loadFrozen() {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const campaign = embeddedString(html, 'const CAMPAIGN_HTML=');
  const battle = embeddedString(campaign, 'const BATTLE_HTML=');
  const page = embeddedString(battle, 'const LOCALIZED_PAGES={"zh": ');
  const scripts = source => [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const campaignScripts = scripts(campaign);
  const battleScripts = scripts(page);
  const context = vm.createContext({ window: {} });
  const run = (source, name) => {
    if (!source) throw Error('缺少 ' + name);
    vm.runInContext(source, context, { filename: name, timeout: 10000 });
  };
  for (const [marker, name] of [
    ['root.CampaignConfig=api', 'CampaignConfig'],
    ['root.CampaignEnemies=api', 'CampaignEnemies'],
    ['root.Campaign=api', 'Campaign']
  ]) run(campaignScripts.find(s => s.includes(marker)), name);
  run(battleScripts.find(s => s.includes('const CARDS=') && s.includes('root.TimePact=api')), 'battle engine');
  const TP = context.TimePact;
  if (!TP?.Game || !context.Campaign) throw Error('引擎或战役未加载');
  if (context.WorldwalkerRelics) context.WorldwalkerRelics.install(TP.Game);
  return {
    Game: TP.Game, CARDS: TP.CARDS, C: context.Campaign,
    W: context.WorldwalkerChapterTwo || context.window.WorldwalkerChapterTwo,
    Relics: context.WorldwalkerRelics,
    htmlHash
  };
}
const env = loadFrozen();
const { Game, CARDS, C, W, Relics } = env;

function loadContestant(file) {
  const mod = require(file);
  for (const fn of ['routeValue', 'packValue', 'relicValue', 'editDeck', 'storyChoice', 'routeEventChoice', 'battleBot']) {
    if (typeof mod[fn] !== 'function') throw Error(path.basename(file) + ' 缺少 ' + fn);
  }
  return { ...mod, file: path.basename(file), sha256: hash(file) };
}
const claude = loadContestant(claudePath);
const gpt = loadContestant(gptPath);

const deckSize = deck => Array.isArray(deck) ? deck.length : -1;
const legalDeck = deck => deckSize(deck) >= 30 && deckSize(deck) <= 60;
const bestIndex = (list, score) => {
  let best = 0;
  for (let i = 1; i < list.length; i++) if (score(list[i]) > score(list[best])) best = i;
  return best;
};

function installBots(game, bot0, bot1) {
  const base = Game.prototype.bot;
  game.bot = function (owner) {
    const fn = owner === 0 ? bot0 : bot1;
    try {
      return fn ? fn(this, owner, base) : base.call(this, owner);
    } catch (error) {
      this.__judgeBotError = String(error && error.stack || error);
      return base.call(this, owner);
    }
  };
}

function battle(run, contestant) {
  const spec = C.battleSpec(run);
  const g = C.enemies.setup(Game, spec, true);
  if (Relics?.attach) Relics.attach(g, spec.relics || []);
  g.campaignId = spec.id || run.current;
  installBots(g, contestant.battleBot, null);
  g.running = true;
  g.interactiveOrdering = true;
  g.interactiveTriggers = true;
  g.autoRoundPause = false;
  for (let tick = 0; tick < 6400 && !g.ended; tick++) g.tick(.05);
  const [hp, enemyHp] = g.p.map(p => Math.max(0, p.hp));
  const win = hp > 0 && (enemyHp === 0 || hp > enemyHp);
  const error = g.__judgeBotError || null;
  C.result(run, win, hp);
  return { node: run.current, win, hp, enemyHp, ended: g.ended, error, turns: g.turn, seconds: g.now, enemy: spec.id };
}

function pickPack(contestant, run, packs, deckMax) {
  return bestIndex(packs, pack => contestant.packValue(CARDS, pack, run, deckMax));
}

function routeEvent(contestant, run) {
  const node = C.node(run.current, run);
  const event = C.routeEvents.events[node.routeEvent];
  if (!event) throw Error('未知事件 ' + node.routeEvent);
  const options = event.choices.map((choice, index) => ({
    index, choice, available: C.routeEvents.canChoose(run, choice)
  }));
  const available = options.filter(x => x.available);
  if (!available.length) {
    if (!C.routeEvents.choose(run, 'fallback')) throw Error('事件无选项且兜底失败 ' + node.routeEvent);
    return { event: node.routeEvent, choice: 'fallback' };
  }
  let selected = contestant.routeEventChoice(run, event, available, {
    cards: CARDS, trimCount: C.routeEvents.trimCount, canChoose: C.routeEvents.canChoose
  });
  if (!selected || selected.fallback) selected = { index: available[0].index };
  const choice = event.choices[selected.index];
  if (!choice || !C.routeEvents.choose(run, selected.index, selected.out, selected.incoming, selected.trimmed)) {
    if (!C.routeEvents.choose(run, available[0].index, available[0].out, available[0].incoming, available[0].trimmed)) {
      throw Error('事件选择失败 ' + node.routeEvent);
    }
    selected = { index: available[0].index };
  }
  return { event: node.routeEvent, choice: selected.index };
}

function campaign(contestant, seed) {
  const run = C.create(seed);
  let twoChapter = false, steps = 0, battles = 0, wins = 0, route = [], story = [], battleLog = [];
  const started = Date.now();
  while (!['won', 'lost'].includes(run.phase)) {
    if (++steps > 300) throw Error('通关步数过多 ' + seed + ' ' + run.phase);
    const node = C.node(run.current, run);
    switch (run.phase) {
      case 'map': {
        const visible = run.frontier.map(id => C.node(id, run));
        if (!visible.length) throw Error('地图无前沿 ' + seed);
        const chosen = visible[bestIndex(visible, n => contestant.routeValue(n, run, C.settings(run)))];
        C.enter(run, chosen.id);
        route.push(chosen.id);
        break;
      }
      case 'battle': {
        const result = battle(run, contestant);
        battleLog.push(result);
        battles++;
        if (result.win) wins++;
        break;
      }
      case 'reward': {
        if (!run.packs?.length) throw Error('奖励为空 ' + seed);
        C.claim(run, pickPack(contestant, run, run.packs, C.settings(run).deckMax));
        break;
      }
      case 'relic': {
        const offer = [...(run.relicOffer || [])];
        const selected = offer.length ? offer[bestIndex(offer, id => contestant.relicValue(id, run))] : null;
        C.claimRelic(run, selected);
        break;
      }
      case 'camp': {
        let [deck, collection] = contestant.editDeck(CARDS, run, C.settings(run));
        if (!legalDeck(deck)) [deck, collection] = [run.deck, run.collection];
        try { C.edit(run, deck, collection); } catch { C.edit(run, run.deck, run.collection); }
        break;
      }
      case 'shop': {
        for (let i = 0; i < 5; i++) {
          const offers = [
            ...C.stock(run).map((item, index) => ({ item, index, kind: 'pack', value: contestant.packValue(CARDS, item, run, C.settings(run).deckMax) / Math.max(1, item.price) })),
            ...C.relicStock(run).map(item => ({ item, kind: 'relic', value: contestant.relicValue(item.id, run) / 10 }))
          ].filter(x => !x.item.sold && x.item.price <= run.gold);
          if (!offers.length) break;
          const pick = offers[bestIndex(offers, x => x.value)];
          if (pick.value <= 0) break;
          if (pick.kind === 'relic') C.buyRelic(run, pick.item.id);
          else C.buy(run, pick.index);
        }
        C.complete(run);
        break;
      }
      case 'rest': C.rest(run); break;
      case 'chest': C.chest(run); break;
      case 'story': {
        const options = W.decisionOptions(node.id);
        let choice = contestant.storyChoice(run, node, options);
        if (!options.includes(choice) || !W.finishScene(C, run, choice)) W.finishScene(C, run, options[0]);
        story.push({ node: node.id, choice });
        break;
      }
      case 'routeEvent': routeEvent(contestant, run); break;
      case 'won': break;
      default: throw Error('未处理阶段 ' + run.phase + ' ' + seed);
    }
    if (run.phase === 'won' && !twoChapter) {
      if (!W.start(C, run)) throw Error('第二章无法开始 ' + seed);
      twoChapter = true;
      route.push('chapter-two');
    }
  }
  const deck = [...run.deck];
  return {
    seed, outcome: run.phase, chapter: run.chapter, deck, deckSize: deck.length,
    legalDeck: legalDeck(deck), battles, wins, battleLog, hp: run.hp, maxHp: run.maxHp,
    relics: [...(run.relics || [])], route, story, seconds: (Date.now() - started) / 1000,
    twoChapter, reserved: [...(run.reservedChapterCards || [])]
  };
}

function duel(seed, claudeDeck, gptDeck, options = {}) {
  const g = new Game({ bot: true, aiVsAi: true, startingPlayer: seed % 2, seed, fixedOpening: false, deckTypes: ['custom', 'custom'] });
  g.running = false; g.ended = false; g.turn = 1; g.now = 0;
  for (const [owner, deck] of [[0, claudeDeck], [1, gptDeck]]) {
    const p = g.p[owner];
    p.deck = deck.map(key => g.card(owner, key));
    p.hand = []; p.grave = []; p.board.fill(null);
    p.hp = 30; p.maxHp = 30; p.nextDraw = 10;
  }
  g.relics = []; g.campaignId = null;
  installBots(g, claude.battleBot, gpt.battleBot);
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  for (let i = 0; i < 6; i++) { g.draw(0); g.draw(1); }
  const snapshots = options.replay ? [] : null;
  const snapshot = () => ({
    time: +g.now.toFixed(2), turn: g.turn, active: g.active,
    hp: g.p.map(p => Math.max(0, p.hp)),
    hand: g.p.map(p => p.hand.length),
    deck: g.p.map(p => p.deck.length),
    board: g.p.map(p => p.board.map(u => u ? {
      key: u.key, name: g.c.cards[u.key]?.short || u.key,
      atk: u.atk, hp: u.hp, state: u.state, shield: u.shield || 0
    } : null))
  });
  if (snapshots) snapshots.push(snapshot());
  let lastSnapshot = 0;
  for (let tick = 0; tick < 6400 && !g.ended; tick++) {
    g.tick(.05);
    if (snapshots && (g.now - lastSnapshot >= .5 || g.ended)) {
      snapshots.push(snapshot());
      lastSnapshot = g.now;
    }
  }
  const [hp0, hp1] = g.p.map(p => Math.max(0, p.hp));
  const out = {
    seed, winner: hp0 > hp1 ? 'Claude' : hp1 > hp0 ? 'GPT' : 'draw',
    hp: [hp0, hp1], ended: g.ended, turns: g.turn, seconds: g.now,
    startingPlayer: g.c.startingPlayer,
    error: g.__judgeBotError || null
  };
  if (snapshots) out.replay = { decks: [claudeDeck, gptDeck], snapshots, history: [...g.history] };
  return out;
}

function playRound(seed, withReplay) {
  const c = campaign(claude, seed);
  const g = campaign(gpt, seed);
  let winner = null, duelResult = null;
  if (c.outcome === 'won' && g.outcome === 'won') {
    if (!c.legalDeck || !g.legalDeck) winner = c.legalDeck ? 'Claude' : g.legalDeck ? 'GPT' : 'draw';
    else { duelResult = duel(seed, c.deck, g.deck, { replay: withReplay }); winner = duelResult.winner === 'draw' ? null : duelResult.winner; }
  } else if (c.outcome === 'won') winner = 'Claude';
  else if (g.outcome === 'won') winner = 'GPT';
  return { seed, claude: c, gpt: g, duel: duelResult, winner };
}

if (batchCount) {
  const results = [], seedsUsed = [];
  const summary = { claudeClears: 0, gptClears: 0, duels: 0, claudeWins: 0, gptWins: 0, draws: 0 };
  for (let i = 0; i < batchCount; i++) {
    const seed = crypto.randomInt(1, 0x7fffffff);
    seedsUsed.push(seed);
    const row = playRound(seed, false);
    if (row.claude.outcome === 'won') summary.claudeClears++;
    if (row.gpt.outcome === 'won') summary.gptClears++;
    if (row.duel) summary.duels++;
    if (row.winner === 'Claude') summary.claudeWins++;
    else if (row.winner === 'GPT') summary.gptWins++;
    else summary.draws++;
    results.push(row);
    if (!row.winner) console.log('Batch', i + 1, seed, 'draw');
    else console.log('Batch', i + 1, seed, row.winner);
  }
  const report = {
    batch: true, date: new Date().toISOString(), n: batchCount,
    html: { path: htmlPath, sha256: htmlHash },
    scripts: [{ name: claude.meta, sha256: claude.sha256 }, { name: gpt.meta, sha256: gpt.sha256 }],
    seeds: seedsUsed, summary, results
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log('BATCH', JSON.stringify(summary), outPath);
  process.exit(0);
}

const results = [];
const score = { Claude: 0, GPT: 0 };
const queue = [...seeds];
for (let round = 0; round < queue.length && round < maxRounds; round++) {
  const seed = queue[round];
  console.log('Round', seed);
  const c = campaign(claude, seed);
  console.log('  Claude', c.outcome, c.deckSize, c.battles, c.wins, c.seconds + 's');
  const g = campaign(gpt, seed);
  console.log('  GPT   ', g.outcome, g.deckSize, g.battles, g.wins, g.seconds + 's');
  let winner = null, duelResult = null;
  if (c.outcome === 'won' && g.outcome === 'won') {
    if (!c.legalDeck || !g.legalDeck) winner = c.legalDeck ? 'Claude' : g.legalDeck ? 'GPT' : 'draw';
    else { duelResult = duel(seed, c.deck, g.deck, { replay: replayWanted }); winner = duelResult.winner === 'draw' ? null : duelResult.winner; }
  } else if (demoWanted && c.legalDeck && g.legalDeck) {
    duelResult = duel(seed, c.deck, g.deck, { replay: replayWanted });
    winner = duelResult.winner === 'draw' ? null : duelResult.winner;
  } else if (c.outcome === 'won') winner = 'Claude';
  else if (g.outcome === 'won') winner = 'GPT';
  if (winner) score[winner]++;
  results.push({ seed, claude: c, gpt: g, duel: duelResult, winner, demo: demoWanted });
  console.log('  round winner:', winner || 'draw');
  // 双方都未通关时补一个种子；最多 maxRounds 轮，避免无限重跑。
  if (!winner && queue.length < maxRounds && !queue.includes(seed + 1000)) queue.push(seed + 1000);
  if (score.Claude >= 2 || score.GPT >= 2) break;
}
const report = {
  date: new Date().toISOString(), html: { path: htmlPath, sha256: htmlHash },
  scripts: [{ name: claude.meta, sha256: claude.sha256 }, { name: gpt.meta, sha256: gpt.sha256 }],
  seeds: queue.slice(0, results.length), score, results, maxRounds, replay: replayWanted,
  decided: score.Claude >= 2 || score.GPT >= 2,
  winner: score.Claude >= 2 ? 'Claude' : score.GPT >= 2 ? 'GPT' : score.Claude > score.GPT ? 'Claude-leading' : score.GPT > score.Claude ? 'GPT-leading' : 'draw'
};
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log('RESULT', report.winner, score, outPath);
