// All units in the WW_HTML build as JSON: key, name, faction-ish group, atk, hp, deploy.
'use strict';
const J = require('../judgecore.cjs');
const out = {};
for (const [k, d] of Object.entries(J.CARDS)) if (d.kind === 'unit' && typeof d.atk === 'number') out[k] = { n: d.name, f: d.faction || d.group || '', atk: d.atk, hp: d.hp, dep: d.deploy };
console.log(JSON.stringify(out));
