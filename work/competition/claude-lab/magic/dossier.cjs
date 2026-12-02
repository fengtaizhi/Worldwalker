// Spell dossier for the magic pass (2026-11-29): text, faction, value on the full-buff build, AI cast rate.
//   WW_HTML=outputs/行走异度-电脑开发版-长战役.html node magic/dossier.cjs   -> magic/dossier.json
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const J = require('../judgecore.cjs');
const { CARDS, C } = J;
const cv = require('../cardvalues-buff1.json');
const cast = require('../castprobe.json');
const val = Object.fromEntries(cv.rows.map(r => [r.key, r.delta]));
const cr = Object.fromEntries(cast.map(r => [r.key, r]));
const brief = k => { const c = CARDS[k]; return { key: k, name: c.short || c.name, faction: c.faction || '', kind: c.kind, deploy: c.deploy, ...(c.kind === 'unit' ? { atk: c.atk, hp: c.hp } : { spellType: c.spellType, duration: c.duration }), text: c.text }; };
const starter = C.create(1).deck;
const count = {}; for (const k of starter) count[k] = (count[k] || 0) + 1;
const spells = Object.keys(CARDS).filter(k => CARDS[k].kind !== 'unit').map(k => ({
  ...brief(k),
  value: val[k] ?? null,
  drawn: cr[k]?.drawn ?? null, casts: cr[k]?.casts ?? null,
  castRate: cr[k] ? +(cr[k].casts / Math.max(1, cr[k].drawn)).toFixed(2) : null
}));
const units = Object.keys(CARDS).filter(k => CARDS[k].kind === 'unit').map(brief);
const out = { build: J.env.htmlHash, starterBase: cv.starter, starter: Object.entries(count).map(([k, n]) => ({ n, ...brief(k) })), spells, units };
fs.writeFileSync(path.join(__dirname, 'dossier.json'), JSON.stringify(out, null, 1));
console.log('build', J.env.htmlHash.slice(0, 12), 'starter', cv.starter, 'spells', spells.length, 'units', units.length);
const byF = {}; for (const s of spells) (byF[s.faction || '中立'] ||= []).push(s);
for (const [f, l] of Object.entries(byF)) console.log(f, l.length, 'low-cast', l.filter(s => s.castRate !== null && s.castRate < .25).length, 'avg value', (l.reduce((a, s) => a + (s.value || 0), 0) / l.length * 100).toFixed(1));
console.log('starter deck:', out.starter.map(s => s.name + '×' + s.n).join(' '));
