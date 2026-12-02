// Fallback experiment (2026-11-29): tide spells whose chosen phase has no legal target do something else.
// Built on top of patch-tide-L3.json. Writes patch-tide-R<mode>.json:
//   draw – draw a card; dmg – deal 2 damage to the enemy hero.
// 潮门 has no target step; in both variants it gets the fallback effect when it completes.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { patches } = require('./tide-ladder.cjs');
const SRC = fs.readFileSync(path.resolve(__dirname, '../../../desktop-dev/tide-cards.js'), 'utf8');
const KEYS = ['tidecutline', 'backtiderule', 'flowrule', 'tidecut', 'tidemark', 'dualtidemark'];
const EFFECT = { draw: 'g.draw(u.owner)', dmg: 'g.damage(g.p[1 - u.owner], 2)' };
for (const mode of Object.keys(EFFECT)) {
  const list = patches(3);
  const noTarget = ' if (!choiceOptions(g, c).length) { g.choices = g.choices.filter(x => x !== c); return null; }';
  if (SRC.split(noTarget).length !== 2) throw Error('no-target line not unique');
  list.push([noTarget, ` if (!choiceOptions(g, c).length) { g.choices = g.choices.filter(x => x !== c); if (${JSON.stringify(KEYS)}.includes(u.key)) ${EFFECT[mode]}; return null; }`]);
  // 潮门: reuse the persistent completion hook (the L3 list already rewrote that line for 双潮/潮汐表 draws).
  const i = list.findIndex(([f]) => f.startsWith('  markTide(this, u, mode);'));
  const g = EFFECT[mode].replace(/\bg\b/g, 'this').replace('u.owner', 'o');
  list[i][1] = list[i][1].replace("if (u.key === 'tidegate')", `if (u.key === 'tidegate') ${g.replace(/;$/, '')};\n  if (u.key === 'tidegate')`);
  fs.writeFileSync(path.join(__dirname, `patch-tide-R${mode}.json`), JSON.stringify(list, null, 1));
  console.log('R' + mode, list.length, 'replacements');
}
