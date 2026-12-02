// Which lines can a deck ever trigger? A line is reachable when every card in its `when` and every card it plays
// (unless fetched by its own targets) is in the deck.  node line-reach.cjs <lines.json> <deck label prefix|keys,...>
'use strict';
const fs = require('node:fs'), path = require('node:path');
const lines = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), 'utf8')).lines;
const decks = JSON.parse(fs.readFileSync(path.join(__dirname, '../magic/decks-factions.json'), 'utf8'));
const STARTER = ['spark', 'spark', 'spark', 'filament', 'filament', 'filament', 'shell', 'shell', 'shell', 'shell', 'pulse', 'pulse', 'pulse', 'mend', 'mend', 'mend', 'knot', 'knot', 'knot', 'meshling', 'meshling', 'meshling', 'weaveanchor', 'weaveanchor', 'weaveanchor', 'weaveloom', 'weaveloom', 'weaveloom', 'weaveseed', 'weaveseed'];
const arg = process.argv[3];
const entry = Object.entries(decks).find(([k]) => k.startsWith(arg + ':'));
const deck = new Set(entry ? [...STARTER, ...entry[1].packs.flat()] : arg.split(','));
let ok = 0;
for (const l of lines) {
  const w = l.when || {};
  const fetched = new Set((l.steps || []).flatMap(s => String(s.target || '').includes(':') ? [String(s.target).split(':')[1]] : []));
  const need = new Set([...['hand', 'board', 'grave', 'exiled'].flatMap(k => w[k] || []), ...(l.steps || []).filter(s => s.do === 'play').map(s => s.card).filter(k => !fetched.has(k))]);
  const miss = [...need].filter(k => !deck.has(k));
  if (!miss.length) ok++;
  console.log((miss.length ? 'MISS ' : 'ok   ') + l.id.padEnd(34) + (miss.length ? miss.join(',') : ''));
}
console.log(`reachable ${ok}/${lines.length} for ${entry ? entry[0] : 'custom deck'}`);
