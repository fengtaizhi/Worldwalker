// Compare two enemydrop runs: per enemy deck win-rate change, with today's changed cards in that deck.
'use strict';
const a = require('./enemydrop-26026718.json').rows, b = require('./enemydrop-49743302.json').rows;
const key = r => `${r.chapter}|${r.type}|${r.name}`;
const A = Object.fromEntries(a.map(r => [key(r), r]));
const J = require('../judgecore.cjs');
const name = k => J.CARDS[k]?.short || k;
const GROUPS = {
  伏期: ['edict', 'reprieve', 'delaynote', 'borrowed', 'seal', 'arbiter'],
  中立加强: ['fracture', 'gale', 'auroraimpact', 'nailedroad', 'sinkline', 'contract', 'sundial', 'edgeinscription', 'vigorinscription', 'hasteinscription', 'warhunt', 'leaveposition', 'monument', 'broker'],
  潮位改写: ['backtiderule', 'tidecutline'],
};
const rows = b.map(r => {
  const o = A[key(r)];
  const changed = Object.fromEntries(Object.entries(GROUPS).map(([g, ks]) => [g, ks.reduce((s, k) => s + (r.counts[k] || 0), 0)]));
  return { ...r, before: o?.rate, delta: o ? r.rate - o.rate : null, changed, detail: Object.entries(r.counts).filter(([k]) => Object.values(GROUPS).flat().includes(k)).map(([k, n]) => name(k) + '×' + n).join(' ') };
}).sort((x, y) => (x.delta ?? 0) - (y.delta ?? 0));
let lost = 0; for (const r of rows) lost += (r.delta || 0) * r.games;
console.log('total win change in games:', lost.toFixed(0), 'of', rows.reduce((s, r) => s + r.games, 0));
for (const r of rows) {
  const se = Math.sqrt(0.25 / r.games) * Math.SQRT2 * 100;
  console.log(`${r.chapter}章 ${r.type.padEnd(6)} ${r.name.padEnd(10)} n${String(r.games).padStart(3)} ${(100 * r.before).toFixed(0).padStart(3)}% → ${(100 * r.rate).toFixed(0).padStart(3)}%  Δ${(100 * r.delta).toFixed(0).padStart(4)} (±${se.toFixed(0)})  损失局数${(r.delta * r.games).toFixed(0).padStart(4)} | 伏期${r.changed.伏期} 中立${r.changed.中立加强} 潮${r.changed.潮位改写} ${r.detail}`);
}
