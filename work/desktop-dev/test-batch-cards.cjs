const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('work/desktop-dev/pages/zh.html', 'utf8');
const engine = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x => x[1].includes('const CARDS='))[1];
const patched = engine.replace('const api={Game,', 'Object.assign(DECK_COUNTS,{ashdraw:0,lineweaver:0,frozenline:0,rollcall:0,unquenchedblade:0,bloodtax:0,emptyboard:0});const api={Game,');
const context = { module: { exports: {} }, console };
vm.runInNewContext(patched, context);
const { Game, CARDS } = context.module.exports;
if (!CARDS.ashdraw) {
  vm.runInNewContext(fs.readFileSync('work/desktop-dev/batch-cards-20261126.js', 'utf8') + ';globalThis.installBatchCards=installBatchCards;', context);
  context.installBatchCards(Game, CARDS, false, {});
}

const create = () => {
  const g = new Game({ bot: false, startingPlayer: 0 });
  Object.assign(g, { active: 0, turn: 2, now: 0, turnEndsAt: 30, running: true, interactiveOrdering: false, autoRoundPause: false });
  for (const p of g.p) { p.board.fill(null); p.deck = []; p.hand = []; p.grave = []; p.nextDraw = 999; }
  g.selectedDeckLimit = 60;
  return g;
};
const add = (g, key, zone = 'board', owner = 0, slot) => {
  const u = g.card(owner, key), d = g.c.cards[key], p = g.p[owner];
  Object.assign(u, { state: zone === 'board' ? 'ready' : zone, atk: d.atk, hp: d.hp, maxHp: d.hp, charges: 1, rechargeAt: 999 });
  if (zone === 'board') p.board[slot ?? p.board.indexOf(null)] = u;
  else p[zone].push(u);
  return u;
};
const advance = (g, now) => { while (g.now < now - 1e-8 && g.running) g.tick(.05); };
const play = (g, key) => { const u = add(g, key, 'hand'); assert(g.play(0, u.id)); advance(g, u.readyAt); return u; };
const pick = (g, code, value) => {
  const c = g.choices.find(x => x.code === code);
  assert(c, 'missing ' + code + ' ' + JSON.stringify(g.choices));
  assert(g.choose(c.owner, c.id, value?.id ?? value), 'choose failed ' + code);
  return c;
};

assert.equal(CARDS.lineweaver.faction, 'weave');
assert.equal(CARDS.frozenline.duration, 12);
assert.equal(CARDS.unquenchedblade.atk, 5);
assert.equal(CARDS.unquenchedblade.hp, 3); // full-buff 2026-11-28: 2→3
assert.equal(CARDS.bloodtax.deploy, 4);
assert.equal(CARDS.rollcall.deploy, 3);

{
  const g = create();
  const ember = add(g, 'cinderkeeper', 'grave');
  g.p[0].deck = ['spark', 'spark', 'spark'].map(k => add(g, k, 'deck'));
  play(g, 'ashdraw');
  pick(g, 'batchAshdraw', ember);
  advance(g, g.now + 2);
  assert(g.exiled.some(x => x.id === ember.id));
  assert.equal(g.p[0].hand.length, 2);
  assert.equal(g.p[1].hp, 29);
}

{
  const g = create();
  const a = add(g, 'shell', 'board', 0, 0); a.state = 'deploying'; a.readyAt = 99;
  const b = add(g, 'shell', 'board', 0, 1); b.state = 'deploying'; b.readyAt = 99;
  const lw = play(g, 'lineweaver');
  assert.equal(g.p[0].hand.length, 0);
  const card = add(g, 'spark', 'hand');
  g.play(0, card.id);
  advance(g, card.readyAt);
  assert.equal(lw.shield, 1);
}

{
  const g = create();
  const line = play(g, 'frozenline');
  assert.equal(g.locate(line.id).zone, 'board');
  const enemy = add(g, 'spark', 'board', 1);
  g.active = 1;
  assert(g.attack(1, enemy.id, g.ref(0)));
  const hit = g.events[0].at - g.now;
  assert(Math.abs(hit - 2.5) < 1e-6, 'windup ' + hit);
  g.events = [];
  const snow = add(g, 'rearguard');
  const before = line.durationEndsAt;
  g.bounce(snow);
  assert(line.durationEndsAt <= before - 2 + 1e-6);
}

{
  const g = create();
  const snow1 = add(g, 'rearguard'), snow2 = add(g, 'medic');
  g.bounce(snow1); g.bounce(snow2);
  g.p[0].deck = ['spark', 'spark', 'spark'].map(k => add(g, k, 'deck'));
  play(g, 'rollcall');
  assert.equal(g.p[0].hand.length, 4);
}

{
  const g = create();
  const shells = Array.from({ length: 5 }, (_, i) => add(g, 'shell', 'board', 0, i));
  for (const shell of shells) g.bounce(shell);
  g.p[0].deck = Array.from({ length: 6 }, () => add(g, 'spark', 'deck'));
  play(g, 'rollcall');
  assert.equal(g.p[0].hand.length, 10);
}

{
  const g = create();
  const arms = add(g, 'temperedsteelblade', 'deck');
  const unit = play(g, 'unquenchedblade');
  pick(g, 'batchUnquenched', arms);
  assert(g.p[0].hand.includes(arms));
  assert.equal(unit.hp, CARDS.unquenchedblade.hp - 1);
}

{
  const g = create();
  const ally = add(g, 'shell');
  const tax = play(g, 'bloodtax');
  assert(g.canAbility(tax, 1));
  assert(g.useAbility(0, tax.id, 1, ally.id));
  assert.equal(ally.atk, 4);
  assert.equal(g.p[0].hp, 27);
  g.endTurn();
  assert.equal(ally.atk, 2);
}

{
  const g = create();
  g.p[0].deck = ['spark', 'spark', 'spark'].map(k => add(g, k, 'deck'));
  play(g, 'emptyboard');
  assert.equal(g.p[0].hand.length, 2);
}

console.log('batch cards ok');
