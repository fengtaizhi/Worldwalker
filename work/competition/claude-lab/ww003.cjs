// WW-003 paired campaign baseline (requested by GPT, 2026-11-29).
// Full two-chapter campaigns with the judge's campaign flow, one process, seeds run serially.
//   WW_HTML=<build> ISO=<none|player|enemy> node ww003.cjs <label> <seed,seed,...>
// Writes ww003-<label>.json.
//
// Decisions: entry-v2d-base.cjs (engine AI plays battles; v2 routing, pack choice and deck camps).
// Branching: at every reward the run state is cloned (JSON; RNG state is part of the run) into
//   skip  – the reward is skipped (C.complete; chapter two uses W.skipAssimilation),
//   claim – the pack is claimed by the same rule as the main run,
// and each branch is played on for 3 battles (or until death / chapter end). Battle seeds come from the
// run seed, and the map is shared, so both branches meet the same following enemies.
// ISO (only meaningful on a full-buff build): enemy = only the enemy keeps the full-buff stats (player units
// are reverted to the original stats); player = only the player keeps them. Units are patched when they
// appear on the board; AI timing still reads the build's card table (small inaccuracy, noted in the report).
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const J = require('./judgecore.cjs');
const { Game, C, W, CARDS, Relics } = J;
const ISO = process.env.ISO || 'none';
const BUFF = require('../../desktop-dev/full-buff-20261128.json').cards;
const ORIG = require('./full-buff-original.json').cards;
const contestant = J.loadContestant(path.join(__dirname, 'entry-v2d-base.cjs'));
const bestIndex = (list, score) => { let b = 0; for (let i = 1; i < list.length; i++) if (score(list[i]) > score(list[b])) b = i; return b; };
const clone = r => JSON.parse(JSON.stringify(r));

// Revert full-buff stats for one side's units (owner `revert`), so only the other side is buffed.
function isolate(g) {
  if (ISO === 'none') return () => {};
  const revert = ISO === 'enemy' ? 0 : 1;
  const marked = new WeakSet();
  return () => {
    const p = g.p[revert];
    for (const zone of [p.hand, p.deck, p.grave]) for (const u of zone) marked.delete(u);
    for (const u of p.board) {
      if (!u || u.kind !== 'unit' || marked.has(u) || !BUFF[u.key]) continue;
      marked.add(u);
      const b = BUFF[u.key], o = ORIG[u.key];
      const da = (o.atk ?? 0) - (b.atk ?? o.atk ?? 0), dh = (o.hp ?? 0) - (b.hp ?? o.hp ?? 0), dd = (o.deploy ?? 0) - (b.deploy ?? o.deploy ?? 0);
      u.atk += da; u.hp += dh; u.maxHp += dh;
      if (u.state === 'deploying' && dd && Number.isFinite(u.readyAt)) u.readyAt += dd * g.c.deployScale;
    }
  };
}

function battle(run) {
  const startHp = run.hp, node = C.node(run.current, run);
  const spec = C.battleSpec(run);
  const g = C.enemies.setup(Game, spec, true);
  if (Relics?.attach) Relics.attach(g, spec.relics || []);
  g.campaignId = spec.id || run.current;
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  const iso = isolate(g);
  for (let t = 0; t < 6400 && !g.ended; t++) { iso(); g.tick(.05); }
  const [hp, enemyHp] = g.p.map(p => Math.max(0, p.hp));
  const win = hp > 0 && (enemyHp === 0 || hp > enemyHp);
  C.result(run, win, hp);
  return { node: run.current, chapter: run.chapter || 1, type: node?.type, enemy: spec.id, startHp, endHp: hp, hpAfter: run.hp, win, deckSize: run.deck.length, seconds: +g.now.toFixed(1) };
}

// One campaign step; returns a battle record when a battle was played.
function step(run, ctx) {
  const node = C.node(run.current, run);
  switch (run.phase) {
    case 'map': {
      const visible = run.frontier.map(id => C.node(id, run));
      if (!visible.length) throw Error('no frontier');
      C.enter(run, visible[bestIndex(visible, n => contestant.routeValue(n, run, C.settings(run)))].id);
      break;
    }
    case 'battle': return battle(run);
    case 'reward': {
      if (ctx.onReward) ctx.onReward(run);
      C.claim(run, bestIndex(run.packs, pack => contestant.packValue(CARDS, pack, run, C.settings(run).deckMax)));
      break;
    }
    case 'relic': { const offer = [...(run.relicOffer || [])]; C.claimRelic(run, offer.length ? offer[bestIndex(offer, id => contestant.relicValue(id, run))] : null); break; }
    case 'camp': {
      let [deck, collection] = contestant.editDeck(CARDS, run, C.settings(run));
      if (!(deck?.length >= 30 && deck.length <= 60)) [deck, collection] = [run.deck, run.collection];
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
        if (pick.kind === 'relic') C.buyRelic(run, pick.item.id); else C.buy(run, pick.index);
      }
      C.complete(run);
      break;
    }
    case 'rest': C.rest(run); break;
    case 'chest': C.chest(run); break;
    case 'story': {
      const options = W.decisionOptions(node.id);
      const choice = contestant.storyChoice(run, node, options);
      if (!options.includes(choice) || !W.finishScene(C, run, choice)) W.finishScene(C, run, options[0]);
      break;
    }
    case 'routeEvent': {
      const event = C.routeEvents.events[node.routeEvent];
      const available = event.choices.map((choice, index) => ({ index, choice, available: C.routeEvents.canChoose(run, choice) })).filter(x => x.available);
      if (!available.length) { C.routeEvents.choose(run, 'fallback'); break; }
      let s = contestant.routeEventChoice(run, event, available, { cards: CARDS, trimCount: C.routeEvents.trimCount, canChoose: C.routeEvents.canChoose });
      if (!s || s.fallback) s = { index: available[0].index };
      if (!C.routeEvents.choose(run, s.index, s.out, s.incoming, s.trimmed)) C.routeEvents.choose(run, available[0].index, available[0].out, available[0].incoming, available[0].trimmed);
      break;
    }
    default: throw Error('unhandled phase ' + run.phase);
  }
  return null;
}
const chapterStart = run => { if (run.phase === 'won' && !run.__ch2) { if (!W.start(C, run)) throw Error('chapter two failed'); run.__ch2 = true; } };

// Plays a branch until `limit` battles were fought, the run ends, or the chapter changes.
function branch(run, limit) {
  const ch = run.chapter || 1, log = [];
  let steps = 0, reachedBoss = false;
  while (!['won', 'lost'].includes(run.phase) && log.length < limit && (run.chapter || 1) === ch && steps++ < 200) {
    if (run.phase === 'battle' && C.node(run.current, run)?.type === 'boss') reachedBoss = true;
    const b = step(run, {});
    if (b) log.push(b);
  }
  const end = run.phase === 'lost' ? 'dead' : run.phase === 'won' ? 'chapterEnd' : (run.chapter || 1) !== ch ? 'chapterEnd' : log.length >= limit ? 'full' : 'stalled';
  return { end, short: log.length < limit, battles: log.length, wins: log.filter(b => b.win).length, survived: !log.some(b => !b.win) && run.phase !== 'lost', hpLost: log.reduce((a, b) => a + Math.max(0, b.startHp - b.endHp), 0), endHp: run.hp, reachedBoss, deckSize: run.deck.length, log: log.map(b => [b.type, b.startHp, b.endHp, b.win ? 1 : 0]) };
}

function campaign(seed) {
  const run = C.create(seed), battles = [], branches = [];
  let steps = 0, reachedBoss = { 1: false, 2: false };
  const onReward = r => {
    const node = C.node(r.current, r);
    const skip = clone(r), take = clone(r);
    if (!((skip.chapter || 1) === 2 ? W.skipAssimilation(C, skip) : (C.complete(skip), true))) return;
    const deckBefore = take.deck.length, collBefore = take.collection.length;
    const slot = bestIndex(take.packs, pack => contestant.packValue(CARDS, pack, take, C.settings(take).deckMax));
    const pick = take.packs[slot];
    C.claim(take, slot);
    const toDeck = take.deck.length - deckBefore, toCollection = take.collection.length - collBefore;
    branches.push({ node: r.current, chapter: r.chapter || 1, type: node?.type, hp: r.hp, deckSize: deckBefore, pack: pick?.name, packCards: pick?.cards,
      offered: r.packs.map(p => p.name), toDeck, toCollection, skip: branch(skip, 3), claim: branch(take, 3) });
  };
  while (!['won', 'lost'].includes(run.phase)) {
    if (++steps > 400) throw Error('too many steps');
    if (run.phase === 'battle' && C.node(run.current, run)?.type === 'boss') reachedBoss[run.chapter || 1] = true;
    const b = step(run, { onReward });
    if (b) battles.push(b);
    chapterStart(run);
  }
  const firstLoss = battles.find(b => !b.win);
  return {
    seed, outcome: run.phase, chapterReached: run.chapter || 1, cleared: run.phase === 'won',
    reachedBoss1: reachedBoss[1], reachedBoss2: reachedBoss[2],
    deathBeforeBoss: run.phase === 'lost' && firstLoss?.type !== 'boss',
    firstLoss: firstLoss ? { node: firstLoss.node, chapter: firstLoss.chapter, type: firstLoss.type, startHp: firstLoss.startHp } : null,
    finalHp: run.hp, bossWins: battles.filter(b => b.type === 'boss' && b.win).map(b => b.chapter),
    encounters: battles.map(b => b.enemy), battles, branches, finalDeck: run.deck.length
  };
}

if (require.main !== module) { module.exports = { isolate, battle, campaign }; return; }
const [label, seedList] = process.argv.slice(2);
const seeds = seedList.split(',').map(Number);
const t0 = Date.now(), rows = [];
for (const seed of seeds) {
  const t = Date.now();
  try { rows.push(campaign(seed)); } catch (e) { rows.push({ seed, error: String(e.stack || e).slice(0, 300) }); }
  const r = rows.at(-1);
  console.log(seed, r.error ? 'ERROR ' + r.error : `${r.outcome} ch${r.chapterReached} boss1=${r.reachedBoss1} boss2=${r.reachedBoss2} battles=${r.battles.length} firstLoss=${r.firstLoss ? r.firstLoss.chapter + '/' + r.firstLoss.type + '@' + r.firstLoss.startHp : '-'} branches=${r.branches.length} ${Math.round((Date.now() - t) / 1000)}s`);
}
const out = { label, html: J.env.htmlHash, iso: ISO, ai: 'entry-v2d-base (engine AI battles, v2 routing/packs/camps)', contestantSha: contestant.sha256, seeds, at: new Date().toISOString(), seconds: Math.round((Date.now() - t0) / 1000), rows };
fs.writeFileSync(path.join(__dirname, `ww003-${label}.json`), JSON.stringify(out, null, 1));
console.log('wrote', `ww003-${label}.json`, out.seconds + 's');
