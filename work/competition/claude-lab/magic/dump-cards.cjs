// Dump every card of a build (zh) to JSON for the change table and the catalog update (2026-11-29).
//   [WW_HTML=<build>] node magic/dump-cards.cjs <out.json>     (no WW_HTML = frozen contest build 907a755f)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const J = require('../judgecore.cjs');
const pick = c => ({ name: c.name, short: c.short, kind: c.kind, spellType: c.spellType || null, faction: c.faction || '', deploy: c.deploy,
  atk: c.kind === 'unit' ? c.atk : null, hp: c.kind === 'unit' ? c.hp : null, duration: c.duration ?? null, text: c.text || '', lore: c.lore || '', rule: c.rule || '' });
const cards = Object.fromEntries(Object.entries(J.CARDS).map(([k, c]) => [k, pick(c)]));
fs.writeFileSync(path.resolve(process.argv[2]), JSON.stringify({ build: J.env.htmlHash, cards }, null, 1));
console.log(J.env.htmlHash.slice(0, 8), Object.keys(cards).length, 'cards');
