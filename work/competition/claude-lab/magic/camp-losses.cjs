// Who beat the AI in camp-last.json: faction / type / depth / chapter per losing node, and win rate by faction over all battles.
'use strict';
const J = require('../judgecore.cjs');
const fs = require('node:fs'), path = require('node:path');
const rows = JSON.parse(fs.readFileSync(path.join(__dirname, '../camp-last.json'), 'utf8'));
const tally = {};
for (const r of rows) {
  const run = J.C.create(r.seed);
  for (const l of r.losses || []) {
    let n = null;
    try { n = J.C.node(l.enemy, run) || J.C.node(l.enemy.replace(/^c2-/, ''), run); } catch (e) {}
    const k = n ? `${n.chapter || 1}章 ${n.type} ${n.faction} 深${n.depth}` : l.enemy;
    (tally[k] = tally[k] || []).push(`${r.seed}:${l.startHp}→${l.enemyHp}`);
  }
}
for (const [k, v] of Object.entries(tally).sort((a, b) => b[1].length - a[1].length)) console.log(String(v.length).padStart(2), k.padEnd(26), v.join(' '));
