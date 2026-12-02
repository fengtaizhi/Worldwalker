// Print context around substrings of a generated battle page.  node peek-page.cjs [--en] <len> <needle> [needle...]
'use strict';
const fs = require('node:fs');
const args = process.argv.slice(2);
const en = args[0] === '--en'; if (en) args.shift();
const p = fs.readFileSync(`C:/Users/30639/Documents/Codex/2026-10-07/new-chat/work/desktop-dev/pages/${en ? 'en' : 'zh'}.html`, 'utf8');
const [len, ...needles] = args;
for (const n of needles) {
  let i = -1, k = 0;
  console.log('== ' + n);
  while ((i = p.indexOf(n, i + 1)) >= 0 && k++ < 3) console.log('  @' + i + ' ' + p.slice(Math.max(0, i - 80), i + Number(len)).replace(/\s+/g, ' '));
}
