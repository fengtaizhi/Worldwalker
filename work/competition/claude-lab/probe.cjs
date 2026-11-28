// Engine probe: battle speed, bot interval, instance-level functions and clone cost.
const J = require('./judgecore.cjs');
const { Game, C } = J;
const run = C.create(20261128);
C.enter(run, run.frontier[0]);
const spec = C.battleSpec(run);
const g = C.enemies.setup(Game, spec, true);
console.log('botInterval', g.c.botInterval, 'turnSeconds', g.c.turnSeconds, 'deployScale', g.c.deployScale, 'boardSlots', g.c.boardSlots);
const own = Object.keys(g).filter(k => typeof g[k] === 'function');
console.log('instance functions', own);
console.log('top-level keys', Object.keys(g).length, Object.keys(g).join(',').slice(0, 600));
let calls = 0;
const base = Game.prototype.bot;
g.bot = function (o) { if (o === 0) calls++; return base.call(this, o); };
g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
let t = process.hrtime.bigint(), steps = 0;
for (let i = 0; i < 6400 && !g.ended; i++) { g.tick(.05); steps++; }
const ms = Number(process.hrtime.bigint() - t) / 1e6;
console.log('battle', g.ended, g.p.map(p => p.hp), 'game s', g.now, 'ticks', steps, 'ms', ms.toFixed(1), 'us/tick', (ms * 1000 / steps).toFixed(1), 'bot calls (me)', calls);
// clone cost
function clone(src) {
  const seen = new Map();
  const walk = v => {
    if (v === null || typeof v !== 'object') return v;
    if (seen.has(v)) return seen.get(v);
    if (Array.isArray(v)) { const a = []; seen.set(v, a); for (const x of v) a.push(walk(x)); return a; }
    const tag = Object.prototype.toString.call(v);
    if (tag === '[object Map]') { const m = new v.constructor(); seen.set(v, m); for (const [k, x] of v) m.set(walk(k), walk(x)); return m; }
    if (tag === '[object Set]') { const s = new v.constructor(); seen.set(v, s); for (const x of v) s.add(walk(x)); return s; }
    const o = Object.create(Object.getPrototypeOf(v)); seen.set(v, o);
    for (const k of Object.keys(v)) o[k] = k === 'c' ? v[k] : walk(v[k]);
    return o;
  };
  return walk(src);
}
const g2 = C.enemies.setup(Game, spec, true);
g2.running = true; g2.autoRoundPause = false;
for (let i = 0; i < 400; i++) g2.tick(.05);
t = process.hrtime.bigint();
let k;
for (let i = 0; i < 200; i++) k = clone(g2);
console.log('clone us', (Number(process.hrtime.bigint() - t) / 1e3 / 200).toFixed(1), 'history len', g2.history?.length, 'log len', g2.logs?.length ?? g2.logEntries?.length);
// does a clone continue identically?
const a = clone(g2), b = clone(g2);
for (let i = 0; i < 2000; i++) { a.tick(.05); b.tick(.05); }
console.log('deterministic clones', JSON.stringify(a.p.map(p => p.hp)) === JSON.stringify(b.p.map(p => p.hp)), a.p.map(p => p.hp), 'orig untouched now', g2.now);
const big = Object.entries(g2).map(([k, v]) => [k, JSON.stringify(v)?.length || 0]).sort((x, y) => y[1] - x[1]).slice(0, 8);
console.log('largest fields', big);
