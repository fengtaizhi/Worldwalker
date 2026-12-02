// Context value of spells (2026-11-29 magic pass).
// The starter-deck test (cardvalue.cjs) gives synergy spells no partners, so tide spells looked like blanks.
// Here the base deck is starter + the faction's pack units; each spell is measured as
//   rate(base + 4 spell) - rate(base + 4 blank)
// where the blank is a spell the AI can never cast in this deck (a dead draw of the same size).
// Same gauntlet and match rules as cardvalue.cjs (184 enemies x 2 seeds, engine AI both sides).
//   WW_HTML=<build> node magic/ctxvalue.cjs <faction> [out-label]   -> magic/ctx-<faction>[-label].json
//   PATCH=<module.cjs> applies an experimental card patch (module exports function(CARDS, Game)).
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');

const CONTEXTS = {
  // Units of the four fixed tide packs (初潮, 满潮裁决, 落潮守望, 满潮号), one copy each.
  tide: { units: ['拾潮人', '观汐学徒', '退潮守卫', '涨落巨像', '落潮守望', '满潮号', '沉潮者', '潮下潜者'], blank: 'finalverse' },
  // Starter deck only: for cards that need no faction partners (neutral spells). Set KEYS.
  none: { units: [], blank: 'finalverse' },
  // Snowline pack units, one copy each (2026-11-29, after the buff rollback). Set KEYS (the faction key is 'garrison').
  orbit: { units: ['测轨学徒', '轨钟守望', '轨迹抄手', '时差信标', '合轨星官', '伴星', '长周期巨像', '近日点哨兵'], blank: 'finalverse' },
  // Arms: ATK>=5 hosts for the equipment spells plus the warband units that share the Arms packs.
  arms: { units: ['武装冠军', '未淬的胚刃', '未淬的胚刃', '负钟破城者', '燃脉先锋', '断岩护卫', '血税官', '燃脉先锋'], blank: 'finalverse' },
  snowline: { units: ['踏雪斥候', '接力骑手', '随军医师', '断后卫兵', '雪线整备官', '持盾卫士', '折返传令兵', '识坡侦骑'], blank: 'finalverse' },
};
const COPIES = 4;

function setup() {
  const J = require('../judgecore.cjs');
  if (process.env.PATCH) require(path.resolve(process.env.PATCH))(J.CARDS, J.Game);
  return J;
}
function gauntlet(C, W) {
  const specs = [];
  for (let seed = 1; seed <= 12; seed++) {
    const run = C.create(seed);
    const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
    pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 6) === 0).slice(0, 6));
    const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
    if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 10) === 0).slice(0, 10));
  }
  return specs;
}

if (process.argv[2] === 'worker') {
  const { Game, C, W } = setup();
  const specs = gauntlet(C, W);
  const base = JSON.parse(process.argv[3]);
  for (const key of process.argv[4].split(',')) {
    const deck = key === '__base__' ? base : [...base, ...Array(COPIES).fill(key)];
    let w = 0, n = 0, casts = 0;
    for (const s of specs) for (const k of [1, 2]) {
      const g = C.enemies.setup(Game, { ...s, deck, seed: ((s.seed || 1) * 2654435761 + k * 97) >>> 0, hp: s.maxHp }, true);
      g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
      const play = g.play;
      g.play = function (o, id, ...rest) {
        const card = o === 0 && this.p[0].hand.find(h => h.id === id);
        const r = play.call(this, o, id, ...rest);
        if (card && card.key === key && !this.p[0].hand.some(h => h.id === id)) casts++;
        return r;
      };
      for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
      const [hp, e] = g.p.map(p => Math.max(0, p.hp));
      n++; if (hp > 0 && (e === 0 || hp > e)) w++;
    }
    console.log(JSON.stringify({ key, rate: w / n, n, casts }));
  }
} else {
  const faction = process.argv[2] || 'tide';
  const ctx = CONTEXTS[faction];
  const J = setup();
  const { CARDS, C } = J;
  const byName = Object.fromEntries(Object.entries(CARDS).map(([k, c]) => [c.short || c.name, k]));
  const units = ctx.units.map(n => { if (!byName[n]) throw Error('unknown unit ' + n); return byName[n]; });
  const base = [...C.create(1).deck, ...units];
  const spells = (process.env.KEYS ? process.env.KEYS.split(',') : Object.keys(CARDS).filter(k => CARDS[k].kind !== 'unit' && CARDS[k].faction === faction));
  const jobs = ['__base__', ctx.blank, ...spells];
  const out = {}; let left = jobs.length; const t0 = Date.now();
  for (const key of jobs) {
    const child = spawn(process.execPath, [__filename, 'worker', JSON.stringify(base), key], { cwd: path.join(__dirname, '..'), env: process.env });
    let buf = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => process.stderr.write(d));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('{')) { const r = JSON.parse(l); out[r.key] = r; }
      if (--left) return;
      const blank = out[ctx.blank].rate;
      const rows = spells.map(k => ({ key: k, name: CARDS[k].short, rate: out[k].rate, vsBlank: +(out[k].rate - blank).toFixed(4), vsBase: +(out[k].rate - out.__base__.rate).toFixed(4), castsPerGame: +(out[k].casts / out[k].n).toFixed(2) })).sort((a, b) => b.vsBlank - a.vsBlank);
      const res = { build: J.env.htmlHash, patch: process.env.PATCH || null, faction, units: ctx.units, base: out.__base__.rate, blank, n: out.__base__.n, sec: Math.round((Date.now() - t0) / 1000), rows };
      const file = path.join(__dirname, `ctx-${faction}${process.argv[3] ? '-' + process.argv[3] : ''}.json`);
      fs.writeFileSync(file, JSON.stringify(res, null, 1));
      console.log('base', res.base.toFixed(3), 'blank', blank.toFixed(3), 'n', res.n, 'sec', res.sec);
      for (const r of rows) console.log((r.vsBlank * 100).toFixed(1).padStart(6), r.name, 'casts/game', r.castsPerGame);
    });
  }
}
