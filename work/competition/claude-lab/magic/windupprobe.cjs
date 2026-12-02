// Debug: is tideWindupPenalty (set by 潮线切断 / 逆流尺 on enemy monsters) ever consumed by an enemy attack?
'use strict';
const J = require('../judgecore.cjs');
const { Game, C, W, CARDS } = J;
const byName = Object.fromEntries(Object.entries(CARDS).map(([k, c]) => [c.short || c.name, k]));
const units = ['拾潮人', '观汐学徒', '退潮守卫', '涨落巨像', '落潮守望', '满潮号', '沉潮者', '潮下潜者'].map(n => byName[n]);
const deck = [...C.create(1).deck, ...units, ...Array(4).fill('tidecutline')];
const stats = { set: 0, attacksBy: 0, consumedAttack: 0, penaltyLeftAtDeath: 0, attackCalls: 0 };
const proto = Game.prototype;
const attack = proto.attack;
proto.attack = function (o, id, target) {
  stats.attackCalls++;
  const u = this.get({ owner: o, id });
  if (u?.tideWindupPenalty) stats.consumedAttack++;
  return attack.call(this, o, id, target);
};
for (let seed = 1; seed <= 6; seed++) {
  const run = C.create(seed);
  for (const n of run.nodes.filter(n => ['battle', 'elite'].includes(n.type)).slice(0, 3)) {
    const rc = JSON.parse(JSON.stringify(run)); rc.current = n.id; rc.phase = 'battle';
    const s = C.battleSpec(rc);
    const g = C.enemies.setup(Game, { ...s, deck, seed: seed * 7919 + n.id.length, hp: s.maxHp }, true);
    g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
    const marked = new Set();
    for (let t = 0; t < 6400 && !g.ended; t++) {
      g.tick(.05);
      for (const u of g.p[1].board) if (u?.tideWindupPenalty && !marked.has(u.id)) { marked.add(u.id); stats.set++; }
    }
  }
}
console.log(stats, 'attack is', proto.attack === Game.prototype.attack ? 'patched' : '?', 'own attack prop on instance?');
