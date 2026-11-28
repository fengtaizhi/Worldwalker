// Claude's campaign-clearing AI for the 行走异度 contest.
// Plays one full campaign (chapter one + chapter two) on a given seed with the player-edition rules in
// ../../rules, simulating every battle with the real engine (both sides driven by the engine AI).
// Strategy lives in the campaign decisions: route, packs, shop, relics, and keeping a lean 30-card deck.
//
//   node tools/contest/claude-runner.cjs <seed> [--out file.json] [--quiet]
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const R = require('../../rules/campaign.js');
const B = require('../../rules/battle_zh.js');
const { CampaignController } = require('../../bridge/campaign_controller.js');

const CARDS = R.CARD_DATA;
const CFG = R.CampaignConfig.defaults();

// ---------- card value: stats per second of deployment, effects and spells get a flat bonus ----------
const valueCache = {};
function cardValue(key) {
  if (valueCache[key] !== undefined) return valueCache[key];
  const d = CARDS[key];
  if (!d) return (valueCache[key] = 0);
  const deploy = Math.max(1, d.deploy || 5);
  const effect = d.text && d.text.length > 4 ? 2.5 : 0;
  let v;
  if (d.kind === 'unit') v = ((d.atk || 0) * 1.15 + (d.hp || 0) * 0.85 + effect) / (deploy + 3);
  else v = (4.2 + effect * 0.6) / (deploy + 3);
  // Very slow cards rarely land before the turn ends; punish them.
  if (deploy > 15) v *= 0.55;
  return (valueCache[key] = v);
}
// Value of a deck = mean of its best 30 cards, with diminishing returns for many copies of one name.
function deckScore(keys) {
  const counts = {};
  const vals = keys.map(k => { counts[k] = (counts[k] || 0) + 1; return cardValue(k) * (counts[k] > 4 ? 0.85 : 1); });
  vals.sort((a, b) => b - a);
  const top = vals.slice(0, CFG.deckMin);
  return top.reduce((a, b) => a + b, 0) / Math.max(1, top.length);
}

// ---------- battle simulation: the real engine, engine AI on both sides ----------
function fight(spec) {
  const g = B.CampaignEnemies.setup(B.Game, spec, true);
  g.setSelectedOpening?.(spec.deckMax || 60, [spec.deck.length, spec.enemyDeck.length]);
  B.WorldwalkerBattleAchievements.attach(g, true);
  B.WorldwalkerRelics.attach(g, spec.relics || []);
  if (spec.relicOpeningDraw) { g.draw(0); g.relicLog?.('leyLantern'); }
  g.autoRoundPause = false; g.interactiveOrdering = false; g.interactiveTriggers = false;
  g.running = true;
  for (let i = 0; i < 900 * 20 && !g.ended; i++) g.tick(0.05);
  const me = g.p[0].hp, foe = g.p[1].hp;
  if (process.env.CLAUDE_DEBUG) console.log('  fight', spec.id, 'start', spec.hp, '/', spec.maxHp, 'enemyHp', spec.enemyHp, 'deck', spec.deck.length, 'vs', spec.enemyDeck.length, '-> me', me, 'foe', foe, 'ended', g.ended, 't', g.now.toFixed(1), 'turn', g.turn, 'result', g.result);
  const win = foe <= 0 && me > 0 ? true : me <= 0 ? false : me > foe;
  return { win, hp: Math.max(1, Math.min(me, spec.maxHp || me)), report: B.WorldwalkerBattleAchievements.report(g), time: g.now };
}

// ---------- route choice ----------
function nodeScore(ctl, id) {
  const r = ctl.run, n = ctl.C.node(id, r), ratio = r.hp / r.maxHp;
  switch (n.type) {
    case 'rest': return ratio < 0.45 ? 100 : ratio < 0.75 ? 40 : 5;
    case 'camp': return r.collection.length >= 6 ? 70 : 25;
    case 'shop': return r.gold >= CFG.shopBase ? 55 : 8;
    case 'chest': return 50;
    case 'battle': return ratio > 0.35 ? 45 : 10;
    case 'elite': return ratio > 0.7 ? 48 : ratio > 0.5 ? 20 : 2;
    case 'boss': return 60;
    case 'story': return 30;
    case 'routeEvent': return 28;
    default: return 20;
  }
}

// ---------- simulation-based estimates (each simulated battle takes tens of milliseconds) ----------
// Battle spec for any node, as if we entered it now, computed on a copy of the run.
function specFor(ctl, id, deck) {
  const rc = JSON.parse(JSON.stringify(ctl.run));
  rc.current = id;
  try {
    const spec = ctl.C.battleSpec(rc, {});
    if (deck) spec.deck = [...deck];
    return spec;
  } catch { return null; }
}
// Win rate of `deck` against node `id` over n seeds (full HP unless hp is given).
function simWin(ctl, id, deck, n = 6, hp = null) {
  const base = specFor(ctl, id, deck);
  if (!base) return 0.5;
  let w = 0;
  for (let i = 0; i < n; i++) {
    const spec = { ...base, seed: ((base.seed || 1) * 31 + i * 7919) >>> 0, hp: hp ?? base.maxHp };
    if (fight(spec).win) w++;
  }
  return w / n;
}
// The chapter boss of the current chapter (the deck has to beat it eventually).
function bossNode(ctl) {
  const r = ctl.run, ch = r.chapter === 2 ? 2 : 1;
  return (r.nodes || []).find(n => n.type === 'boss' && (n.chapter || 1) === ch) || null;
}

// ---------- route lookahead: estimate HP along every path a few stops deep ----------
// Battles cost roughly 20–30 HP with the engine AI, rests restore restHeal. Paths that would drop to 0 are
// fatal; among survivable paths prefer more HP left and fewer fights, but value packs early on.
const COST = { battle: 20, elite: 28, boss: 26 };
function pathValue(ctl, id, hp, depth, seen) {
  const r = ctl.run, n = ctl.C.node(id, r);
  if (!n) return hp;
  let h = hp, bonus = 0;
  if (COST[n.type]) { h -= COST[n.type]; bonus += n.type === 'boss' ? 30 : 4; }
  if (h <= 0) return -1000 + depth;
  if (n.type === 'rest') h = Math.min(r.maxHp, h + CFG.restHeal);
  if (n.type === 'chest') bonus += 6;
  if (n.type === 'camp') bonus += r.deck.length > CFG.deckMin + 4 ? 18 : r.collection.length >= 4 ? 6 : 2;
  if (n.type === 'shop') bonus += r.gold >= CFG.shopBase ? 4 : 0;
  const next = (n.next || []).filter(x => !seen.has(x));
  if (depth <= 0 || !next.length) return h + bonus;
  let best = -Infinity;
  for (const x of next) { seen.add(x); best = Math.max(best, pathValue(ctl, x, h, depth - 1, seen)); seen.delete(x); }
  return best + bonus;
}

let STARTER = null;

// ---------- the run ----------
function run(seed, log = () => {}) {
  let saved = null, achSaved = null;
  const ctl = new CampaignController(R, { read: () => saved, write: t => { saved = t; }, readAch: () => achSaved, writeAch: t => { achSaved = t; } }, 'zh');
  ctl.restart(seed);
  if (ctl.run.seed !== seed) { ctl.run = ctl.C.create(seed >>> 0, {}); ctl.save?.(); }
  const stats = { battles: 0, wins: 0, losses: 0, steps: 0 };
  STARTER = [...ctl.run.deck];
  for (let guard = 0; guard < 400; guard++) {
    if (ctl.run.phase === 'lost') break;
    stats.steps++;
    // render() moves a chapter-one victory into chapter two; only a final victory ends the run.
    const v = ctl.view();
    const r = ctl.run;
    if (r.phase === 'won') break;
    const m = v.modal;
    // Dialogs first.
    if (m?.kind === 'packs') { pickPack(ctl, m); continue; }
    if (m?.kind === 'relicChoice') { ctl.relicClaim(pickRelic(m.relics)); continue; }
    if (m?.kind === 'shop') { shop(ctl, m); continue; }
    if (m?.kind === 'editor') { optimizeDeck(ctl); continue; }
    if (m) { ctl.action('closeModal'); if (ctl.view().modal) ctl.modal = null; continue; }
    const s = v.story;
    if (s?.kind === 'scene') { ctl.chapterChoice(s.choices[0].id); continue; }
    if (s?.kind === 'routeEvent') { routeEvent(ctl, s); continue; }
    switch (r.phase) {
      case 'map': {
        // Reassembly fragments: rebuild the deck on the map as soon as it has grown past the lean 30.
        if (r.deck.length > CFG.deckMin && !r.endless && (ctl.C.fragments?.(r) || 0) >= 2 && stats.lastRemote !== r.visited.length) {
          stats.lastRemote = r.visited.length;
          ctl.fragmentEdit();
          if (ctl.view().modal?.kind === 'editor') { optimizeDeck(ctl); continue; }
        }
        const avail = v.map.markers.filter(x => x.state === 'available');
        if (!avail.length) { log('no available node'); guard = 999; break; }
        // Battles: simulated win rate at the current HP dominates; others: HP lookahead.
        const score = id => {
          const n = ctl.C.node(id, r);
          const base = pathValue(ctl, id, r.hp, 6, new Set([id])) + nodeScore(ctl, id) * 0.05;
          if (!COST[n.type]) return base + 60;
          const p = simWin(ctl, id, r.deck, 8, r.hp);
          if (process.env.CLAUDE_DEBUG) console.log('   option', id, n.type, 'p=', p, 'hp', r.hp);
          return base + 120 * p - (p < 0.5 ? 200 : 0);
        };
        avail.sort((a, b) => score(b.id) - score(a.id));
        ctl.selectNode(avail[0].id);
        const spec = ctl.action('enter');
        if (spec) battle(ctl, spec, stats, log);
        break;
      }
      case 'battle': { const spec = ctl.action('enter') || ctl.battle?.spec; if (spec) battle(ctl, spec, stats, log); else guard = 999; break; }
      case 'rest': ctl.action('rest'); break;
      case 'chest': ctl.action('chest'); break;
      case 'camp': ctl.action('archive'); if (ctl.view().modal?.kind === 'editor') optimizeDeck(ctl); else ctl.action('saveDeck'); break;
      case 'shop': ctl.action('leaveShop'); break;
      case 'reward': ctl.action('reward'); break;
      case 'relic': ctl.relicClaim(null); break;
      case 'story': ctl.C.complete(ctl.run); break;
      default: log('stuck in phase ' + r.phase); guard = 999;
    }
  }
  const r = ctl.run;
  return { ai: 'claude', seed, cleared: r.phase === 'won', phase: r.phase, chapter: r.chapter || 1, hp: r.hp, maxHp: r.maxHp,
    deck: [...r.deck], collection: r.collection.length, relics: [...r.relics], stats, deckScore: +deckScore(r.deck).toFixed(4) };
}

function battle(ctl, spec, stats, log) {
  stats.battles++;
  const res = fight(spec);
  res.win ? stats.wins++ : stats.losses++;
  log(`battle #${stats.battles} ${spec.id} ${res.win ? 'W' : 'L'} hp=${res.hp} t=${res.time.toFixed(0)}`);
  ctl.finishBattle(res.win, res.hp, res.report);
}

// Packs: the bundle whose cards most improve the best-30 deck. Gold/skip options are ignored.
function pickPack(ctl, m) {
  const r = ctl.run, packs = r.packs || [], boss = bossNode(ctl);
  let best = 0, bestScore = -Infinity;
  packs.forEach((p, i) => {
    const cards = p.cards || p;
    const deck = [...r.deck, ...cards].slice(0, CFG.deckMax);
    // Simulated win rate against the chapter boss, heuristic score as tie-break.
    const sc = (boss ? simWin(ctl, boss.id, deck, 8) : 0) + deckScore([...r.deck, ...r.collection, ...cards]) * 0.01;
    if (sc > bestScore) { bestScore = sc; best = i; }
  });
  ctl.claim(best);
}

const RELIC_PREF = ['twinDial', 'leyLantern'];
function pickRelic(relics) {
  if (!relics?.length) return null;
  const pref = relics.find(x => RELIC_PREF.includes(x.id));
  return (pref || relics[0]).id;
}

function shop(ctl, m) {
  const r = ctl.run;
  const items = (m.items || []).map((it, i) => ({ it, i })).filter(x => !x.it.disabled);
  let best = null, bestGain = 0.002;
  const base = deckScore([...r.deck, ...r.collection]);
  for (const { it, i } of items) {
    const cards = r.shop?.[i]?.cards || [];
    const gain = deckScore([...r.deck, ...r.collection, ...cards]) - base;
    if (gain > bestGain) { bestGain = gain; best = i; }
  }
  if (best !== null) ctl.buy(best);
  ctl.action('leaveShop');
}

// Deck camp: keep the best 30 cards (deckMin) in the deck, the rest in the collection.
function optimizeDeck(ctl) {
  const d = ctl.draft;
  if (!d) { ctl.action('saveDeck'); return; }
  const all = [...d.deck.map(k => ({ k, z: 'deck' })), ...d.collection.map(k => ({ k, z: 'collection' }))];
  const counts = {};
  const ranked = all.map(x => { counts[x.k] = (counts[x.k] || 0) + 1; return { ...x, v: cardValue(x.k) * (counts[x.k] > 4 ? 0.85 : 1) }; }).sort((a, b) => b.v - a.v);
  // Candidates: lean best-30 by heuristic, the current deck, and everything up to the size cap.
  // Each is simulated against the chapter boss; the best win rate is kept.
  const tally = list => { const c = {}; for (const k of list) c[k] = (c[k] || 0) + 1; return c; };
  const candidates = [
    ranked.slice(0, CFG.deckMin).map(x => x.k),
    ranked.slice(0, 40).map(x => x.k),
    [...d.deck].slice(0, CFG.deckMax),
    ranked.slice(0, CFG.deckMax).map(x => x.k)
  ].filter(c => c.length >= CFG.deckMin);
  const boss = bossNode(ctl);
  const owned = tally(all.map(x => x.k));
  const ownsAll = list => { const c = tally(list); return Object.entries(c).every(([k, n]) => (owned[k] || 0) >= n); };
  // The starting deck tested stronger than heuristic decks, so it is the base when still owned.
  if (STARTER && ownsAll(STARTER)) candidates.unshift([...STARTER]);
  const evalDeck = c => boss ? simWin(ctl, boss.id, c, 14) : 0;
  let pick = candidates[0], bestP = -1;
  for (const c of candidates) { const p = evalDeck(c); if (p > bestP) { bestP = p; pick = c; } }
  // Greedy swaps: try the strongest new cards in place of the weakest cards of the pick; keep improvements.
  const extras = ranked.map(x => x.k).filter((k, i, arr) => arr.indexOf(k) === i && (owned[k] || 0) > (tally(pick)[k] || 0)).slice(0, 6);
  for (const k of extras) {
    const weakest = [...pick].sort((a, b) => cardValue(a) - cardValue(b));
    for (const out of weakest.slice(0, 2)) {
      if (out === k) continue;
      const trial = [...pick]; trial.splice(trial.indexOf(out), 1, k);
      if (!ownsAll(trial)) continue;
      const p = evalDeck(trial);
      if (p > bestP) { bestP = p; pick = trial; break; }
    }
  }
  const keepCounts = tally(pick);
  // Move surplus out of the deck, then pull wanted cards in.
  const inDeck = {};
  for (const k of d.deck) inDeck[k] = (inDeck[k] || 0) + 1;
  for (const [k, n] of Object.entries(inDeck)) for (let i = 0; i < n - (keepCounts[k] || 0); i++) ctl.move(k, 'deck');
  for (const [k, want] of Object.entries(keepCounts)) for (let i = (inDeck[k] || 0); i < want; i++) ctl.move(k, 'collection');
  const v = ctl.view();
  if (v.modal?.save?.disabled) { ctl.draft = null; ctl.modal = null; ctl.action('saveDeck'); }
  else ctl.action('saveDeck');
  if (ctl.view().modal?.kind === 'editor') ctl.action('closeModal');
}

function routeEvent(ctl, s) {
  const ch = s.choices.find(c => c.available);
  if (!ch) { ctl.routeChoice('fallback'); return; }
  ctl.routeChoice(ch.index, ch.deck ? s.deckCards[0]?.key : '', ch.collection ? s.collectionCards[0]?.key : '',
    ch.trim ? [...s.trimCards].sort((a, b) => cardValue(a.key) - cardValue(b.key)).slice(0, ch.trim).map(x => x.key) : []);
  if (ctl.run.phase === 'routeEvent') ctl.routeChoice('fallback');
}

module.exports = { run, fight, cardValue, deckScore };
if (require.main === module) {
  const seed = Number(process.argv[2] || 1) >>> 0;
  const quiet = process.argv.includes('--quiet');
  const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;
  const t = Date.now();
  const result = run(seed, quiet ? () => {} : s => console.log(s));
  result.ms = Date.now() - t;
  if (out) fs.writeFileSync(out, JSON.stringify(result, null, 1));
  console.log(JSON.stringify({ ...result, deck: result.deck.length + ' cards' }));
}
