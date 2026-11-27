function installOrbitCards(Game, cards, english, deckCounts) {
 'use strict';
 // 星轨 · Star Orbit. 轨期 timers count effective game time in both players' turns.
 // 巡轨 resolves immediately (no response delay) and always targets automatically.
 const p = Game.prototype;
 const tr = (zh, en) => english ? en : zh;
 const FACTION = 'orbit';
 const EPS = 1e-8;
 const remind = n => tr('轨期' + n + '（登场后每' + n + '秒巡轨一次，双方回合都计时）。', 'Orbit ' + n + ' (pulses every ' + n + 's after arrival, on both turns). ');
 const specs = {
  orbitapprentice: ['测轨学徒', 'Orbit Apprentice', 4, [1, 3], 6,
   '①巡轨时，若为己方回合，使己方剩余部署时间最长的一张牌剩余部署时间减少1秒；若为敌方回合，此牌获得1点护盾。',
   '① On pulse: on your turn, your deploying card with the most time left loses 1s; on the enemy turn, this gains 1 shield.'],
  orbitwatch: ['轨钟守望', 'Orbit Clockwatch', 6, [2, 5], 6,
   '①巡轨时，对当前生命最低的一只敌方已登场怪物造成1点伤害。',
   '① On pulse: deal 1 damage to the deployed enemy monster with the lowest current HP.'],
  offsetbeacon: ['时差信标', 'Offset Beacon', 5, [2, 3], 7,
   '①登场时可发动，选择另一张己方轨期牌，使其下次巡轨与此牌下次巡轨同时发生。②巡轨时，己方角色回复1点生命。',
   '① On arrival, you may choose another friendly Orbit card; its next pulse happens together with this card’s next pulse. ② On pulse: your hero recovers 1 HP.'],
  conjunctionofficer: ['合轨星官', 'Conjunction Officer', 9, [3, 5], 0,
   '①此牌登场后，每回合第一次发生己方合轨（两张己方轨期牌的巡轨间隔不超过1秒）时，抽一张牌，并对敌方角色造成1点伤害。',
   '① After this arrives, the first time each turn two friendly Orbit cards pulse within 1s of each other (a conjunction), draw a card and deal 1 damage to the enemy hero.'],
  longcyclecolossus: ['长周期巨像', 'Long-Cycle Colossus', 14, [5, 7], 10,
   '①巡轨时，对所有敌方已登场怪物各造成1点伤害。',
   '① On pulse: deal 1 damage to each deployed enemy monster.'],
  orbitscribe: ['轨迹抄手', 'Orbit Scribe', 4, [1, 3], 0,
   '①登场时可发动，从牌组将一张星轨魔法加入手牌。此牌名的①效果每回合一次。',
   '① On arrival, you may add a Star Orbit spell from your deck to hand. Once per turn per name.'],
  companionstar: ['伴星', 'Companion Star', 3, [1, 2], 0,
   '①登场时可发动，选择一张己方轨期牌，此牌的轨期与下次巡轨时点和它相同；此牌巡轨没有效果。②此牌离场时，①选择的牌立即巡轨一次。',
   '① On arrival, you may choose a friendly Orbit card. This copies its orbit and next pulse time; this card’s pulses have no effect. ② When this leaves the field, the chosen card pulses at once.'],
  perihelionsentry: ['近日点哨兵', 'Perihelion Sentry', 7, [2, 6], 8,
   '①巡轨时，若为敌方回合，且有敌方攻击预告以己方角色为目标，使其中最早宣告的一次攻击目标变为此牌。',
   '① On pulse during the enemy turn, if an enemy attack is winding up against your hero, the earliest such attack targets this instead.'],
  ephemeriskeeper: ['星历编纂官', 'Ephemeris Keeper', 10, [3, 6], 0,
   '①此牌登场后，己方每有一次巡轨，此牌获得1星位，最多4个；每个星位使此牌攻击增加1。②己方回合一次，可移除3个星位，使一张己方部署中的牌剩余部署时间减少3秒。此牌离场时清空星位。',
   '① After this arrives, each friendly pulse gives this 1 star (max 4); each star gives +1 ATK. ② Once on your turn, remove 3 stars: a friendly deploying card loses 3s. Stars clear when this leaves the field.'],
  armillary: ['天穹仪', 'Armillary Sphere', 18, [4, 8], 12,
   '①登场时，己方所有其他轨期牌立即巡轨一次。②巡轨时，使剩余部署时间最短的一只敌方部署中怪物剩余部署时间增加3秒。',
   '① On arrival, every other friendly Orbit card pulses at once. ② On pulse: the deploying enemy monster with the least time left gains 3s.'],
  eccentricring: ['偏心环', 'Eccentric Ring', 2, null, 0,
   '①倒计时结束时可发动，选择一张己方轨期牌，使其立即巡轨，并从此时重新计算轨期。此牌名的①效果每回合一次。',
   '① On completion, you may choose a friendly Orbit card. It pulses at once and its orbit restarts from now. Once per turn per name.'],
  stalledastrolabe: ['停摆星盘', 'Stalled Astrolabe', 3, null, 0,
   '①倒计时结束时，选择一只敌方已登场怪物，其攻击间隔增加2秒，直到离场或重新部署。同一目标不能叠加。',
   '① On completion, choose a deployed enemy monster. Its attack interval is 2s longer until it leaves the field or is redeployed. Does not stack.'],
  derail: ['断轨', 'Derail', 3, null, 0,
   '①倒计时结束时，直到敌方下个行动回合结束，敌方定时补牌所需的行动时间从10秒变为15秒。此牌名的①效果每场战斗一次。',
   '① On completion, until the end of the enemy’s next turn, their timed draws need 15s of action time instead of 10s. Once per battle per name.'],
  retrogradecomet: ['逆行彗芒', 'Retrograde Comet', 5, null, 0,
   '①倒计时结束时，选择一只敌方怪物：已登场则造成3点伤害；部署中则使其剩余部署时间增加2秒。②此牌在墓地时，己方轨期牌在敌方回合巡轨后，将此牌除外，使该牌下一次轨期减少2秒。',
   '① On completion, choose an enemy monster: if deployed, deal 3 damage; if deploying, it gains 2s. ② While this is in your graveyard, after a friendly Orbit card pulses on the enemy turn, banish this; that card’s next orbit is 2s shorter.'],
  observatory: ['观星塔', 'Observatory', 8, 18, 6,
   '轨期6，从此牌完成部署后开始计时。①巡轨时，查看己方牌组顶1张；若不是星轨牌，将其置于牌组底。②留场期间，己方轨期怪物登场时，使其首次巡轨提前2秒。',
   'Orbit 6, counted from when this finishes deploying. ① On pulse: look at the top card of your deck; if it is not a Star Orbit card, put it on the bottom. ② While in play, friendly Orbit monsters make their first pulse 2s earlier.'],
  aphelion: ['远日点', 'Aphelion', 4, null, 0,
   '①倒计时结束时可发动，选择一张己方轨期牌，其下次巡轨推迟4秒，该次巡轨效果结算两次。',
   '① On completion, you may choose a friendly Orbit card. Its next pulse is 4s later and resolves its effect twice.'],
  dephase: ['失相', 'Dephase', 2, null, 0,
   '①入场时，选择一只敌方已登场怪物：若其在攻击冷却中，冷却增加2秒；若其有攻击预告，预告增加1秒。此牌名的①效果每回合一次。',
   '① When played, choose a deployed enemy monster: if its attack is recharging, add 2s; if it is winding up an attack, add 1s. Once per turn per name.'],
  orbitaltide: ['轨道潮汐', 'Orbital Tide', 6, 20, 0,
   '①留场期间，己方轨期牌在敌方回合巡轨时，敌方当前回合剩余时间减少1秒，每个敌方回合最多3次。',
   '① While in play, when a friendly Orbit card pulses on the enemy turn, the enemy’s current turn loses 1s, up to 3 times per enemy turn.'],
  fixedchart: ['锚定星图', 'Fixed Star Chart', 3, null, 0,
   '①倒计时结束时，选择一只己方轨期怪物。本场战斗中，它下一次因敌方效果回手或重新部署时，再次登场后保留原相位。',
   '① On completion, choose a friendly Orbit monster. This battle, the next time an enemy effect returns or redeploys it, it keeps its pulse phase when it arrives again.'],
  fallingstar: ['坠星', 'Falling Star', 10, null, 0,
   '①倒计时结束时，对敌方角色造成X点伤害，X为从上一个己方回合开始到现在，己方巡轨的次数。',
   '① On completion, deal X damage to the enemy hero, where X is the number of friendly pulses since the start of your previous turn.']
 };
 const lore = {
  orbitapprentice: '先学会等，再学会算。',
  orbitwatch: '钟不催人，只在该响的时候响。',
  offsetbeacon: '两束光走了不同的路，却约在同一刻抵达。',
  conjunctionofficer: '她只记录重合的那一瞬。',
  longcyclecolossus: '它转得很慢，所以每一次都不会落空。',
  orbitscribe: '轨迹写下来，才能被下一个人接住。',
  companionstar: '它没有自己的光，只陪着另一颗走。',
  perihelionsentry: '离得最近的时候，也是挡得最准的时候。',
  ephemeriskeeper: '每一次经过，都记成一个刻度。',
  armillary: '所有的环同时转动时，天穹才算对准。',
  eccentricring: '偏一点，就能提前抵达。',
  stalledastrolabe: '指针停住，时间并没有停。',
  derail: '把对方的下一步，推远半拍。',
  retrogradecomet: '逆着走的光，会把路程还给同伴。',
  observatory: '塔顶的人不看今晚，只看下一轮。',
  aphelion: '走得最远的那次，带回的也最多。',
  dephase: '错开一拍，对方的刀就落在空处。',
  orbitaltide: '潮水不急，只是一点点收走对岸。',
  fixedchart: '图钉钉住的不是星，是你和星之间的约定。',
  fallingstar: '每一圈都记着账，最后一次结清。'
 };
 for (const [key, [zh, en, deploy, shape, orbit, cn, eng]] of Object.entries(specs)) {
  const name = tr(zh, en), unit = Array.isArray(shape), persistent = typeof shape === 'number';
  const head = orbit && key !== 'observatory' ? remind(orbit) : '';
  const lead = persistent ? tr('持续魔法，持续' + shape + '秒。', 'Persistent spell, ' + shape + 's. ') : '';
  cards[key] = {
   name, short: name, faction: FACTION, deploy, lore: lore[key],
   text: lead + head + tr(cn, eng),
   kind: unit ? 'unit' : 'spell',
   ...(orbit ? { orbit } : {}),
   ...(unit ? { atk: shape[0], hp: shape[1] } : { spellType: persistent ? 'persistent' : 'instant', ...(persistent ? { duration: shape } : {}) })
  };
  deckCounts[key] = 0;
 }
 const KEYS = Object.keys(specs);
 const INSTANT = new Set(['eccentricring', 'stalledastrolabe', 'derail', 'retrogradecomet', 'aphelion', 'dephase', 'fixedchart', 'fallingstar']);
 // Pulse value used by the AI when it has to pick which Orbit card to accelerate or double.
 const PULSE_VALUE = { longcyclecolossus: 9, orbitwatch: 7, armillary: 6, perihelionsentry: 4, orbitapprentice: 4, offsetbeacon: 3, observatory: 2, companionstar: 1 };

 const board = (g, o) => g.p[o].board;
 const onBoard = (g, u) => !!u && g.locate(u.id)?.zone === 'board';
 const period = (g, u) => u?.orbitPeriod ?? g.c.cards[u?.key]?.orbit ?? 0;
 const hasOrbit = (g, u) => period(g, u) > 0;
 const live = (g, u) => onBoard(g, u) && u.state === 'ready' && (u.kind !== 'unit' || u.hp > 0);
 const orbiting = (g, o) => board(g, o).filter(u => u && live(g, u) && hasOrbit(g, u) && Number.isFinite(u.orbitAt));
 const deployedUnits = (g, o) => board(g, o).filter(u => g.isDeployedMonster(u) && onBoard(g, u));
 const deploying = (g, o) => board(g, o).filter(u => u?.state === 'deploying');
 const isOrbitCard = key => cards[key]?.faction === FACTION;
 const enemyTurn = (g, o) => g.active !== o;
 const label = (g, u) => {
  const d = g.c.cards[u.key];
  const next = Number.isFinite(u.orbitAt) ? ' · ' + tr('巡轨 ', 'pulse ') + Math.max(0, u.orbitAt - g.now).toFixed(1) + 's' : '';
  const time = u.state === 'deploying' ? ' · ' + tr('部署 ', 'deploying ') + Math.max(0, u.readyAt - g.now).toFixed(1) + 's' : '';
  return d.short + ' #' + u.id + next + time;
 };
 const opts = (g, list) => list.map(u => ({ value: u.id, label: label(g, u) }));
 const ledger = (g, o) => {
  g.orbitLedger ??= {};
  return (g.orbitLedger[g.turn] ??= [0, 0]);
 };

 // ---------- Pulses ----------
 function startOrbit(g, u) {
  const n = period(g, u);
  if (!n) return;
  let at = g.now + n;
  if (Number.isFinite(u.orbitSaved)) { at = g.now + u.orbitSaved; delete u.orbitSaved; }
  else if (u.kind === 'unit') {
   const towers = board(g, u.owner).filter(x => x?.key === 'observatory' && live(g, x)).length;
   at = Math.max(g.now + .05, at - 2 * towers);
  }
  u.orbitAt = +at.toFixed(6);
  delete u.orbitDouble;
 }
 function stopOrbit(u) {
  delete u.orbitAt; delete u.orbitDouble; delete u.orbitStall;
 }
 function conjunction(g, u, at) {
  const o = u.owner;
  g.orbitRecent ??= [[], []];
  const recent = g.orbitRecent[o] = g.orbitRecent[o].filter(x => at - x.at <= 1 + EPS && x.at <= at + EPS);
  const hit = recent.some(x => x.id !== u.id && Math.abs(at - x.at) <= 1 + EPS);
  recent.push({ id: u.id, at });
  if (!hit) return;
  g.log(g.p[o].name + tr('合轨', ' conjunction'));
  for (const officer of deployedUnits(g, o).filter(x => x.key === 'conjunctionofficer')) {
   if (officer.orbitConjTurn === g.turn) continue;
   officer.orbitConjTurn = g.turn;
   g.draw(o);
   g.damage(g.p[1 - o], 1);
  }
 }
 function pulseEffect(g, u) {
  const o = u.owner, foe = 1 - o;
  switch (u.key) {
   case 'orbitapprentice':
    if (!enemyTurn(g, o)) {
     const t = deploying(g, o).sort((a, b) => b.readyAt - a.readyAt || a.id - b.id)[0];
     if (t) t.readyAt = Math.max(g.now, t.readyAt - 1);
    } else {
     u.shield = (u.shieldTurn === g.turn ? u.shield || 0 : 0) + 1;
     u.shieldTurn = g.turn;
    }
    break;
   case 'orbitwatch': {
    const t = deployedUnits(g, foe).sort((a, b) => a.hp - b.hp || b.atk - a.atk || a.id - b.id)[0];
    if (t) g.damage(t, 1);
    break;
   }
   case 'offsetbeacon':
    g.p[o].hp = Math.min(g.p[o].maxHp, g.p[o].hp + 1);
    break;
   case 'longcyclecolossus':
    for (const t of deployedUnits(g, foe)) g.damage(t, 1);
    break;
   case 'perihelionsentry': {
    if (!enemyTurn(g, o) || !g.isDeployedMonster(u)) break;
    const a = g.events.filter(e => e.owner === foe && e.target.owner === o && e.target.id === 'hero').sort((x, y) => x.id - y.id)[0];
    if (a) { a.target = g.ref(o, u); g.log(tr('近日点哨兵接下攻击', 'Perihelion Sentry intercepts the attack')); }
    break;
   }
   case 'armillary': {
    const t = deploying(g, foe).filter(x => x.kind === 'unit').sort((a, b) => a.readyAt - b.readyAt || a.id - b.id)[0];
    if (t) t.readyAt += 3;
    break;
   }
   case 'observatory': {
    const deck = g.p[o].deck;
    if (deck.length > 1 && !isOrbitCard(deck[0].key)) deck.push(deck.shift());
    break;
   }
  }
 }
 function pulse(g, u, at) {
  const o = u.owner;
  const times = u.orbitDouble ? 2 : 1;
  delete u.orbitDouble;
  g.log(g.p[o].name + '「' + g.c.cards[u.key].short + '」' + tr('巡轨', ' pulses') + (times > 1 ? ' ×2' : ''));
  if (u.key !== 'companionstar') for (let i = 0; i < times; i++) pulseEffect(g, u);
  ledger(g, o)[o]++;
  conjunction(g, u, at);
  for (const keeper of deployedUnits(g, o).filter(x => x.key === 'ephemeriskeeper')) {
   if ((keeper.orbitStars || 0) >= 4) continue;
   keeper.orbitStars = (keeper.orbitStars || 0) + 1;
   keeper.atk += 1;
  }
  if (enemyTurn(g, o)) {
   const comet = g.p[o].grave.find(x => x.key === 'retrogradecomet');
   if (comet && live(g, u) && Number.isFinite(u.orbitAt)) {
    g.banish(comet);
    u.orbitAt = Math.max(g.now + .05, u.orbitAt - 2);
    g.log(tr('逆行彗芒：下一次轨期减少2秒', 'Retrograde Comet: next orbit 2s shorter'));
   }
   for (const tide of board(g, o).filter(x => x?.key === 'orbitaltide' && live(g, x))) {
    if (tide.orbitTideTurn !== g.turn) { tide.orbitTideTurn = g.turn; tide.orbitTideCount = 0; }
    if (tide.orbitTideCount >= 3) continue;
    tide.orbitTideCount++;
    g.turnEndsAt = Math.max(g.now, g.turnEndsAt - 1);
   }
  }
 }
 // Immediate pulses (偏心环, 天穹仪, 伴星②) never move the regular cycle unless the card says so.
 function pulseNow(g, u) {
  if (!live(g, u) || !hasOrbit(g, u)) return false;
  pulse(g, u, g.now);
  return true;
 }
 function runOrbits(g) {
  if (g.orbitBusy || g.ended || g.confirmingTriggers) return false;
  g.orbitBusy = true;
  let fired = false;
  try {
   for (let guard = 0; guard < 200 && !g.ended; guard++) {
    const queued = (g.orbitQueue ||= []).shift();
    if (queued !== undefined) {
     const u = g.sourceOnField(queued);
     if (u && pulseNow(g, u)) fired = true;
     continue;
    }
    const due = [0, 1].flatMap(o => orbiting(g, o)).filter(u => u.orbitAt <= g.now + EPS)
     .sort((a, b) => a.orbitAt - b.orbitAt || Number(b.owner === g.active) - Number(a.owner === g.active) || a.id - b.id);
    const u = due[0];
    if (!u) break;
    const at = u.orbitAt;
    u.orbitAt = +(at + period(g, u)).toFixed(6);
    pulse(g, u, at);
    fired = true;
   }
  } finally { g.orbitBusy = false; }
  if (fired) { g.clean(); g.finish(false); }
  return fired;
 }

 // ---------- Who caused a return or redeploy (for 锚定星图) ----------
 function acting(g, owner, run) {
  const prev = g.orbitActor;
  g.orbitActor = owner;
  try { return run(); } finally { g.orbitActor = prev; }
 }
 const enemyCaused = (g, u) => (g.orbitActor ?? g.active) !== u.owner;
 const anchoredRemaining = (g, u) => u?.orbitAnchor && onBoard(g, u) && Number.isFinite(u.orbitAt) && enemyCaused(g, u)
  ? Math.max(.05, u.orbitAt - g.now) : null;

 // ---------- Choices ----------
 const CHOICES = {
  orbitBeacon: { optional: true, options: (g, c, u) => orbiting(g, u.owner).filter(x => x.id !== u.id && !(x.key === 'companionstar' && x.orbitPartner === u.id)),
   apply: (g, c, u, t) => { if (Number.isFinite(u.orbitAt)) t.orbitAt = u.orbitAt; } },
  orbitScribe: { optional: true, options: (g, c, u) => g.p[u.owner].deck.filter(x => x.kind === 'spell' && isOrbitCard(x.key)),
   apply: (g, c, u, t) => g.search(u.owner, t.key, g.c.cards[u.key].short, t.id) },
  orbitCompanion: { optional: true, options: (g, c, u) => orbiting(g, u.owner).filter(x => x.id !== u.id),
   apply: (g, c, u, t) => { u.orbitPeriod = period(g, t); u.orbitAt = t.orbitAt; u.orbitPartner = t.id; } },
  orbitRing: { optional: true, options: (g, c, u) => orbiting(g, u.owner),
   apply: (g, c, u, t) => { g.spend(u, 1, 'name'); pulseNow(g, t); if (live(g, t)) t.orbitAt = +(g.now + period(g, t)).toFixed(6); } },
  orbitAstrolabe: { options: (g, c, u) => deployedUnits(g, 1 - u.owner).filter(x => !x.orbitStall),
   apply: (g, c, u, t) => {
    t.orbitStall = true;
    if (Number.isFinite(t.rechargeAt) && t.rechargeAt > g.now) t.rechargeAt += 2;
   } },
  orbitComet: { options: (g, c, u) => board(g, 1 - u.owner).filter(x => x?.kind === 'unit' && (g.isDeployedMonster(x) || x.state === 'deploying')),
   apply: (g, c, u, t) => { if (t.state === 'deploying') t.readyAt += 2; else g.damage(t, 3); } },
  orbitAphelion: { optional: true, options: (g, c, u) => orbiting(g, u.owner),
   apply: (g, c, u, t) => { t.orbitAt += 4; t.orbitDouble = true; } },
  orbitDephase: { options: (g, c, u) => deployedUnits(g, 1 - u.owner),
   apply: (g, c, u, t) => {
    if (t.charges === 0 && Number.isFinite(t.rechargeAt) && t.rechargeAt > g.now) t.rechargeAt += 2;
    for (const e of g.events.filter(e => e.source.id === t.id && e.source.owner === t.owner)) e.at += 1;
   } },
  orbitChart: { options: (g, c, u) => deployedUnits(g, u.owner).filter(x => hasOrbit(g, x)),
   apply: (g, c, u, t) => { t.orbitAnchor = true; } }
 };
 const isOrbitChoice = c => !!(c && CHOICES[c.code] && c.data?.orbit);
 const sourceOf = (g, c) => g.locate(c.sourceId)?.u || (g.p[c.owner].resolvingSpells || []).find(x => x.id === c.sourceId);
 function sourceValid(g, c, u) {
  if (!u) return false;
  if (c.code === 'orbitDephase') return onBoard(g, u);
  if (INSTANT.has(u.key)) return u.state === 'resolving';
  return live(g, u);
 }
 function orbitOptions(g, c) {
  const u = sourceOf(g, c);
  if (!sourceValid(g, c, u)) return [];
  return opts(g, CHOICES[c.code].options(g, c, u));
 }
 function offer(g, u, code) {
  const c = g.offer(u, code);
  c.data = { orbit: true, ...(CHOICES[code].optional ? {} : { required: true }) };
  if (!orbitOptions(g, c).length) { g.choices = g.choices.filter(x => x !== c); return null; }
  return c;
 }
 const findTarget = (g, c, u, value) => CHOICES[c.code].options(g, c, u).find(x => x.id === value);
 function finishSource(g, u) {
  if (u && INSTANT.has(u.key) && u.state === 'resolving') g.sendGrave(u);
 }

 // AI and fallback picks for each choice.
 function aiPick(g, c, u) {
  const list = CHOICES[c.code].options(g, c, u);
  if (!list.length) return null;
  const o = u.owner;
  const best = score => [...list].sort((a, b) => score(b) - score(a) || a.id - b.id)[0];
  switch (c.code) {
   case 'orbitBeacon': case 'orbitCompanion': case 'orbitAphelion':
    return best(x => PULSE_VALUE[x.key] || 1);
   case 'orbitRing': return best(x => (PULSE_VALUE[x.key] || 1) + Math.min(6, x.orbitAt - g.now));
   case 'orbitScribe': {
    const count = (g.orbitLedger?.[g.turn]?.[o] || 0) + (g.orbitLedger?.[g.turn - 1]?.[o] || 0);
    const want = { fallingstar: count >= 4 ? 9 : 3, eccentricring: 6, orbitaltide: 5, aphelion: 4, dephase: 4, retrogradecomet: 5, stalledastrolabe: 4, observatory: 3, fixedchart: 2, derail: 3 };
    return best(x => want[x.key] || 1);
   }
   case 'orbitAstrolabe': case 'orbitDephase':
    return best(x => x.atk * 2 + (g.events.some(e => e.source.id === x.id) ? 4 : 0));
   case 'orbitComet':
    return best(x => g.isDeployedMonster(x) ? (x.hp <= 3 ? 10 + x.atk : x.atk) : 5 - Math.max(0, x.readyAt - g.now) * .2);
   case 'orbitChart': return best(x => period(g, x) + (PULSE_VALUE[x.key] || 0));
  }
  return list[0];
 }

 const baseChoiceOptions = p.choiceOptions;
 p.choiceOptions = function (c) {
  if (isOrbitChoice(c)) return orbitOptions(this, c);
  return baseChoiceOptions.call(this, c);
 };
 const baseChoose = p.choose;
 p.choose = function (o, id, value) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (!isOrbitChoice(c)) return acting(this, o, () => baseChoose.call(this, o, id, value));
  if (!this.running || this.ended) return false;
  const u = sourceOf(this, c);
  if (!sourceValid(this, c, u)) return false;
  const t = findTarget(this, c, u, value);
  if (!t) return false;
  this.choices = this.choices.filter(x => x.id !== c.id);
  acting(this, o, () => CHOICES[c.code].apply(this, c, u, t));
  finishSource(this, u);
  this.drain();
  return true;
 };
 const baseSkip = p.skip;
 p.skip = function (o, id) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (!isOrbitChoice(c)) return baseSkip.call(this, o, id);
  this.choices = this.choices.filter(x => x.id !== c.id);
  const u = sourceOf(this, c);
  if (sourceValid(this, c, u) && !CHOICES[c.code].optional) {
   const t = aiPick(this, c, u);
   if (t) acting(this, o, () => CHOICES[c.code].apply(this, c, u, t));
  }
  finishSource(this, u);
  this.drain();
  return true;
 };

 // ---------- Arrival, resolution and leaving ----------
 const baseResolve = p.resolve;
 p.resolve = function (u) {
  if (!u || u.durationTick || !specs[u.key]) return baseResolve.call(this, u);
  const o = u.owner;
  if (INSTANT.has(u.key) && u.state === 'deploying') {
   if (this.locate(u.id)?.zone === 'coveredSpells') {
    this.detach(u);
    (this.p[o].resolvingSpells ??= []).push(u);
   }
   u.state = 'resolving';
   let pending = null;
   switch (u.key) {
    case 'eccentricring': if (this.canUse(u, 1, 'name')) pending = offer(this, u, 'orbitRing'); break;
    case 'stalledastrolabe': pending = offer(this, u, 'orbitAstrolabe'); break;
    case 'retrogradecomet': pending = offer(this, u, 'orbitComet'); break;
    case 'aphelion': pending = offer(this, u, 'orbitAphelion'); break;
    case 'fixedchart': pending = offer(this, u, 'orbitChart'); break;
    case 'derail': {
     this.orbitDerailUsed ??= [false, false];
     if (!this.orbitDerailUsed[o]) {
      this.orbitDerailUsed[o] = true;
      const foe = 1 - o;
      (this.orbitDerail ??= [null, null])[foe] = { until: this.turn + (this.active === o ? 1 : 2), extra: true };
      this.p[foe].nextDraw += 5;
      this.log(tr('断轨：敌方定时补牌放慢到15秒', 'Derail: enemy timed draws slow to 15s'));
     }
     break;
    }
    case 'fallingstar': {
     const span = this.active === o ? 2 : 1;
     let x = 0;
     for (let t = this.turn - span; t <= this.turn; t++) x += this.orbitLedger?.[t]?.[o] || 0;
     this.log(tr('坠星：X = ', 'Falling Star: X = ') + x);
     if (x > 0) this.damage(this.p[1 - o], x);
     break;
    }
   }
   if (!pending) this.sendGrave(u);
   return;
  }
  const wasDeploying = u.state === 'deploying';
  const out = baseResolve.call(this, u);
  if (!wasDeploying || u.state !== 'ready' || !onBoard(this, u)) return out;
  u.orbitStars = 0;
  startOrbit(this, u);
  if (u.kind === 'unit') {
   if (u.key === 'offsetbeacon') offer(this, u, 'orbitBeacon');
   if (u.key === 'companionstar') offer(this, u, 'orbitCompanion');
   if (u.key === 'orbitscribe' && this.canUse(u, 1, 'name')) {
    if (offer(this, u, 'orbitScribe')) this.spend(u, 1, 'name');
   }
   if (u.key === 'armillary') {
    for (const other of orbiting(this, o).filter(x => x.id !== u.id)) (this.orbitQueue ||= []).push(other.id);
   }
  }
  return out;
 };

 const baseDetach = p.detach;
 p.detach = function (u, ...args) {
  const wasBoard = onBoard(this, u);
  const out = baseDetach.call(this, u, ...args);
  if (wasBoard) {
   if (u.key === 'companionstar' && u.orbitPartner != null) (this.orbitQueue ||= []).push(u.orbitPartner);
   stopOrbit(u);
   delete u.orbitPartner; delete u.orbitPeriod; delete u.orbitConjTurn;
   if (u.orbitStars) { u.atk = Math.max(0, u.atk - u.orbitStars); u.orbitStars = 0; }
  }
  return out;
 };
 const baseBounce = p.bounce;
 p.bounce = function (u, ...args) {
  const keep = anchoredRemaining(this, u);
  const out = baseBounce.call(this, u, ...args);
  if (out && keep != null) { u.orbitSaved = keep; u.orbitAnchor = false; }
  return out;
 };
 const baseRedeploy = p.redeploy;
 if (baseRedeploy) p.redeploy = function (u, ...args) {
  const keep = anchoredRemaining(this, u);
  const out = baseRedeploy.call(this, u, ...args);
  if (out) {
   stopOrbit(u);
   if (keep != null) { u.orbitSaved = keep; u.orbitAnchor = false; }
  }
  return out;
 };

 const basePlay = p.play;
 p.play = function (o, id, ...args) {
  const out = acting(this, o, () => basePlay.call(this, o, id, ...args));
  if (out) {
   const u = this.p[o].board.find(x => x?.id === id);
   if (u?.key === 'dephase' && this.canUse(u, 1, 'name') && offer(this, u, 'orbitDephase')) this.spend(u, 1, 'name');
  }
  return out;
 };
 const baseResolveEffect = p.resolveEffect;
 p.resolveEffect = function (e) { return acting(this, e?.owner, () => baseResolveEffect.call(this, e)); };

 const baseAttackInterval = p.attackInterval;
 p.attackInterval = function (u) {
  const base = baseAttackInterval ? baseAttackInterval.call(this, u) : this.c.attackCooldown;
  return base + (u?.orbitStall ? 2 : 0);
 };

 const baseDrain = p.drain;
 p.drain = function (...args) {
  const out = baseDrain.apply(this, args);
  for (let i = 0; i < 20 && runOrbits(this); i++) baseDrain.apply(this, args);
  return out;
 };
 const baseClean = p.clean;
 p.clean = function (...args) {
  const out = baseClean.apply(this, args);
  if (this.orbitCleaning) return out;
  this.orbitCleaning = true;
  try {
   // A resolving Star Orbit spell whose choice expired or was cleared at turn end resolves on its default target.
   for (const pl of this.p) for (const u of [...pl.board.filter(Boolean), ...(pl.resolvingSpells || [])]) {
    if (!INSTANT.has(u.key) || u.state !== 'resolving' || this.choices.some(c => c.sourceId === u.id)) continue;
    const code = { stalledastrolabe: 'orbitAstrolabe', retrogradecomet: 'orbitComet', fixedchart: 'orbitChart' }[u.key];
    if (code) {
     const c = { code, owner: u.owner, sourceId: u.id, data: { orbit: true } };
     const t = aiPick(this, c, u);
     if (t) acting(this, u.owner, () => CHOICES[code].apply(this, c, u, t));
    }
    this.sendGrave(u);
   }
  } finally { this.orbitCleaning = false; }
  if ((this.orbitQueue || []).length && !this.orbitBusy) runOrbits(this);
  return out;
 };

 const baseDrawScheduled = p.drawSelectedScheduled;
 if (baseDrawScheduled) p.drawSelectedScheduled = function (o, ...args) {
  const out = baseDrawScheduled.call(this, o, ...args);
  const slow = this.orbitDerail?.[o];
  if (slow && this.turn <= slow.until) this.p[o].nextDraw += 5;
  return out;
 };
 const baseEndTurn = p.endTurn;
 p.endTurn = function (...args) {
  for (const o of [0, 1]) {
   const slow = this.orbitDerail?.[o];
   if (slow && this.turn >= slow.until) {
    // Restore the normal interval for the draw that was already pushed back.
    if (slow.extra) this.p[o].nextDraw = Math.max(this.now, this.p[o].nextDraw - 5);
    this.orbitDerail[o] = null;
   }
  }
  const out = baseEndTurn.apply(this, args);
  if (this.orbitLedger) for (const t of Object.keys(this.orbitLedger)) if (+t < this.turn - 3) delete this.orbitLedger[t];
  return out;
 };

 // ---------- Abilities: 星历编纂官② ----------
 const baseCanAbility = p.canAbility;
 p.canAbility = function (u, n) {
  if (u?.key === 'ephemeriskeeper' && n === 2) {
   return u.owner === this.active && this.running && this.isDeployedMonster(u) && onBoard(this, u) && (u.orbitStars || 0) >= 3 &&
    u.orbitAbilityTurn !== this.turn && deploying(this, u.owner).some(x => x.readyAt > this.now + EPS);
  }
  return baseCanAbility.call(this, u, n);
 };
 const baseAbilityTargets = p.abilityTargets;
 p.abilityTargets = function (u, n) {
  if (u?.key === 'ephemeriskeeper' && n === 2) return deploying(this, u.owner).filter(x => x.readyAt > this.now + EPS);
  return baseAbilityTargets.call(this, u, n);
 };
 const baseUseAbility = p.useAbility;
 p.useAbility = function (o, id, n, targetId, ...rest) {
  const u = this.sourceOnField(id);
  if (u?.key === 'ephemeriskeeper' && n === 2) {
   if (u.owner !== o || !this.canAbility(u, 2)) return false;
   const t = this.abilityTargets(u, 2).find(x => x.id === targetId);
   if (!t) return false;
   u.orbitAbilityTurn = this.turn;
   u.orbitStars -= 3;
   u.atk = Math.max(0, u.atk - 3);
   t.readyAt = Math.max(this.now, t.readyAt - 3);
   this.drain();
   return true;
  }
  return acting(this, o, () => baseUseAbility.call(this, o, id, n, targetId, ...rest));
 };

 // ---------- AI ----------
 const baseAiPlan = p.aiPlan;
 p.aiPlan = function (o, key) {
  if (!specs[key]) return baseAiPlan.call(this, o, key);
  const d = this.c.cards[key], foe = 1 - o;
  const gap = this.turnEndsAt - this.now - d.deploy * this.c.deployScale;
  if (gap < 0 || !board(this, o).some(x => !x)) return { score: -100 };
  const mine = orbiting(this, o), enemies = deployedUnits(this, foe);
  if (d.kind === 'unit') {
   let score = 7 + d.atk * .6 + d.hp * .3 + (d.orbit ? 2 : 0);
   if (key === 'armillary') score += mine.length * 2;
   if (key === 'conjunctionofficer') score += mine.length >= 2 ? 3 : -2;
   if (key === 'ephemeriskeeper') score += mine.length;
   if (key === 'companionstar') score += mine.length ? 2 : -3;
   if (key === 'offsetbeacon') score += mine.length ? 1 : 0;
   if (key === 'orbitscribe') score += this.p[o].deck.some(x => x.kind === 'spell' && isOrbitCard(x.key)) ? 2 : -2;
   if (key === 'orbitwatch' || key === 'longcyclecolossus') score += Math.min(3, enemies.length);
   return { score };
  }
  switch (key) {
   case 'eccentricring': return { score: mine.length && this.canUse({ owner: o, key, id: 0 }, 1, 'name') ? 8 : -5 };
   case 'stalledastrolabe': return { score: enemies.some(x => !x.orbitStall) ? 5 + Math.max(...enemies.map(x => x.atk)) : -5 };
   case 'derail': return { score: this.orbitDerailUsed?.[o] ? -5 : 6 };
   case 'retrogradecomet': return { score: board(this, foe).some(x => x?.kind === 'unit') ? 8 : -5 };
   case 'observatory': return { score: 5 + Math.min(3, this.p[o].hand.filter(x => isOrbitCard(x.key) && cards[x.key].kind === 'unit').length) };
   case 'aphelion': return { score: mine.some(x => PULSE_VALUE[x.key] >= 4) ? 6 : -5 };
   case 'dephase': return { score: enemies.length && this.canUse({ owner: o, key, id: 0 }, 1, 'name') ? 6 : -5 };
   case 'orbitaltide': return { score: mine.length ? 7 : 2 };
   case 'fixedchart': return { score: mine.some(x => x.kind === 'unit') ? 4 : -5 };
   case 'fallingstar': {
    let x = 0;
    for (let t = this.turn - 2; t <= this.turn; t++) x += this.orbitLedger?.[t]?.[o] || 0;
    const coming = mine.reduce((n, u) => n + Math.floor(Math.max(0, d.deploy * this.c.deployScale - (u.orbitAt - this.now)) / period(this, u) + (u.orbitAt - this.now <= d.deploy * this.c.deployScale ? 1 : 0)), 0);
    const expected = x + coming;
    return { score: expected >= 3 ? 6 + Math.min(10, expected) : expected ? 2 : -3 };
   }
  }
  return { score: 4 };
 };

 const baseBot = p.bot;
 p.bot = function (o) {
  const runChoices = () => {
   if (!this.running || this.ended) return;
   for (let guard = 0; guard < 12; guard++) {
    const c = this.choices.find(x => isOrbitChoice(x) && x.owner === o);
    if (!c) break;
    const u = sourceOf(this, c);
    const t = sourceValid(this, c, u) ? aiPick(this, c, u) : null;
    if (!t || !this.choose(o, c.id, t.id)) this.skip(o, c.id);
   }
  };
  runChoices();
  const out = baseBot.call(this, o);
  runChoices();
  if (this.running && !this.ended && this.active === o) {
   for (const u of board(this, o).filter(x => x?.key === 'ephemeriskeeper' && this.canAbility(x, 2))) {
    const list = this.abilityTargets(u, 2);
    const risky = list.filter(x => x.readyAt > this.turnEndsAt - EPS);
    const t = (risky.length ? risky : list).sort((a, b) => b.readyAt - a.readyAt)[0];
    if (t && (risky.length || u.orbitStars >= 4)) this.useAbility(o, u.id, 2, t.id);
   }
  }
  return out;
 };
}
