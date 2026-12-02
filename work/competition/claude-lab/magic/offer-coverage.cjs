// Which cards does a campaign actually offer? Play full two-chapter campaigns (judge flow, every battle a full-HP win)
// and record every card shown in reward packs, shop stock and route-event / chest gains.
//   WW_HTML=<build> node magic/offer-coverage.cjs [seeds=60]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
if (process.argv[2] === 'worker') {
  const J = require('../judgecore.cjs');
  const { C } = J;
  const seed = Number(process.argv[3]);
  const entry = J.loadContestant(path.join(__dirname, '..', 'entry-v2d-base.cjs'));
  const seen = { reward: {}, shop: {}, deckGain: {} };
  const add = (bucket, keys) => { for (const k of new Set(keys)) seen[bucket][k] = (seen[bucket][k] || 0) + 1; };
  const result0 = C.result, stock0 = C.stock, claim0 = C.claim;
  C.result = (run, win, hp) => { const out = result0(run, true, run.maxHp); for (const p of run.packs || []) add('reward', p.cards || []); return out; };
  C.stock = function (run, ...rest) { const s = stock0.call(this, run, ...rest); for (const item of s || []) add('shop', item.cards || []); return s; };
  let before = null;
  const pv = entry.packValue;
  try {
    const out = J.campaign(entry, seed);
    add('deckGain', out.deck);
  } catch (e) { console.error('seed', seed, e.message); }
  console.log(JSON.stringify(seen));
} else {
  const seeds = Number(process.argv[2] || 60), all = { reward: {}, shop: {}, deckGain: {} }; let left = seeds;
  for (let s = 1; s <= seeds; s++) {
    const child = spawn(process.execPath, [__filename, 'worker', String(s)], { cwd: path.join(__dirname, '..'), env: process.env });
    let buf = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => process.stderr.write(d));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('{')) { const o = JSON.parse(l); for (const b of Object.keys(all)) for (const [k, n] of Object.entries(o[b])) all[b][k] = (all[b][k] || 0) + n; }
      if (--left) return;
      const cov = require('./pack-coverage.json'), cards = require('./cards-now.json').cards;
      const watch = [...cov.lost, ...cov.never];
      console.log(`${seeds} campaigns. Seeds where the card was offered (reward packs / shop):`);
      for (const k of watch) console.log(`  ${(cards[k]?.short || k).padEnd(8)} 奖励包 ${String(all.reward[k] || 0).padStart(3)}  商店 ${String(all.shop[k] || 0).padStart(3)}  ${cov.lost.includes(k) ? '（今天移出固定包）' : '（原本就不在固定包）'}`);
      const allKeys = Object.keys(cards).filter(k => !k.startsWith('__'));
      const none = allKeys.filter(k => !all.reward[k] && !all.shop[k]);
      console.log(`\n${none.length} cards never offered in ${seeds} campaigns:`, none.map(k => cards[k]?.short || k).join('、'));
      fs.writeFileSync(path.join(__dirname, 'offer-coverage.json'), JSON.stringify(all, null, 1));
    });
  }
}
