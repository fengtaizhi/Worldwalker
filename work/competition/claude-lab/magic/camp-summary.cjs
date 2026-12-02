// Summarise camp result files (camp.cjs output copies).  node magic/camp-summary.cjs <limitSeconds> <file.json> [...]
// Per file: runs cleared / reached chapter 2, battle win rate, mean turns and seconds per battle, share of battles that
// hit the match time limit, and HP lost per won battle by node type.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const [limitS, ...files] = process.argv.slice(2);
for (const f of files) {
  const limit = Number(limitS.split(',')[files.indexOf(f)] || limitS.split(',')[0]);
  const rows = JSON.parse(fs.readFileSync(path.resolve(f), 'utf8')).filter(r => !r.error);
  const b = rows.flatMap(r => r.log || []);
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
  const wins = b.filter(x => x[2] === 1);
  const loss = t => avg(wins.filter(x => x[0] === t).map(x => x[1] - x[6])).toFixed(1);
  console.log(`${path.basename(f)}: cleared ${rows.filter(r => r.outcome === 'won').length}/${rows.length}, ch2 ${rows.filter(r => r.twoChapter).length}, ` +
    `battles ${b.length}, win ${(100 * wins.length / b.length).toFixed(1)}%, turns ${avg(b.map(x => x[4])).toFixed(2)}, sec ${avg(b.map(x => x[5])).toFixed(0)}, ` +
    `timeouts ${(100 * b.filter(x => x[5] >= limit - 1).length / b.length).toFixed(1)}%, hp lost per win: battle ${loss('battle')} elite ${loss('elite')} boss ${loss('boss')}`);
}
