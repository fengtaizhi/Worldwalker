// Per enemy deck: win rate of the GROWN player deck (growthcheck) before/after, plus starter-deck rate (enemydrop)
// for early chapter-one nodes. Also the win-rate curve by battle index.
'use strict';
const ga = require('./growth-26026718.json').rows, gb = require('./growth-49743302.json').rows;
const sa = require('./enemydrop-26026718.json').rows, sb = require('./enemydrop-49743302.json').rows;
const key = r => `${r.chapter}|${r.type}|${r.name}`;
function agg(rows) {
  const m = {};
  for (const r of rows) { const g = (m[key(r)] ??= { chapter: r.chapter, type: r.type, name: r.name, wins: 0, games: 0, depth: 0, idx: 0, n: 0, deck: 0 }); g.wins += r.wins; g.games += r.games; g.depth += r.depth ?? 0; g.idx += r.index; g.deck += r.deckSize; g.n++; }
  for (const g of Object.values(m)) { g.rate = g.wins / g.games; g.depth /= g.n; g.idx /= g.n; g.deck /= g.n; }
  return m;
}
const A = agg(ga), B = agg(gb);
const SA = Object.fromEntries(sa.map(r => [key(r), r.rate])), SB = Object.fromEntries(sb.map(r => [key(r), r.rate]));
const pct = x => x == null ? '  -' : String(Math.round(100 * x)).padStart(3);
console.log('curve by battle index (grown deck, full HP):');
const curve = rows => { const m = {}; for (const r of rows) { const k = (r.chapter === 1 ? 'c1-' : 'c2-') + String(r.index).padStart(2, '0'); (m[k] ??= [0, 0]); m[k][0] += r.wins; m[k][1] += r.games; } return m; };
const ca = curve(ga), cb = curve(gb);
console.log(Object.keys(cb).sort().map(k => `${k}:${pct(ca[k] && ca[k][0] / ca[k][1])}→${pct(cb[k][0] / cb[k][1])}`).join('  '));
const all = Object.values(B).sort((x, y) => (A[key(x)] ? x.rate - A[key(x)].rate : 0) - (A[key(y)] ? y.rate - A[key(y)].rate : 0));
console.log('\nenemy | avg battle# | avg deck | grown: before→after (Δ, n) | starter: before→after');
for (const g of all) {
  const a = A[key(g)], d = a ? g.rate - a.rate : null;
  const se = Math.round(100 * Math.sqrt(0.5 / g.games));
  console.log(`${g.chapter}章 ${g.type.padEnd(6)} ${g.name.padEnd(12)} #${g.idx.toFixed(1).padStart(4)} deck${g.deck.toFixed(0).padStart(3)} | ${pct(a?.rate)}%→${pct(g.rate)}% (Δ${d == null ? '  -' : pct(d)}, n${g.games}, ±${se}) | ${pct(SA[key(g)])}%→${pct(SB[key(g)])}%`);
}
