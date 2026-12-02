// Small Snowline adjustments after the buff rollback (k from snow-fine.json), and the Ember opening without 失控余火.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../../../..');
const PICK = { '1|battle|流动补给队': -2, '1|battle|雪线巡逻队': -4, '1|elite|雪线重装队': -4, '2|c2-N02': -4 };
const fine = require('./snow-fine.json');
const fmt = d => '{' + Object.entries(d).filter(([, n]) => n > 0).map(([k, n]) => `${k}:${n}`).join(',') + '}';
const file1 = path.join(ROOT, 'work/adventure/enemies.js');
let src = fs.readFileSync(file1, 'utf8');
const file2 = path.join(ROOT, 'work/ch2-enemies-recommended.json');
const ch2 = JSON.parse(fs.readFileSync(file2, 'utf8').replace(/^﻿/, ''));
for (const [group, k] of Object.entries(PICK)) {
  const v = fine.find(x => x.group === group && x.k === k);
  if (!v) throw Error('no variant ' + group + ' ' + k);
  if (v.chapter === 1) {
    const re = new RegExp(`(\\['${v.name}','[^']+','[^']+',)\\{[^}]*\\}(\\])`);
    if (!re.test(src)) throw Error('profile ' + v.name);
    src = src.replace(re, (_, a, b) => a + fmt(v.deck) + b);
  } else {
    const d = ch2.find(x => x.id === v.encounter);
    d.counts = Object.fromEntries(Object.entries(v.deck).filter(([, n]) => n > 0));
    d.note = (d.note ? d.note + ' ' : '') + `2026-11-29 雪线加强回调后小幅调整（${-k} 张换成持灯者/拾遗行者）。`;
  }
  console.log(group, 'k' + k, fmt(v.deck));
}
const emberOld = "time:['外缘拾灰','学徒与祭徒负责送墓，偶尔以余火反击。',{imp:5,cinderkeeper:4,sacrifice:3,rebirth:3,guard:2,soulkiln:2,hell:1,ember:3,echo:2,lantern:3,wayfarer:2}]";
if (!src.includes(emberOld)) throw Error('ember opening');
src = src.replace(emberOld, "time:['外缘拾灰','学徒与祭徒负责送墓，偶尔以余火反击。',{imp:5,cinderkeeper:5,sacrifice:3,rebirth:3,guard:2,soulkiln:2,ember:3,echo:2,lantern:3,wayfarer:2}]");
src = src.replace(' // monsters arrive weakened (SCOUT below, applied in setup when spec.scout is set by campaign.js), plus enemy HP 20.',
  ' // monsters arrive weakened (SCOUT below, applied in setup when spec.scout is set by campaign.js), plus enemy HP 20.\n // The Ember opening drops its single 失控余火 (it alone cost ~19 HP in the first fight); 失控余火 is an elite/boss threat now.');
src = src.replace('const SCOUT={atk:1,hp:2};', 'const SCOUT={atk:1,hp:1};');
fs.writeFileSync(file1, src);
fs.writeFileSync(file2, JSON.stringify(ch2, null, 2) + '\n');
console.log('ember opening without 失控余火; SCOUT -1/-1');
