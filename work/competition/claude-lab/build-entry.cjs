// Builds the single-file entry work/competition/worldwalker-claude.cjs from:
//   entry-template.cjs + searchbot.cjs (inlined, options frozen) + cardvalues.json (+ relicvalues.json if present)
//   node build-entry.cjs [outFile]      (search options via env BUILD_OPTS as JSON)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const opts = JSON.parse(process.env.BUILD_OPTS || '{"samples":2,"horizon":80,"research":3,"maxCandidates":14,"endTurn":false,"nextTurn":10}');
const out = path.resolve(__dirname, process.argv[2] || '../worldwalker-claude.cjs');
let bot = fs.readFileSync(path.join(__dirname, 'searchbot.cjs'), 'utf8');
bot = bot.replace(/^const OPTS = .*$/m, 'const OPTS = ' + JSON.stringify(opts) + ';')
  .replace(/^'use strict';\s*$/m, '')
  .replace(/^module\.exports = .*$/m, '');
if (/process\.env/.test(bot)) throw Error('searchbot still reads process.env');
const cv = JSON.parse(fs.readFileSync(path.join(__dirname, 'cardvalues.json'), 'utf8'));
const copies = 4;
const deltas = Object.fromEntries(cv.rows.map(r => [r.key, +(r.delta / copies).toFixed(5)]));
let relics = {};
const rp = path.join(__dirname, 'relicvalues.json');
if (fs.existsSync(rp)) relics = Object.fromEntries(JSON.parse(fs.readFileSync(rp, 'utf8')).rows.map(r => [r.id, +(r.delta * 100).toFixed(2)]));
let src = fs.readFileSync(path.join(__dirname, 'entry-template.cjs'), 'utf8');
src = src.replace('/*__SEARCHBOT__*/', bot.trim())
  .replace('/*__CARD_DELTA__*/{}', JSON.stringify(deltas))
  .replace('/*__RELIC_VALUE__*/{}', JSON.stringify(relics));
fs.writeFileSync(out, src);
const m = require(out);
for (const fn of ['routeValue', 'packValue', 'relicValue', 'editDeck', 'storyChoice', 'routeEventChoice', 'battleBot']) if (typeof m[fn] !== 'function') throw Error('missing ' + fn);
console.log('wrote', out, src.length, 'bytes; cards', Object.keys(deltas).length, 'relics', Object.keys(relics).length, 'opts', JSON.stringify(opts));
