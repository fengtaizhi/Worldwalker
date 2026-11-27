const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('work/desktop-dev/pages/zh.html', 'utf8');
const engine = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x => x[1].includes('const CARDS='))[1];
const context = { module: { exports: {} }, console };
vm.runInNewContext(engine, context);
const { Game, CARDS } = context.module.exports;

const KEYS = ['orbitapprentice', 'orbitwatch', 'offsetbeacon', 'conjunctionofficer', 'longcyclecolossus', 'orbitscribe', 'companionstar',
  'perihelionsentry', 'ephemeriskeeper', 'armillary', 'eccentricring', 'stalledastrolabe', 'derail', 'retrogradecomet', 'observatory',
  'aphelion', 'dephase', 'orbitaltide', 'fixedchart', 'fallingstar'];
for (const key of KEYS) assert.equal(CARDS[key]?.faction, 'orbit', key);
assert.equal(CARDS.orbitwatch.orbit, 6);
assert.equal(CARDS.observatory.duration, 18);
assert(!/最多8/.test(CARDS.fallingstar.text) && !/每场战斗/.test(CARDS.fallingstar.text), 'Falling Star must have no cap or battle limit');

const create = () => {
  const g = new Game({ bot: false, startingPlayer: 0 });
  Object.assign(g, { active: 0, turn: 2, now: 0, turnEndsAt: 30, running: true, interactiveOrdering: false, interactiveTriggers: false, autoRoundPause: false });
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
const advance = (g, now) => { while (g.now < now - 1e-8 && g.running && !g.ended) g.tick(.05); };
const deploy = (g, key, owner = 0) => {
  const u = add(g, key, 'hand', owner);
  assert(g.play(owner, u.id), 'play ' + key);
  advance(g, u.readyAt);
  return u;
};
const pick = (g, code, value) => {
  const c = g.choices.find(x => x.code === code);
  assert(c, 'missing ' + code + ' ' + JSON.stringify(g.choices));
  assert(g.choose(c.owner, c.id, value?.id ?? value), 'choose failed ' + code);
  return c;
};
const near = (a, b, msg) => assert(Math.abs(a - b) < 0.051, msg + ': ' + a + ' vs ' + b);

// 轨期 starts on arrival and keeps counting through the enemy turn.
{
  const g = create();
  const watch = deploy(g, 'orbitwatch');
  near(watch.orbitAt, 6 + 6, 'first pulse');
  const foe = add(g, 'shell', 'board', 1); foe.hp = 5;
  advance(g, 12.05);
  assert.equal(foe.hp, 4, 'pulse on own turn');
  g.endTurn();
  assert.equal(g.active, 1);
  advance(g, 18.05);
  assert.equal(foe.hp, 3, 'pulse keeps counting on the enemy turn');
  // Leaving the field resets the phase.
  assert(g.bounce(watch));
  assert(!Number.isFinite(watch.orbitAt));
}

// 巡轨 at the exact turn-end tick resolves in the old turn.
{
  const g = create();
  const app = deploy(g, 'orbitapprentice'); // arrives at 4, pulses at 10, 16, 22, 28
  g.turnEndsAt = 28;
  const slow = add(g, 'shell', 'board', 0); slow.state = 'deploying'; slow.readyAt = 40;
  advance(g, 28.05);
  assert.equal(g.active, 1, 'turn ended');
  near(slow.readyAt, 36, 'four own-turn pulses each cut 1s');
}

// 测轨学徒 gains a shield on the enemy turn.
{
  const g = create();
  const app = deploy(g, 'orbitapprentice');
  g.endTurn();
  advance(g, app.orbitAt + .05);
  assert.equal(app.shield, 1);
  assert.equal(app.shieldTurn, g.turn);
}

// 时差信标 aligns phases -> 合轨 -> 合轨星官 draws and pings.
{
  const g = create();
  g.p[0].deck = ['spark', 'spark', 'spark'].map(k => add(g, k, 'deck'));
  const officer = add(g, 'conjunctionofficer');
  const watch = deploy(g, 'orbitwatch');
  const beacon = deploy(g, 'offsetbeacon');
  pick(g, 'orbitBeacon', watch);
  near(watch.orbitAt, beacon.orbitAt, 'beacon aligned');
  const hp = g.p[1].hp, hand = g.p[0].hand.length;
  advance(g, beacon.orbitAt + .05);
  assert.equal(g.p[1].hp, hp - 1, 'conjunction damage');
  assert.equal(g.p[0].hand.length, hand + 1, 'conjunction draw');
  assert.equal(officer.orbitConjTurn, g.turn);
}

// 伴星 copies the phase, and its departure makes the partner pulse at once.
{
  const g = create();
  const colossus = deploy(g, 'longcyclecolossus');
  const star = deploy(g, 'companionstar');
  pick(g, 'orbitCompanion', colossus);
  near(star.orbitAt, colossus.orbitAt, 'copied phase');
  const foe = add(g, 'shell', 'board', 1); foe.hp = 5;
  g.sendGrave(star);
  advance(g, g.now + .1);
  assert.equal(foe.hp, 4, 'partner pulsed when companion left');
}

// 偏心环 forces a pulse and restarts the cycle.
{
  const g = create();
  const watch = deploy(g, 'orbitwatch');
  const foe = add(g, 'shell', 'board', 1); foe.hp = 5;
  const ring = deploy(g, 'eccentricring');
  pick(g, 'orbitRing', watch);
  assert.equal(foe.hp, 4);
  near(watch.orbitAt, g.now + 6, 'restarted');
  assert.equal(g.locate(ring.id).zone, 'grave');
}

// 远日点 delays 4s and doubles the effect.
{
  const g = create();
  const watch = deploy(g, 'orbitwatch');
  const foe = add(g, 'shell', 'board', 1); foe.hp = 5;
  const before = watch.orbitAt;
  deploy(g, 'aphelion');
  pick(g, 'orbitAphelion', watch);
  near(watch.orbitAt, before + 4, 'delayed');
  advance(g, watch.orbitAt + .05);
  assert.equal(foe.hp, 3, 'double pulse');
}

// 近日点哨兵 intercepts an attack on the hero during the enemy turn.
{
  const g = create();
  const sentry = deploy(g, 'perihelionsentry');
  g.endTurn();
  const foe = add(g, 'spark', 'board', 1);
  g.now = sentry.orbitAt - .5;
  g.turnEndsAt = g.now + 20;
  g.events.push({ id: g.id(), owner: 1, source: g.ref(1, foe), target: g.ref(0), at: g.now + 1.5 });
  advance(g, sentry.orbitAt + .05);
  assert.equal(g.events[0]?.target.id, sentry.id, 'attack redirected');
}

// 星历编纂官 gains stars from pulses and can spend them.
{
  const g = create();
  const keeper = add(g, 'ephemeriskeeper');
  const app = deploy(g, 'orbitapprentice');
  advance(g, app.orbitAt + 6 * 2 + .05);
  assert.equal(keeper.orbitStars, 3);
  assert.equal(keeper.atk, 6);
  const slow = add(g, 'shell', 'board', 0); slow.state = 'deploying'; slow.readyAt = g.now + 10;
  assert(g.canAbility(keeper, 2));
  assert(g.useAbility(0, keeper.id, 2, slow.id));
  near(slow.readyAt, g.now + 7, 'keeper cut 3s');
  assert.equal(keeper.atk, 3);
}

// 天穹仪 makes every other Orbit card pulse on arrival.
{
  const g = create();
  const watch = deploy(g, 'orbitwatch');
  const foe = add(g, 'shell', 'board', 1); foe.hp = 5;
  g.turnEndsAt = 60;
  const armillary = add(g, 'armillary', 'hand');
  assert(g.play(0, armillary.id));
  const next = watch.orbitAt;
  advance(g, armillary.readyAt);
  assert(foe.hp <= 4, 'armillary arrival pulse');
}

// 停摆星盘, 失相, 逆行彗芒.
{
  const g = create();
  const foe = add(g, 'spark', 'board', 1);
  deploy(g, 'stalledastrolabe');
  pick(g, 'orbitAstrolabe', foe);
  assert.equal(g.attackInterval(foe), g.c.attackCooldown + 2);
  const d = add(g, 'dephase', 'hand');
  foe.charges = 0; foe.rechargeAt = g.now + 3;
  assert(g.play(0, d.id));
  pick(g, 'orbitDephase', foe);
  near(foe.rechargeAt, g.now + 5, 'dephase recharge');
  const wall = add(g, 'shell', 'board', 1); wall.hp = 5;
  deploy(g, 'retrogradecomet');
  pick(g, 'orbitComet', wall);
  assert.equal(wall.hp, 2);
}

// 逆行彗芒② shortens the next orbit when a pulse happens on the enemy turn.
{
  const g = create();
  const watch = deploy(g, 'orbitwatch');
  const comet = add(g, 'retrogradecomet', 'grave');
  g.endTurn();
  const at = watch.orbitAt;
  advance(g, at + .05);
  assert.equal(g.locate(comet.id), null, 'comet banished');
  near(watch.orbitAt, at + 6 - 2, 'next orbit shortened');
}

// 轨道潮汐 trims the enemy turn, at most three times.
{
  const g = create();
  const tide = deploy(g, 'orbitaltide');
  tide.durationEndsAt = 999;
  const app = deploy(g, 'orbitapprentice');
  const watch = deploy(g, 'orbitwatch');
  g.endTurn();
  const end = g.turnEndsAt;
  advance(g, g.now + 25);
  near(end - g.turnEndsAt, 3, 'tide capped at 3s');
}

// 观星塔 brings a monster's first pulse 2s earlier.
{
  const g = create();
  deploy(g, 'observatory');
  const watch = deploy(g, 'orbitwatch');
  near(watch.orbitAt, g.now + 4, 'first pulse earlier');
}

// 锚定星图 keeps the phase after an enemy return.
{
  const g = create();
  const watch = deploy(g, 'orbitwatch');
  deploy(g, 'fixedchart');
  pick(g, 'orbitChart', watch);
  const left = watch.orbitAt - g.now;
  g.endTurn();
  assert(g.bounce(watch));
  g.endTurn();
  const back = g.p[0].hand.find(x => x.id === watch.id);
  assert(g.play(0, back.id));
  advance(g, back.readyAt);
  near(watch.orbitAt - g.now, left, 'phase kept');
}

// 断轨 slows enemy timed draws to 15s for their next turn only.
{
  const g = create();
  // The enemy draw clock is frozen on our turn, so it only moves by Derail's +5s.
  g.p[1].nextDraw = 10;
  deploy(g, 'derail');
  near(g.p[1].nextDraw - 3, 15, 'derail +5s');
  const before = g.p[1].nextDraw;
  deploy(g, 'derail');
  near(g.p[1].nextDraw - 3, before, 'once per battle');
  g.endTurn();
  near(g.p[1].nextDraw - g.now, 15, 'enemy needs 15s of action time for the next draw');
  g.endTurn();
  g.endTurn();
  assert.equal(g.orbitDerail[1], null, 'window closed after the enemy turn');
}

// 坠星 counts pulses since the start of the previous own turn, with no cap.
{
  const g = create();
  for (let i = 0; i < 4; i++) add(g, 'orbitwatch').orbitAt = 1;
  for (const u of g.p[0].board.filter(Boolean)) u.orbitAt = 1;
  g.turnEndsAt = 100;
  advance(g, 61.05); // 4 cards × 11 pulses (1, 7, ..., 61)
  const hp = g.p[1].hp = 99;
  g.p[1].maxHp = 99;
  deploy(g, 'fallingstar');
  const pulses = g.orbitLedger[g.turn][0];
  assert(pulses > 8, 'more than the old cap: ' + pulses);
  assert.equal(g.p[1].hp, 99 - pulses);
}

// Enemy AI plays and resolves Star Orbit cards without errors.
{
  for (let seed = 1; seed <= 12; seed++) {
    const g = new Game({ bot: true, aiVsAi: true, seed, deckTypes: ['custom', 'custom'] });
    for (const [o, keys] of [[0, KEYS], [1, ['orbitwatch', 'orbitapprentice', 'longcyclecolossus', 'conjunctionofficer', 'offsetbeacon', 'companionstar', 'fallingstar', 'eccentricring', 'retrogradecomet', 'orbitaltide']]]) {
      const p = g.p[o];
      p.hand = []; p.deck = [];
      for (let i = 0; i < 30; i++) p.deck.push(g.card(o, keys[i % keys.length]));
      for (let i = 0; i < 6; i++) g.draw(o);
    }
    g.running = true;
    g.autoRoundPause = false;
    for (let i = 0; i < 6000 && !g.ended; i++) g.tick(.05);
    const played = g.history.filter(h => /入场「(测轨学徒|轨钟守望|长周期巨像|合轨星官|坠星|偏心环)」/.test(h.text)).length;
    const pulses = g.history.filter(h => /巡轨/.test(h.text)).length;
    assert(played > 0, 'AI played orbit cards, seed ' + seed);
    assert(pulses > 0, 'pulses happened, seed ' + seed);
  }
}

console.log('orbit cards ok');
