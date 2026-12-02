// Print stats/text of given cards for the build in WW_HTML (one JSON line per card).  node magic/card-diff.cjs key1 key2 ...
'use strict';
const J = require('../judgecore.cjs');
for (const k of process.argv.slice(2)) {
  const d = J.CARDS[k];
  if (!d) { console.log(k, 'missing'); continue; }
  console.log(JSON.stringify({ k, n: d.name, atk: d.atk, hp: d.hp, deploy: d.deploy, kind: d.kind, text: d.text }));
}
