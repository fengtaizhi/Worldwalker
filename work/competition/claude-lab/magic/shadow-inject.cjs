// Build a WW_SRC_PATCH that installs work/desktop-dev/shadow-revision.js right after the tide module (2026-11-29).
//   node magic/shadow-inject.cjs [out.json]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.resolve(__dirname, '../../../desktop-dev/shadow-revision.js'), 'utf8');
const anchor = 'installTideCards(Game,CARDS,false,DECK_COUNTS);';
const out = path.join(__dirname, process.argv[2] || 'patch-shadow.json');
fs.writeFileSync(out, JSON.stringify([[anchor, anchor + '\n' + src + '\ninstallShadowRevision(Game,CARDS,false);\n']], null, 1));
console.log(path.basename(out), src.length, 'chars');
