// 2026-11-29 树影 revision: 伏期 (Ambush) fallback. Uses the generated zh engine page.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('work/desktop-dev/pages/zh.html', 'utf8');
const engine = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x => x[1].includes('const CARDS=') && x[1].includes('class Game'))[1];
const context = { module: { exports: {} }, console };
vm.runInNewContext(engine, context);
const { Game, CARDS } = context.module.exports;
assert(CARDS.delaynote.text.includes('伏期'), 'delaynote text mentions 伏期');
assert(CARDS.edict.rule && CARDS.edict.rule.includes('无法完成部署'));
assert.equal(CARDS.seal.deploy, 6);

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
const enemyTurn = g => { Object.assign(g, { active: 1, turn: g.turn + 1, now: 0, turnEndsAt: 30 }); };

// 迟滞封条 with no enemy monster: queues 伏期; the enemy's next monster cannot finish deploying and times out.
{
 const g = create();
 const note = add(g, 'delaynote', 'hand');
 assert(g.play(0, note.id));
 advance(g, note.readyAt + .2);
 assert.equal(g.shadowAmbush?.[0]?.length, 1, 'ambush queued');
 enemyTurn(g);
 const foe = add(g, 'spark', 'hand', 1);
 assert(g.play(1, foe.id));
 assert(foe.readyAt > g.turnEndsAt, 'pushed past turn end: ' + foe.readyAt);
 assert.equal(g.shadowAmbush[0].length, 0, 'ambush consumed');
 const second = add(g, 'spark', 'hand', 1);
 assert(g.play(1, second.id));
 assert(second.readyAt <= g.turnEndsAt, 'only one monster per ambush');
 g.endTurn();
 assert(!g.p[1].board.includes(foe), 'timed out at turn end');
}
// With an enemy monster on the field, 迟滞封条 keeps its original effect and queues nothing.
{
 const g = create();
 add(g, 'shell', 'board', 1);
 const note = add(g, 'delaynote', 'hand');
 assert(g.play(0, note.id));
 advance(g, note.readyAt + .2);
 assert(!(g.shadowAmbush?.[0]?.length), 'no ambush when a target exists');
}
// 迟滞裁定 has no enemy deploying monster on our turn: 伏期 on entry.
{
 const g = create();
 const edict = add(g, 'edict', 'hand');
 assert(g.play(0, edict.id));
 assert.equal(g.shadowAmbush?.[0]?.length, 1);
}
// An ambush expires at the end of the enemy's next turn.
{
 const g = create();
 const edict = add(g, 'edict', 'hand');
 assert(g.play(0, edict.id));
 enemyTurn(g); enemyTurn(g); // two turns later
 const foe = add(g, 'spark', 'hand', 1);
 g.active = 1;
 assert(g.play(1, foe.id));
 assert(foe.readyAt <= g.turnEndsAt, 'expired ambush does nothing');
}
console.log('PASS shadow revision: ambush fallback, one monster per ambush, timeout, expiry, original effect kept');
