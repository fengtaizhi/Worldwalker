// 2026-11-29 neutral revision: 断章冲击 can hit the enemy hero; 未完成的契约 draws three and puts one back.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

for (const lang of ['zh', 'en']) {
 const html = fs.readFileSync(`work/desktop-dev/pages/${lang}.html`, 'utf8');
 const engine = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x => x[1].includes('const CARDS=') && x[1].includes('class Game'))[1];
 const context = { module: { exports: {} }, console };
 vm.runInNewContext(engine, context);
 const { Game, CARDS } = context.module.exports;
 assert(CARDS.fracture.text.includes(lang === 'zh' ? '敌方角色' : 'enemy hero'));
 assert.equal(CARDS.fracture.deploy, 3);
 assert(CARDS.contract.text.includes(lang === 'zh' ? '抽三张牌，再将一张手牌放回卡组底' : 'draw three cards, then put one hand card'));
 assert(CARDS.sinkline.text.includes(lang === 'zh' ? '双方' : 'both sides'), 'sinkline keeps both sides');

 const create = () => {
  const g = new Game({ bot: false, startingPlayer: 0 });
  Object.assign(g, { active: 0, turn: 2, now: 0, turnEndsAt: 30, running: true, interactiveOrdering: false, autoRoundPause: false });
  for (const p of g.p) { p.board.fill(null); p.deck = []; p.hand = []; p.grave = []; p.nextDraw = 999; }
  return g;
 };
 const add = (g, key, zone = 'board', owner = 0) => {
  const u = g.card(owner, key), d = g.c.cards[key], p = g.p[owner];
  Object.assign(u, { state: zone === 'board' ? 'ready' : zone, atk: d.atk, hp: d.hp, maxHp: d.hp, charges: 1, rechargeAt: 999 });
  if (zone === 'board') p.board[p.board.indexOf(null)] = u; else p[zone].push(u);
  return u;
 };
 const advance = (g, now) => { while (g.now < now - 1e-8 && g.running && !g.ended) g.tick(.05); };
 const settle = g => { for (let i = 0; i < 40 && (g.effects.length || g.choices.length); i++) { g.drain(); advance(g, g.now + .1); } };

 // The hero is a legal target next to the monsters, and takes 7.
 {
  const g = create();
  const foe = add(g, 'shell', 'board', 1);
  const spell = add(g, 'fracture', 'hand');
  assert(g.play(0, spell.id));
  advance(g, spell.readyAt + .05);
  const c = g.choices.find(x => x.code === 'fracture1');
  assert(c, 'fracture choice');
  const values = g.choiceOptions(c).map(x => x.value);
  assert(values.includes(foe.id) && values.includes('hero'), JSON.stringify(values));
  const hp = g.p[1].hp;
  assert(g.choose(0, c.id, 'hero'));
  settle(g);
  assert.equal(g.p[1].hp, hp - 7);
  assert.equal(foe.hp, foe.maxHp);
 }
 // The AI takes the hero when the hit is lethal, even with a monster on the field.
 {
  const g = create();
  add(g, 'shell', 'board', 1);
  g.p[1].hp = 6;
  assert(g.aiPlan(0, 'fracture').score >= 30);
  const spell = add(g, 'fracture', 'hand');
  assert(g.play(0, spell.id));
  advance(g, spell.readyAt + .05);
  g.bot(0); settle(g);
  assert(g.p[1].hp <= 0 || g.ended, 'lethal fracture: ' + g.p[1].hp);
 }
 // Any sorter that looks options up with controlSource() gets a stand-in for the hero (regression: a base AI sort crashed).
 {
  const g = create();
  const stand = g.controlSource('hero');
  assert(stand && stand.hp === g.p[1].hp && stand.atk === 0, JSON.stringify(stand));
 }
 // No monster on the enemy field: the card is still worth playing at the hero.
 {
  const g = create();
  assert(g.aiPlan(0, 'fracture').score > 0);
 }
 // 未完成的契约 ①: draw three, then put one back.
 {
  const g = create();
  g.p[0].deck = ['spark', 'spark', 'spark', 'spark', 'spark'].map(k => add(g, k, 'deck'));
  const spell = add(g, 'contract', 'hand');
  assert(g.play(0, spell.id));
  advance(g, spell.readyAt + .05);
  for (let i = 0; i < 60 && !g.choices.some(x => x.code === 'contract3'); i++) { g.drain(); advance(g, g.now + .05); }
  assert.equal(g.p[0].hand.length, 3, 'drew three');
  const c = g.choices.find(x => x.code === 'contract3');
  assert(c, 'must put one back');
  assert(g.choose(0, c.id, g.choiceOptions(c)[0].value)); settle(g);
  assert.equal(g.p[0].hand.length, 2);
 }
}
console.log('PASS neutral revision in both languages: fracture hero target, AI lethal, contract draw 3 put back 1, sinkline both sides');
