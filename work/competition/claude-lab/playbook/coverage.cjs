// Playbook coverage checks (2026-11-29).
//   node coverage.cjs <faction> <fixed-packs json> [lines json ...]
// 1. Card coverage: every card of the faction pool appears in some line, or is listed in lines-<faction>.solo.json.
// 2. Interaction graph from rule text: provider (an effect that sends to grave / returns to hand / banishes / damages /
//    speeds deployment / blocks attack declarations) × payoff (a trigger or condition on that event). Each edge must be
//    covered by a line holding both cards, or judged in lines-<faction>.edges.json ({"a|b":{"ok":false,"why":...}}).
// Writes coverage-<faction>.json (uncovered cards and edges) and prints a summary.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const [faction, packsFile, ...lineFiles] = process.argv.slice(2);
const HERE = __dirname;
const cards = JSON.parse(fs.readFileSync(path.join(HERE, 'cards-now.json'), 'utf8')).cards;
const packs = JSON.parse(fs.readFileSync(path.resolve(packsFile), 'utf8').replace(/^﻿/, ''));
const pool = [...new Set(packs.flatMap(p => p.cards))].filter(k => cards[k]).sort();
const files = lineFiles.length ? lineFiles : [path.join(HERE, `lines-${faction}.json`)];
const lines = files.flatMap(f => { const d = JSON.parse(fs.readFileSync(path.resolve(f), 'utf8')); return d.lines || d; });
const load = (name, fallback) => { const f = path.join(HERE, name); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : fallback; };
const solo = load(`lines-${faction}.solo.json`, {});
const judged = load(`lines-${faction}.edges.json`, {});

const cardsOf = line => new Set([
  ...['hand', 'board', 'grave', 'deck'].flatMap(k => line.when?.[k] || []),
  ...(line.steps || []).flatMap(s => [s.card, ...String(s.target || '').split(':').slice(1)])
].filter(Boolean));
const lineCards = lines.map(l => ({ id: l.id, set: cardsOf(l) }));

// Event channels. provider: the card can cause the event; payoff: the card cares about it.
const CH = {
  grave:   { prov: /送入墓地|送墓|丢弃至墓地|破坏|作为代价/, pay: /(进入墓地|送墓|送入墓地|被破坏)时|入墓|墓地.{0,6}(一张|中的|里的)|从墓地/ },
  bounce:  { prov: /回到手牌|回手(?!时)|返回手牌/, pay: /回到手牌时|回手时/ },
  banish:  { prov: /除外/, pay: /被除外时|除外区|除外的/ },
  damage:  { prov: /造成\d+点伤害|攻击力增加|攻击\+/, pay: /低于.{0,4}最大生命|未满血|受伤|生命低于/ },
  speed:   { prov: /部署时间减少|剩余部署时间减少|部署−|部署-/, pay: null },
  lock:    { prov: /无法发动攻击宣言|不能攻击/, pay: null },
  search:  { prov: /检索|从卡组.{0,12}加入手牌/, pay: null }
};
const text = k => cards[k].text || '';
const strip = t => t.replace(/[①②③④].{0,2}(此牌|此卡)?(进入墓地|送墓|回到手牌|被除外)时/g, ''); // a trigger is not a provider of itself
const role = {};
for (const k of pool) {
  role[k] = { prov: [], pay: [] };
  for (const [ch, r] of Object.entries(CH)) {
    if (r.prov.test(strip(text(k)))) role[k].prov.push(ch);
    if (r.pay && r.pay.test(text(k))) role[k].pay.push(ch);
  }
  if (cards[k].kind === 'unit' && cards[k].deploy >= 8) role[k].pay.push('speed');   // slow units want speed-ups
  if (/攻击宣言/.test(text(k)) && !role[k].prov.includes('lock')) role[k].pay.push('lock');
}
const edges = [];
for (const a of pool) for (const b of pool) {
  if (a === b) continue;
  const chans = role[a].prov.filter(ch => role[b].pay.includes(ch));
  if (chans.length) edges.push({ a, b, chans });
}
// Generic channels (most of the pool talks about them, e.g. Ember's graveyard) are handled by a per-card value table
// in lines-<faction>.channels.json ({"grave":{"values":{"key":n}}}): an edge there is covered when its payoff card has a
// value, since the AI then aims the provider at the most valuable payoff instead of following a fixed line.
const channels = load(`lines-${faction}.channels.json`, {});
const GENERIC = 20;
const chanCount = {}; for (const a of pool) for (const b of pool) if (a !== b) for (const ch of role[a].prov.filter(c => role[b].pay.includes(c))) chanCount[ch] = (chanCount[ch] || 0) + 1;
const generic = Object.keys(chanCount).filter(ch => chanCount[ch] > GENERIC);
const covered = e => lineCards.find(l => l.set.has(e.a) && l.set.has(e.b)) ||
  e.chans.every(ch => generic.includes(ch) && channels[ch]?.values?.[e.b] !== undefined);
const uncoveredCards = pool.filter(k => !lineCards.some(l => l.set.has(k)) && !solo[k]);
const openEdges = edges.filter(e => !covered(e) && !judged[e.a + '|' + e.b]);
const name = k => cards[k].name;
const report = {
  faction, pool: pool.length, lines: lines.length,
  cardsCovered: pool.length - uncoveredCards.length,
  uncoveredCards: uncoveredCards.map(k => ({ k, name: name(k), text: text(k) })),
  edges: edges.length, edgesCovered: edges.filter(covered).length,
  edgesJudged: edges.filter(e => !covered(e) && judged[e.a + '|' + e.b]).length,
  generic, genericPayoffsMissing: Object.fromEntries(generic.map(ch => [ch, pool.filter(k => role[k].pay.includes(ch) && channels[ch]?.values?.[k] === undefined)])),
  openEdges: openEdges.map(e => ({ a: e.a, b: e.b, chans: e.chans, an: name(e.a), bn: name(e.b) })),
  roles: Object.fromEntries(pool.map(k => [k, role[k]]))
};
fs.writeFileSync(path.join(HERE, `coverage-${faction}.json`), JSON.stringify(report, null, 1));
console.log(`${faction}: pool ${pool.length}, lines ${lines.length}, cards covered ${report.cardsCovered}/${pool.length}, edges ${report.edgesCovered}+${report.edgesJudged} judged / ${edges.length}, open ${openEdges.length}`);
console.log('uncovered cards:', uncoveredCards.map(name).join('、') || 'none');
const byChan = {}; for (const e of openEdges) for (const c of e.chans) byChan[c] = (byChan[c] || 0) + 1;
console.log('open edges by channel:', JSON.stringify(byChan), '| generic channels:', generic.join(',') || 'none');
const specific = openEdges.filter(e => !e.chans.every(ch => generic.includes(ch)));
console.log('specific open edges:', specific.length, specific.slice(0, 40).map(e => `${name(e.a)}→${name(e.b)}(${e.chans})`).join(' '));
