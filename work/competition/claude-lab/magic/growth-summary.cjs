// Chapter-one enemy table from growthcheck runs: win rate per enemy (grown deck; 开局 rows = starter deck at depth 0).
//   node magic/growth-summary.cjs <run.json> [<run.json> ...]   (columns in the given order)
'use strict';
const runs = process.argv.slice(2).map(f => require(require('node:path').resolve(f)).rows);
const key = r => `${r.chapter}|${r.type}|${r.name}`;
const aggs = runs.map(rows => { const m = {}; for (const r of rows) { const g = (m[key(r)] ??= { w: 0, n: 0, idx: 0, c: 0 }); g.w += r.wins; g.n += r.games; g.idx += r.index; g.c++; } return m; });
const keys = [...new Set(aggs.flatMap(Object.keys))].filter(k => k.startsWith('1|')).sort((a, b) => {
  const o = t => ({ battle: 0, elite: 1, boss: 2 })[t] ?? 3, [, ta, na] = a.split('|'), [, tb, nb] = b.split('|');
  return (na.startsWith('开局') ? -1 : 0) - (nb.startsWith('开局') ? -1 : 0) || o(ta) - o(tb) || na.localeCompare(nb);
});
console.log('第一章'.padEnd(26), process.argv.slice(2).map(f => require('node:path').basename(f, '.json').slice(-12).padStart(14)).join(''));
for (const k of keys) {
  const [, type, name] = k.split('|');
  console.log(`${type.padEnd(6)} ${name.padEnd(14)}`, aggs.map(a => a[k] ? `${String(Math.round(100 * a[k].w / a[k].n)).padStart(5)}% n${String(a[k].n).padStart(3)}` : '            -').join('  '));
}
const tot = aggs.map(a => Object.entries(a).filter(([k]) => k.startsWith('1|')).reduce((s, [, g]) => [s[0] + g.w, s[1] + g.n], [0, 0]));
console.log('第一章合计'.padEnd(21), tot.map(([w, n]) => `${String(Math.round(100 * w / n)).padStart(5)}%      `).join('  '));
