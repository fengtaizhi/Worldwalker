// Find every copy of a card's stat entry in a build (escaped at any depth).  node find-stats.cjs <build.html> key...
'use strict';
const fs = require('node:fs');
const s = fs.readFileSync(process.argv[2], 'utf8');
for (const key of process.argv.slice(3)) {
  const re = new RegExp('\\\\*"' + key + '\\\\*":\\{[^{}]{0,400}', 'g');
  const hits = [...s.matchAll(re)].map(m => m[0].replace(/\\+/g, ''));
  const stats = hits.map(h => { const a = h.match(/"atk":(\d+)/), b = h.match(/"hp":(\d+)/), d = h.match(/"deploy":(\d+)/); return `${a ? a[1] : '?'}/${b ? b[1] : '?'} d${d ? d[1] : '?'}`; });
  const count = {}; for (const x of stats) count[x] = (count[x] || 0) + 1;
  console.log(key, JSON.stringify(count));
  // Also the JS-literal form used by the engine: key:{name:...,atk:N,hp:N}
  const lit = [...s.matchAll(new RegExp('\\b' + key + ':\\{[^{}]{0,300}', 'g'))].map(m => { const a = m[0].match(/atk:(\d+)/), b = m[0].match(/hp:(\d+)/); return `${a ? a[1] : '?'}/${b ? b[1] : '?'}`; });
  const lc = {}; for (const x of lit) lc[x] = (lc[x] || 0) + 1;
  console.log('  literal', JSON.stringify(lc));
}
