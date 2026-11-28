const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const TIDE = ('tidepicker backtiderule ebbwarden flowcall tidecut doubletide ebbhaul tidemark sunkentider ' +
 'tidetable tidewatch flowrule ebbcache tidegate ebbguard fulltidecall tidecutline dualtidemark ' +
 'undertowdiver tidecolossus fulltideverdict').split(' ');

const html = fs.readFileSync('work/desktop-dev/pages/zh.html', 'utf8');
const engine = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x => x[1].includes('const CARDS=') && x[1].includes('class Game'))[1];
const patched = engine.replace('const api={Game,', 'Object.assign(DECK_COUNTS,' + JSON.stringify(Object.fromEntries(TIDE.map(k => [k, 0]))) + ');const api={Game,');
const context = { module: { exports: {} }, console };
vm.runInNewContext(patched, context);
const { Game, CARDS } = context.module.exports;
if (!CARDS.tidepicker) {
 vm.runInNewContext(fs.readFileSync('work/desktop-dev/tide-cards.js', 'utf8') + ';globalThis.installTideCards=installTideCards;', context);
 context.installTideCards(Game, CARDS, false, {});
}
for (const key of TIDE) assert(CARDS[key], 'missing ' + key);
assert.equal(CARDS.tidepicker.faction, 'tide');
assert.equal(CARDS.fulltideverdict.deploy, 5);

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
const play = (g, key) => { const u = add(g, key, 'hand'); assert(g.play(0, u.id), 'play ' + key); advance(g, u.readyAt + .1); return u; };
const pick = (g, code, value) => {
 const c = g.choices.find(x => x.code === code);
 assert(c, 'missing choice ' + code + ' ' + JSON.stringify(g.choices));
 assert(g.choose(c.owner, c.id, value?.id ?? value), 'choose ' + code);
 return c;
};

{
 const g = create();
 g.turnEndsAt = 30; g.now = 26;
 g.deck = [add(g, 'spark', 'deck')];
 const u = play(g, 'tidepicker');
 assert.equal(u.shield, 1);
}

{
 const g = create();
 g.turnEndsAt = 30; g.now = 10;
 g.p[0].deck = [add(g, 'spark', 'deck')];
 play(g, 'tidepicker');
 assert.equal(g.p[0].hand.length, 1);
}

{
 const g = create();
 g.turnEndsAt = 30; g.now = 10;
 const pending = add(g, 'shell', 'board', 0, 0); pending.state = 'deploying'; pending.readyAt = 20;
 play(g, 'backtiderule');
 pick(g, 'tideShift', pending);
 assert(pending.readyAt <= 18 + 1e-6);
}

{
 const g = create();
 g.turnEndsAt = 30; g.now = 25;
 const enemy = add(g, 'shell', 'board', 1);
 play(g, 'tidecut');
 pick(g, 'tideCut', enemy);
 advance(g, g.now + 2);
 assert.equal(enemy.hp, 3);
}

{
 const g = create();
 g.turnEndsAt = 40; g.now = 20;
 const a = add(g, 'tidewatch'), b = add(g, 'ebbguard');
 a.state = 'ready'; b.state = 'ready';
 play(g, 'fulltidecall');
 assert.equal(a.atk, 2);
 assert.equal(b.atk, 3);
}

{
 const g = create();
 g.turnEndsAt = 30; g.now = 10;
 const target = add(g, 'tidepicker', 'board', 0, 0); target.state = 'deploying'; target.readyAt = 20;
 const gate = add(g, 'doubletide');
 assert(g.canAbility(gate, 1));
 assert(g.useAbility(0, gate.id, 1, target.id));
 assert.equal(target.tideFlip, true);
 g.p[0].deck = [add(g, 'spark', 'deck')];
 advance(g, 21);
 assert.equal(g.p[0].hand.length, 1);
}

{
 const g = create();
 g.turnEndsAt = 30; g.now = 25;
 g.tideEbb = { [g.turn]: [6, 0] };
 play(g, 'fulltideverdict');
 advance(g, g.now + 2);
 assert(g.p[1].hp <= 16, 'no cap damage expected: ' + g.p[1].hp);
}

{
 const g = create();
 const gate = add(g, 'tidegate');
 gate.tideMode = 'flow';
 const attacker = add(g, 'spark', 'board', 1);
 g.active = 1;
 assert(g.attack(1, attacker.id, g.ref(0)));
 const at = g.events[0].at - g.now;
 assert(Math.abs(at - 2.5) < 1e-6, 'windup ' + at);
}

console.log('tide cards ok');
