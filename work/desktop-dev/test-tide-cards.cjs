const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const TIDE = ('tidepicker backtiderule ebbwarden flowcall tidecut doubletide ebbhaul tidemark sunkentider ' +
 'tidetable tidewatch flowrule ebbcache tidegate ebbguard fulltidecall tidecutline dualtidemark ' +
 'undertowdiver tidecolossus fulltideverdict ' +
 'tidescribe flowchronicle ebbreaper tidechorus tideoath').split(' ');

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
 assert.equal(a.atk, CARDS.tidewatch.atk + 1);
 assert.equal(b.atk, CARDS.ebbguard.atk + 1);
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

{
 const g = create();
 const gate = add(g, 'tidegate', 'board', 1);
 gate.tideMode = 'flow';
 const attacker = add(g, 'spark');
 assert(g.attack(0, attacker.id, g.ref(1)));
 assert.equal(g.events[0].at - g.now, 2.5);
}

{
 const g = create();
 g.now = 17;
 const monster = add(g, 'tidepicker');
 play(g, 'flowrule');
 pick(g, 'tideBuff', monster);
 assert.equal(monster.atk, CARDS.tidepicker.atk + 1);
 g.endTurn();
 assert.equal(monster.atk, CARDS.tidepicker.atk);
}

{
 const g = create();
 const grave = add(g, 'tidepicker', 'grave');
 play(g, 'undertowdiver');
 pick(g, 'tideDiver', grave);
 assert.equal(g.p[0].deck[0].id, grave.id);
 g.endTurn();
 g.endTurn();
 g.now = g.turnEndsAt - 8;
 const former = add(g, 'tidewatch', 'deck');
 g.banish(former);
 play(g, 'undertowdiver');
 pick(g, 'tideDiver', former);
 assert(g.p[0].hand.some(u => u.key === former.key));
 assert(!g.exiled.some(u => u.id === former.id));
}

{
 const g = create();
 add(g, 'fulltideverdict', 'hand');
 add(g, 'tidewatch', 'hand');
 add(g, 'tidecut', 'hand');
 add(g, 'shell', 'board', 1);
 assert(g.aiPlan(0, 'fulltideverdict').score < 0);
 g.now = 17;
 const lead = add(g, 'tidepicker', 'board');
 Object.assign(lead, { state: 'deploying', readyAt: 19 });
 const second = add(g, 'ebbguard', 'board');
 Object.assign(second, { state: 'deploying', readyAt: 21 });
 assert(g.aiPlan(0, 'tidewatch').score > 12);
 assert(g.aiPlan(0, 'fulltideverdict').score < 0);
 const duplicate = add(g, 'tidepicker', 'board');
 Object.assign(duplicate, { state: 'deploying', readyAt: 20 });
 g.p[1].hp = 8;
 assert(g.aiPlan(0, 'fulltideverdict').score < 0);
 g.p[1].hp = 6;
 assert(g.aiPlan(0, 'fulltideverdict').score >= 40);
 g.p[1].guardUntilTurn = g.turn + 1;
 assert(g.aiPlan(0, 'fulltideverdict').score < 0);
}

{
 const g = create();
 g.now = 17;
 const sturdy = add(g, 'siegewalker', 'board', 1);
 const fragile = add(g, 'spark', 'board', 1);
 play(g, 'tidecut');
 const before = sturdy.hp;
 g.bot(0);
 assert.equal(sturdy.hp, before);
 assert(!g.sourceOnField(fragile.id));
}

{
 const g = create();
 const ally = add(g, 'spark');
 const enemy = add(g, 'spark', 'board', 1);
 play(g, 'tidepicker');
 play(g, 'ebbwarden');
 play(g, 'fulltideverdict');
 const choice = g.choices.find(c => c.code === 'tideBuff');
 assert(!g.choiceOptions(choice).some(o => o.value === enemy.id));
 pick(g, 'tideBuff', ally);
 assert.equal(ally.atk, g.c.cards.spark.atk + 6);
 g.now = g.turnEndsAt - 3;
 play(g, 'tidewatch');
 assert.equal(ally.atk, g.c.cards.spark.atk);
 assert(!Object.keys(g.tideFlow).length);
 assert(g.tideVerdictUsed[0]);
}

// ---- 2026-11-29 tide system completion ----
// 逆流尺, ebb: a deployed friendly monster gains 2 shields (the enemy has no deploying cards on our turn).
{
 const g = create();
 g.now = 20;
 const ally = add(g, 'shell');
 play(g, 'backtiderule');
 pick(g, 'tideShift', ally);
 assert.equal(ally.shield, 2);
}
// 潮线切断 with an enemy monster: its next attack windup grows; without one: next Tide card from hand is 2s faster.
{
 const g = create();
 g.now = 5;
 const enemy = add(g, 'spark', 'board', 1);
 play(g, 'tidecutline');
 pick(g, 'tideDelay', enemy);
 assert.equal(enemy.tideWindupPenalty, 3);
}
{
 const g = create();
 g.now = 5;
 play(g, 'tidecutline');
 assert.equal(g.tideNextDiscount[0], 2);
 const next = add(g, 'tidepicker', 'hand');
 const at = g.now;
 assert(g.play(0, next.id));
 assert(Math.abs(next.readyAt - (at + CARDS.tidepicker.deploy * g.c.deployScale - 2)) < 1e-6, 'discounted ' + (next.readyAt - at));
}
// 抄潮录事: arrival adds a Tide spell from the deck.
{
 const g = create();
 g.now = 5;
 g.p[0].deck = [add(g, 'shell', 'deck'), add(g, 'flowcall', 'deck')];
 play(g, 'tidescribe');
 assert(g.p[0].hand.some(u => u.key === 'flowcall'));
 assert(!g.p[0].deck.some(u => u.key === 'flowcall'));
}
// 涨潮编年录: each other Tide resolution in flow draws, at most 2 per turn.
{
 const g = create();
 g.turnEndsAt = 40; g.now = 2; // flow lasts while more than 15s remain, i.e. until 25s
 g.p[0].deck = ['spark', 'spark', 'spark', 'spark', 'spark'].map(k => add(g, k, 'deck'));
 play(g, 'flowchronicle');
 const handAfterChronicle = g.p[0].hand.length;
 for (const key of ['tidepicker', 'tidewatch', 'ebbguard']) play(g, key);
 assert(g.now < 25, 'still flow: ' + g.now);
 // 拾潮人 draws one by itself in flow; three flow resolutions would give three chronicle draws, capped at two.
 assert.equal(g.p[0].hand.length - handAfterChronicle - 1, 2);
}
// 落潮收割者: each friendly Tide resolution in ebb deals 1 to the enemy hero and gives it +1 ATK this turn.
{
 const g = create();
 g.now = 16;
 const reaper = play(g, 'ebbreaper');
 const hp = g.p[1].hp;
 play(g, 'ebbguard');
 assert.equal(g.p[1].hp, hp - 1);
 assert.equal(reaper.atk, CARDS.ebbreaper.atk + 2);
 g.endTurn();
 assert.equal(reaper.atk, CARDS.ebbreaper.atk);
}
// 潮信齐鸣: every friendly deploying Tide card is set to at most 1s remaining.
{
 const g = create();
 g.now = 5;
 const a = add(g, 'tidecolossus', 'board', 0, 0); Object.assign(a, { state: 'deploying', readyAt: 20 });
 const b = add(g, 'shell', 'board', 0, 1); Object.assign(b, { state: 'deploying', readyAt: 20 });
 play(g, 'tidechorus');
 assert(a.state === 'ready' || a.readyAt <= g.now + 1 + 1e-6, 'tide card hurried');
 assert.equal(b.readyAt, 20, 'non-tide card untouched');
}
// 潮岸守誓者: leaving the field for the graveyard protects the hero until our next turn.
{
 const g = create();
 g.now = 5;
 const oath = play(g, 'tideoath');
 g.sendGrave(oath);
 const hp = g.p[0].hp;
 g.damage(g.p[0], 5);
 assert.equal(g.p[0].hp, hp);
 assert(g.p[0].guardUntilTurn > g.turn);
}

console.log('tide cards ok');
