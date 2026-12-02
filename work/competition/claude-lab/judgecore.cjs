// Generated from work/competition/judge.cjs by Claude for local experiments: same loader, campaign flow and battle rules.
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
const { embeddedString } = require('../../batch-playtest/player.cjs');

const ROOT = path.resolve(__dirname, '../../..');
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
// Lab extension: env WW_HTML points at any dev build and skips the contest freeze check.
// Default is the frozen contest build (local copy from git, ignored), since outputs/ now holds newer builds.
const htmlPath = path.resolve(ROOT, process.env.WW_HTML || arg('html', 'work/competition/claude-lab/frozen-907a755f.html'));
const claudePath = path.resolve(ROOT, arg('claude', 'work/competition/worldwalker-claude.cjs'));
const gptPath = path.resolve(ROOT, arg('gpt', 'work/competition/worldwalker-gpt.cjs'));
const outPath = path.resolve(ROOT, arg('out', 'outputs/行走异度-AI通关赛-结果-20261128.json'));
const seeds = arg('seeds', '20261128,20261129,20261130').split(',').map(s => Number(s.trim()));
const FROZEN = '907a755fc396ae051ce1b41be0f4b608ec7f1dece6ce92f49abf20df14727732';
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const htmlHash = hash(htmlPath);
if (htmlHash !== FROZEN && !process.env.WW_HTML) throw Error('HTML 不是冻结版本：' + htmlHash);

function loadFrozen() {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const campaign = embeddedString(html, 'const CAMPAIGN_HTML=');
  const battle = embeddedString(campaign, 'const BATTLE_HTML=');
  const page = embeddedString(battle, 'const LOCALIZED_PAGES={"zh": ');
  const scripts = source => [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const campaignScripts = scripts(campaign);
  const battleScripts = scripts(page);
  // Lab extension (2026-11-29): env WW_SRC_PATCH = JSON file of [find, replace] pairs applied to the battle
  // engine script before it runs. Each find must occur exactly once. Used to try card changes without rebuilding.
  if (process.env.WW_SRC_PATCH) {
    const i = battleScripts.findIndex(s => s.includes('const CARDS=') && s.includes('root.TimePact=api'));
    for (const [find, replace] of JSON.parse(fs.readFileSync(path.resolve(process.env.WW_SRC_PATCH), 'utf8').replace(/^﻿/, ''))) {
      const n = battleScripts[i].split(find).length - 1;
      if (n !== 1) throw Error(`WW_SRC_PATCH: ${n} matches for ${JSON.stringify(find).slice(0, 80)}`);
      battleScripts[i] = battleScripts[i].replace(find, () => replace);
    }
  }
  // Lab extension: env WW_CAMP_PATCH = same format, applied to the campaign scripts (enemies, campaign rules).
  if (process.env.WW_CAMP_PATCH) {
    for (const [find, replace] of JSON.parse(fs.readFileSync(path.resolve(process.env.WW_CAMP_PATCH), 'utf8').replace(/^﻿/, ''))) {
      // The enemies script is embedded more than once (campaign core and adventure page); patch every copy.
      const hits = campaignScripts.map((s, i) => [i, s.split(find).length - 1]).filter(([, n]) => n);
      if (!hits.length) throw Error(`WW_CAMP_PATCH: no match for ${JSON.stringify(find).slice(0, 80)}`);
      for (const [i] of hits) campaignScripts[i] = campaignScripts[i].split(find).join(replace);
    }
  }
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
  const startHp = run.hp, nodeType = C.node(run.current, run)?.type;
  const spec = C.battleSpec(run);
  const g = C.enemies.setup(Game, spec, true);
  if (Relics?.attach) Relics.attach(g, spec.relics || []);
  g.campaignId = spec.id || run.current;
  installBots(g, contestant.battleBot, null);
  g.running = true;
  g.interactiveOrdering = true;
  g.interactiveTriggers = true;
  g.autoRoundPause = false;
  // Lab extension: env WW_TICKS raises the per-battle tick cap (6400 × 0.05 s = 320 s) for longer match limits.
  for (let tick = 0; tick < Number(process.env.WW_TICKS || 6400) && !g.ended; tick++) g.tick(.05);
  const [hp, enemyHp] = g.p.map(p => Math.max(0, p.hp));
  const win = hp > 0 && (enemyHp === 0 || hp > enemyHp);
  const error = g.__judgeBotError || null;
  C.result(run, win, hp);
  return { node: run.current, win, hp, enemyHp, ended: g.ended, error, turns: g.turn, seconds: g.now, enemy: spec.id, startHp, nodeType, deckSize: run.deck.length };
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

function duel(seed, claudeDeck, gptDeck, claude, gpt) {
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
  for (let tick = 0; tick < 6400 && !g.ended; tick++) g.tick(.05);
  const [hp0, hp1] = g.p.map(p => Math.max(0, p.hp));
  return {
    seed, winner: hp0 > hp1 ? 'Claude' : hp1 > hp0 ? 'GPT' : 'draw',
    hp: [hp0, hp1], ended: g.ended, turns: g.turn, seconds: g.now,
    error: g.__judgeBotError || null
  };
}


module.exports = { env, loadContestant, campaign, duel, Game, CARDS, C, W, Relics };
