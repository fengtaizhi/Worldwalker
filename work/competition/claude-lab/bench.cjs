// Battle-level benchmark: the starter deck at full HP against every battle/elite/boss node of the given
// seeds' chapter-one maps, with the same setup as the judge. Compares a bot module against the engine AI.
//   node bench.cjs <botModule|base> <seedFrom> <seedTo> [maxNodesPerSeed]
'use strict';
const path = require('node:path');
const J = require('./judgecore.cjs');
const { Game, C, Relics } = J;
const [botArg, from, to, perSeed] = [process.argv[2], Number(process.argv[3] || 1), Number(process.argv[4] || 2), Number(process.argv[5] || 99)];
const bot = botArg === 'base' ? null : require(path.resolve(botArg)).searchBot;
function battle(spec) {
  const g = C.enemies.setup(Game, spec, true);
  if (Relics?.attach) Relics.attach(g, spec.relics || []);
  const base = Game.prototype.bot;
  g.bot = function (owner) { return owner === 0 && bot ? bot(this, owner, base) : base.call(this, owner); };
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  for (let tick = 0; tick < 6400 && !g.ended; tick++) g.tick(.05);
  const [hp, enemyHp] = g.p.map(p => Math.max(0, p.hp));
  return { win: hp > 0 && (enemyHp === 0 || hp > enemyHp), hp, enemyHp, s: g.now };
}
let n = 0, w = 0, hpSum = 0;
const t = Date.now();
for (let seed = from; seed <= to; seed++) {
  const run = C.create(seed);
  const nodes = run.nodes.filter(x => ['battle', 'elite', 'boss'].includes(x.type)).slice(0, perSeed);
  for (const node of nodes) {
    const rc = JSON.parse(JSON.stringify(run)); rc.current = node.id; rc.phase = 'battle';
    let spec; try { spec = C.battleSpec(rc); } catch { continue; }
    const r = battle(spec);
    n++; if (r.win) { w++; hpSum += r.hp; }
    console.log(JSON.stringify({ seed, node: node.id, type: node.type, win: r.win, hp: r.hp, enemyHp: r.enemyHp }));
  }
}
if (bot && require(path.resolve(botArg)).OPTS.stats) console.log('STATS ' + JSON.stringify(require(path.resolve(botArg)).STATS));
console.log(JSON.stringify({ summary: true, bot: botArg, battles: n, wins: w, rate: +(w / n).toFixed(3), avgHpOnWin: +(hpSum / Math.max(1, w)).toFixed(1), ms: Date.now() - t }));
