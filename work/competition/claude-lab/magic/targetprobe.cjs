// When a tide spell resolves on our turn, how often does each side have the targets its effects need?
//   WW_HTML=<build> node magic/targetprobe.cjs   (starter + tide units + 4 copies of each probed spell, 48 games each)
'use strict';
const J = require('../judgecore.cjs');
const { Game, C, W, CARDS } = J;
const byName = Object.fromEntries(Object.entries(CARDS).map(([k, c]) => [c.short || c.name, k]));
const units = ['拾潮人', '观汐学徒', '退潮守卫', '涨落巨像', '落潮守望', '满潮号', '沉潮者', '潮下潜者'].map(n => byName[n]);
const base = [...C.create(1).deck, ...units];
const specs = [];
for (let seed = 1; seed <= 12; seed++) {
  const run = C.create(seed);
  const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
  pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 2) === 0).slice(0, 2));
  const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
  if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 2) === 0).slice(0, 2));
}
const keys = (process.env.KEYS || 'tidecutline,backtiderule,tidegate,flowrule,tidemark,dualtidemark,tidecut').split(',');
const dep = (g, o) => g.p[o].board.filter(u => u?.state === 'deploying').length;
const mon = (g, o) => g.p[o].board.filter(u => u && g.isDeployedMonster(u)).length;
for (const key of keys) {
  const s = { resolves: 0, flow: 0, ebb: 0, foeDeploying: 0, myDeploying: 0, foeMonsters: 0, myMonsters: 0, handTideUnit: 0, tideChoicesLeft: 0 };
  for (const sp of specs) {
    const g = C.enemies.setup(Game, { ...sp, deck: [...base, ...Array(4).fill(key)], seed: (sp.seed || 1) * 2654435761 >>> 0, hp: sp.maxHp }, true);
    g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
    const resolve = g.resolve;
    g.resolve = function (u) {
      if (u && u.key === key && u.owner === 0 && u.state === 'deploying' && !u.durationTick) {
        s.resolves++;
        s[this.turnEndsAt - this.now > 15 ? 'flow' : 'ebb']++;
        if (dep(this, 1)) s.foeDeploying++;
        if (dep(this, 0) > 1) s.myDeploying++;
        if (mon(this, 1)) s.foeMonsters++;
        if (mon(this, 0)) s.myMonsters++;
        if (this.p[0].hand.some(x => x.kind === 'unit' && CARDS[x.key].faction === 'tide')) s.handTideUnit++;
        if (this.active !== 0) s.notMyTurn = (s.notMyTurn || 0) + 1;
      }
      return resolve.call(this, u);
    };
    for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
  }
  const pct = x => s.resolves ? Math.round(100 * x / s.resolves) + '%' : '-';
  console.log(CARDS[key].short.padEnd(6), 'resolves', s.resolves, 'flow', pct(s.flow), 'ebb', pct(s.ebb), 'notMyTurn', pct(s.notMyTurn || 0),
    '| foe deploying', pct(s.foeDeploying), 'foe monsters', pct(s.foeMonsters), '| my other deploying', pct(s.myDeploying), 'my monsters', pct(s.myMonsters), 'hand tide unit', pct(s.handTideUnit));
}
