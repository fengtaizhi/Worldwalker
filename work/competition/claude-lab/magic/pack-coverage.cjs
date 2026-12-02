// Which cards were in some fixed pack before today's pack changes but are in none now? (2026-11-29)
// "Before" is rebuilt from the backups / old pack lists kept in claude-lab/magic; "now" is the current pack files.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const W = path.resolve(__dirname, '../../..');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const now = {};
for (const f of ['tide', 'shadow-arms', 'orbit', 'snowline', 'ember', 'weave-neutral']) for (const p of read(path.join(W, `fixed-packs-${f}.json`))) now[p.id] = p.cards;
// Before: today's backups, plus the old tide / shadow lists from the comparison decks (those files had no backup).
const before = {};
const oldArms = read(path.join(__dirname, 'fixed-packs-shadow-arms.before-orbitarms-20261129.json'));
for (const p of oldArms) before[p.id] = p.cards;                               // arms original, shadow already changed
for (const p of read(path.join(__dirname, 'fixed-packs-orbit.before-20261129.json'))) before[p.id] = p.cards;
for (const p of read(path.join(__dirname, 'fixed-packs-snowline.before-20261129.json'))) before[p.id] = p.cards;
for (const p of read(path.join(__dirname, 'fixed-packs-weave-neutral.before-20261129.json'))) before[p.id] = p.cards;
for (const p of read(path.join(W, 'fixed-packs-ember.json'))) before[p.id] = p.cards;
const oldTide = read(path.join(__dirname, 'decks-tide.json'));
const tideIds = { '初潮': 'tide_first_reading', '落潮守望': 'tide_ebb_watch', '满潮号': 'tide_full_call', '满潮裁决': 'tide_verdict' };
for (const [name, id] of Object.entries(tideIds)) before[id] = oldTide['old:' + name].packs[0];
const oldShadow = read(path.join(__dirname, 'decks-shadow.json'));
const shadowIds = Object.fromEntries(oldArms.filter(p => !p.id.startsWith('arms_')).map(p => [p.name, p.id]));
for (const [name, id] of Object.entries(shadowIds)) if (oldShadow[name]) before[id] = oldShadow[name].packs[0];
const count = packs => { const m = {}; for (const cards of Object.values(packs)) for (const k of new Set(cards)) m[k] = (m[k] || 0) + 1; return m; };
const B = count(before), N = count(now);
const cards = JSON.parse(fs.readFileSync(path.join(__dirname, 'cards-now.json'), 'utf8')).cards;
const name = k => cards[k]?.short || k;
const lost = Object.keys(B).filter(k => !N[k]);
const gained = Object.keys(N).filter(k => !B[k]);
const fewer = Object.keys(B).filter(k => N[k] && N[k] < B[k]).sort((a, b) => (B[b] - N[b]) - (B[a] - N[a]));
const never = Object.keys(cards).filter(k => !B[k] && !N[k]);
console.log('packs before', Object.keys(before).length, 'now', Object.keys(now).length);
console.log('\n不再出现在任何固定包里的牌（改前在包里）：', lost.length ? lost.map(k => `${name(k)}(原${B[k]}包)`).join('、') : '无');
console.log('\n新进入固定包的牌：', gained.map(name).join('、') || '无');
console.log('\n出现包数减少的牌：', fewer.map(k => `${name(k)} ${B[k]}→${N[k]}`).join('、'));
console.log('\n改前改后都不在任何固定包里的牌（' + never.length + '）：', never.map(name).join('、'));
fs.writeFileSync(path.join(__dirname, 'pack-coverage.json'), JSON.stringify({ lost, gained, fewer, never, before: B, now: N }, null, 1));
