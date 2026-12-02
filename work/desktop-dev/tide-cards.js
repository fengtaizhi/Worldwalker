function installTideCards(Game, cards, english, deckCounts) {
 'use strict';
 const p = Game.prototype;
 const tr = (zh, en) => english ? en : zh;
 const FACTION = 'tide';
 const EPS = 1e-8;
 const specs = {
  tidepicker: ['拾潮人', 'Tidepicker', 3, [1, 3],
   '①登场时，涨潮：抽一张；落潮：获得1点护盾。此牌名的①效果每回合一次。',
   '① On arrival, flow: draw a card; ebb: gain 1 shield. Once per turn per name.'],
  backtiderule: ['逆流尺', 'Backtide Rule', 2, null,
   '①结算时，涨潮：选择一张己方部署中的牌，其剩余部署−2秒；落潮：选择一只己方已登场怪物，获得2点护盾。此牌名的①效果每回合一次。',
   '① On completion, flow: choose a friendly deploying card; it loses 2s. Ebb: choose an enemy deploying card; it gains 2s. Once per turn per name.'],
  ebbwarden: ['落潮守望', 'Ebb Warden', 6, [2, 5],
   '①登场时，涨潮：使己方下一张从手牌部署的潮位牌部署−2秒，最低1秒；落潮：获得2点护盾。此牌名的①效果每回合一次。',
   '① On arrival, flow: your next Tide card deployed from hand costs 2s less (minimum 1s); ebb: gain 2 shields. Once per turn per name.'],
  flowcall: ['涨潮号', 'Flow Call', 4, null,
   '①结算时，涨潮：从牌组将一张潮位怪物加入手牌；落潮：抽一张。此牌名的①效果每回合一次。',
   '① On completion, flow: add a Tide monster from your deck to hand; ebb: draw a card. Once per turn per name.'],
  tidecut: ['潮线切口', 'Tide Cut', 4, null,
   '①结算时，选择一只敌方已登场怪物；涨潮：造成2点伤害；落潮：造成4点伤害。此牌名的①效果每回合一次。',
   '① On completion, choose a deployed enemy monster; flow: deal 2 damage; ebb: deal 4. Once per turn per name.'],
  doubletide: ['双潮', 'Double Tide', 5, 15,
   '持续魔法，持续15秒。①留场期间，己方回合一次，选择一张己方部署中的潮位牌；它本次结算视为另一种潮位。',
   'Persistent spell, 15s. ① Once on your turn while this is in play, choose a friendly deploying Tide card; its next resolution uses the other phase.'],
  ebbhaul: ['退潮搬运', 'Ebb Haul', 4, null,
   '①结算时，落潮：将一张己方墓地潮位牌加入手牌；涨潮：将一张己方除外潮位牌置于牌组底。此牌名的①效果每回合一次。',
   '① On completion, ebb: add a Tide card from your graveyard to hand; flow: put a banished Tide card on the bottom of your deck. Once per turn per name.'],
  tidemark: ['潮位标记', 'Tide Mark', 3, null,
   '①结算时，选择一只己方已登场怪物；本回合它下次攻击时，涨潮：攻击+2；落潮：攻击预告−0.5秒，最低0.5秒。此牌名的①效果每回合一次。',
   '① On completion, choose a deployed friendly monster. Its next attack this turn: flow: +2 ATK; ebb: −0.5s windup (minimum 0.5s). Once per turn per name.'],
  sunkentider: ['沉潮者', 'Sunken Tider', 7, [3, 6],
   '①登场时，落潮：对敌方角色造成2点伤害；涨潮：获得1点护盾。此牌名的①效果每回合一次。',
   '① On arrival, ebb: deal 2 damage to the enemy hero; flow: gain 1 shield. Once per turn per name.'],
  tidetable: ['潮汐表', 'Tide Table', 4, 12,
   '持续魔法，持续12秒。①留场期间，己方潮位牌判断潮位时，涨潮阈值改为剩余超过10秒。',
   'Persistent spell, 12s. ① While in play, your Tide cards treat more than 10s remaining as flow.'],
  tidewatch: ['观汐学徒', 'Tidewatch Apprentice', 3, [1, 3],
   '①登场时，涨潮：看牌组顶2张，选1张置顶，另1张置底；落潮：抽1张。此牌名的①效果每回合一次。',
   '① On arrival, flow: look at the top 2 cards, put one on top and the other on the bottom; ebb: draw a card. Once per turn per name.'],
  flowrule: ['涨潮尺', 'Flow Rule', 2, null,
   '①结算时，涨潮：选择一张手牌中的潮位怪物，其下一次部署−3秒；落潮：选择一只己方已登场潮位怪物，其攻击+1直到回合结束。此牌名的①效果每回合一次。',
   '① On completion, flow: choose a Tide monster in hand; its next deployment is 3s shorter; ebb: choose a deployed friendly Tide monster; it gains +1 ATK until end of turn. Once per turn per name.'],
  ebbcache: ['落潮匣', 'Ebb Cache', 3, null,
   '①结算时，涨潮：将一张手牌置于牌组底，抽1张；落潮：将一张己方墓地潮位牌加入手牌。此牌名的①效果每回合一次。',
   '① On completion, flow: put a hand card on the bottom of your deck, draw a card; ebb: add a Tide card from your graveyard to hand. Once per turn per name.'],
  tidegate: ['潮门', 'Tide Gate', 4, 12,
   '持续魔法，持续12秒。①结算时确定潮位。留场期间，涨潮：敌方对己方角色的攻击预告+1秒；落潮：己方潮位怪物登场时获得1点护盾。',
   'Persistent spell, 12s. ① Its phase is fixed on completion. While in play, flow: enemy attacks against your hero have +1s windup; ebb: friendly Tide monsters gain 1 shield on arrival.'],
  ebbguard: ['退潮守卫', 'Ebb Guard', 5, [2, 5],
   '①登场时，涨潮：获得1点护盾；落潮：本回合它被攻击时，对攻击者造成1点伤害。此牌名的①效果每回合一次。',
   '① On arrival, flow: gain 1 shield; ebb: this turn, when it is attacked, deal 1 damage to the attacker. Once per turn per name.'],
  fulltidecall: ['满潮号', 'Full Tide Call', 6, [3, 6],
   '①登场时，涨潮：己方所有部署中的潮位牌剩余−2秒；落潮：己方所有已登场潮位怪物攻击+1直到回合结束。此牌名的①效果每回合一次。',
   '① On arrival, flow: all friendly deploying Tide cards lose 2s; ebb: all deployed friendly Tide monsters gain +1 ATK until end of turn. Once per turn per name.'],
  tidecutline: ['潮线切断', 'Tide Cutline', 3, null,
   '①结算时，选择一只敌方已登场怪物；涨潮：其下次攻击预告+3秒；落潮：其下次攻击预告+2秒。若敌方没有已登场怪物，改为使己方下一张从手牌部署的潮位牌部署−2秒。此牌名的①效果每回合一次。',
   '① On completion, flow: choose an enemy deploying card; it gains 3s; ebb: choose a deployed enemy monster; its next attack windup gains 2s. Once per turn per name.'],
  dualtidemark: ['双相潮标', 'Dual Tide Mark', 4, null,
   '①结算时，选择一只己方已登场怪物；涨潮：它下次攻击+2；落潮：它下次攻击的预告−0.5秒，且命中后抽1张。此牌名的①效果每回合一次。',
   '① On completion, choose a deployed friendly monster; flow: its next attack gains +2 ATK; ebb: its next attack windup is 0.5s shorter and it draws a card if it hits. Once per turn per name.'],
  undertowdiver: ['潮下潜者', 'Undertow Diver', 5, [2, 4],
   '①登场时，涨潮：将一张己方墓地潮位牌置于牌组顶；落潮：将一张己方除外潮位牌加入手牌。此牌名的①效果每回合一次。',
   '① On arrival, flow: put a Tide card from your graveyard on top of your deck; ebb: add a banished Tide card to hand. Once per turn per name.'],
  tidecolossus: ['涨落巨像', 'Tide Colossus', 8, [4, 7],
   '①登场时，涨潮：获得2点护盾；落潮：对敌方角色造成2点伤害。此牌名的①效果每回合一次。',
   '① On arrival, flow: gain 2 shields; ebb: deal 2 damage to the enemy hero. Once per turn per name.'],
  fulltideverdict: ['满潮裁决', 'Full Tide Verdict', 5, null,
   '①结算时，落潮：本回合每有一张己方潮位牌在落潮结算，对敌方角色造成2点伤害；涨潮：选择一只己方已登场怪物，本回合每有一张己方潮位牌在涨潮结算，其攻击+2，直到回合结束。计入此次结算。此牌名的①效果每场战斗一次。',
   '① On completion, ebb: deal 2 damage to the enemy hero for each friendly Tide card that has resolved in ebb this turn. Flow: choose a deployed friendly monster. It gains 2 ATK until the turn ends for each friendly Tide card that has resolved in flow this turn. Include this resolution. Once per battle per name.'],
  tidescribe: ['抄潮录事', 'Tide Scribe', 4, [3, 5],
   '①登场时，从牌组将一张潮位魔法加入手牌。此牌名的①效果每回合一次。',
   '① On arrival, add a Tide spell from your deck to hand. Once per turn per name.'],
  flowchronicle: ['涨潮编年录', 'Flow Chronicle', 3, 40,
   '①留场期间，己方其他潮位牌每在涨潮结算一次，抽1张。此效果每回合最多抽2张。',
   '① While in play, whenever another friendly Tide card resolves in flow, draw a card (at most 2 per turn).'],
  ebbreaper: ['落潮收割者', 'Ebb Reaper', 6, [3, 6],
   '①在场期间，己方潮位牌每在落潮结算一次（包括此牌），对敌方角色造成1点伤害，此牌攻击+1直到回合结束。',
   '① While deployed, whenever a friendly Tide card resolves in ebb (including this), deal 1 damage to the enemy hero and this gains +1 ATK until end of turn.'],
  tidechorus: ['潮信齐鸣', 'Tide Chorus', 3, null,
   '①结算时，己方所有部署中的潮位牌剩余部署时间减至至多1秒。此牌名的①效果每回合一次。',
   '① On completion, every friendly deploying Tide card has at most 1s remaining. Once per turn per name.'],
  tideoath: ['潮岸守誓者', 'Tideshore Oathkeeper', 6, [2, 7],
   '①登场时，落潮：获得2点护盾。②从场上进入墓地时，直到己方下回合开始，己方角色受到的伤害为0。此牌名的②效果每回合一次。',
   '① On arrival, ebb: gain 2 shields. ② When this goes from the field to the graveyard, your hero takes no damage until your next turn starts. ② once per turn per name.']
 };
 const lore = {
  tidepicker: '潮水退下时，最先露出来的是还能用的东西。',
  backtiderule: '顺流和逆流，量的都是同一把尺。',
  ebbwarden: '落潮不是退让，是把防线留在原地。',
  flowcall: '涨潮时喊一声，整条线都会应。',
  tidecut: '早切口浅，晚切口深。',
  doubletide: '两次潮汐之间，她替你做一次选择。',
  ebbhaul: '退潮把东西留在岸上，也把东西带走。',
  tidemark: '标记不是终点，是下一次涨落的约定。',
  sunkentider: '沉下去的人，最后才浮上来。',
  tidetable: '表上写的不是时间，是下一次机会。',
  tidewatch: '先看清水位，再决定伸不伸手。',
  flowrule: '尺子量的是潮，不是人。',
  ebbcache: '退潮时藏起来的东西，涨潮时还在。',
  tidegate: '门开在潮位合适的那一侧。',
  ebbguard: '退到线后的人，才看得见谁追上来。',
  fulltidecall: '满潮时，整条防线一起向前。',
  tidecutline: '切断的不是线，是对面抵达的时点。',
  dualtidemark: '同一道标记，涨潮看伤害，落潮看时机。',
  undertowdiver: '水面之下，另一条路还在。',
  tidecolossus: '它只在潮水最高或最低时起身。',
  fulltideverdict: '所有落潮都记在账上，最后一次结清。',
  tidescribe: '她抄下的不是潮汐，是下一次该出手的那一页。',
  flowchronicle: '每一次涨潮，都在册子上多添一行。',
  ebbreaper: '退下去的每一道浪，都替它磨一次刀。',
  tidechorus: '岸上的钟一齐响起，所有人同时松开缆绳。',
  tideoath: '它倒下的地方，潮水替它守到天亮。'
 };
 for (const [key, [zh, en, deploy, shape, cn, eng]] of Object.entries(specs)) {
  const name = tr(zh, en), unit = Array.isArray(shape), persistent = typeof shape === 'number';
  cards[key] = {
   name, short: name, faction: FACTION, deploy, lore: lore[key],
   text: (persistent ? tr('持续魔法，持续' + shape + '秒。', 'Persistent spell, ' + shape + 's. ') : '') + tr(cn, eng),
   kind: unit ? 'unit' : 'spell',
   ...(unit ? { atk: shape[0], hp: shape[1] } : { spellType: persistent ? 'persistent' : 'instant', ...(persistent ? { duration: shape } : {}) })
  };
  deckCounts[key] = 0;
 }
 const KEYS = Object.keys(specs);
 const INSTANT = new Set(['backtiderule', 'flowcall', 'tidecut', 'ebbhaul', 'tidemark', 'flowrule', 'ebbcache', 'tidecutline', 'dualtidemark', 'fulltideverdict', 'tidechorus']);
 const REPEATABLE = new Set(['tidegate', 'doubletide', 'tidetable', 'flowchronicle']);
 const board = (g, o) => g.p[o].board;
 const onBoard = (g, u) => !!u && g.locate(u.id)?.zone === 'board';
 const live = (g, u) => onBoard(g, u) && u.state === 'ready' && (u.kind !== 'unit' || u.hp > 0);
 const deployed = (g, o) => board(g, o).filter(u => g.isDeployedMonster(u) && onBoard(g, u));
 const deploying = (g, o) => board(g, o).filter(u => u?.state === 'deploying');
 const isTide = (g, u) => !!u && g.c.cards[u.key]?.faction === FACTION;
 const tideCards = (g, o, zone) => g.p[o][zone].filter(x => isTide(g, x));
 const exiledTide = (g, o) => g.exiled.filter(x => x.owner === o && g.c.cards[x.key]?.faction === FACTION);
 const opts = (g, list) => list.map(u => ({ value: u.id, label: g.c.cards[u.key].short + ' #' + u.id }));
 const threshold = (g, o) => board(g, o).some(x => x?.key === 'tidetable' && live(g, x)) ? 10 : 15;
 function phase(g, u) {
  if (!u || g.active !== u.owner) return null;
  const p = g.turnEndsAt - g.now > threshold(g, u.owner) + EPS ? 'flow' : 'ebb';
  if (u.tideFlip) { u.tideFlip = false; return p === 'flow' ? 'ebb' : 'flow'; }
  return p;
 }
 function markTide(g, u, mode) {
  const field = mode === 'ebb' ? 'tideEbb' : 'tideFlow';
  g[field] ??= {};
  const row = (g[field][g.turn] ??= [0, 0]);
  row[u.owner]++;
  tideEngines(g, u, mode);
 }
 function tideEngines(g, u, mode) {
  const o = u.owner;
  if (mode === 'flow') {
   for (const x of board(g, o)) {
    if (x?.key !== 'flowchronicle' || x === u || !live(g, x)) continue;
    g.tideChronicle ??= {};
    const row = (g.tideChronicle[g.turn] ??= [0, 0]);
    if (row[o] >= 2) break;
    row[o]++; g.draw(o);
   }
  } else {
   for (const x of deployed(g, o)) if (x.key === 'ebbreaper') { g.damage(g.p[1 - o], 1); buffAtk(g, x, 1); }
  }
 }
 function once(g, u) {
  if (!g.canUse(u, 1, 'name')) return false;
  g.spend(u, 1, 'name');
  return true;
 }
 function addShield(g, u, n) {
  u.shield = (u.shieldTurn === g.turn ? u.shield || 0 : 0) + n;
  u.shieldTurn = g.turn;
 }
 function buffAtk(g, u, n) {
  u.atk += n;
  u.tideAtkBuff = (u.tideAtkBuff || 0) + n;
 }
 function moveToHand(g, u) {
  const o = u.owner, p = g.p[o];
  for (const zone of ['board', 'grave', 'deck']) {
   const i = p[zone].indexOf(u);
   if (i >= 0) p[zone].splice(i, 1);
  }
  const xi = g.exiled.indexOf(u);
  if (xi >= 0) g.exiled.splice(xi, 1);
  u.state = 'hand';
  p.hand.push(u);
 }
 function exiledToHand(g, u) {
  const o = u.owner, i = g.exiled.indexOf(u);
  if (i < 0) return;
  g.exiled.splice(i, 1);
  const nu = g.card(o, u.key);
  nu.state = 'hand';
  g.p[o].hand.push(nu);
 }
 function exiledToDeckBottom(g, u) {
  const o = u.owner, i = g.exiled.indexOf(u);
  if (i < 0) return;
  g.exiled.splice(i, 1);
  const nu = g.card(o, u.key);
  nu.state = 'deck';
  g.p[o].deck.push(nu);
 }
 function handToBottom(g, u, draw) {
  const o = u.owner, p = g.p[o], i = p.hand.indexOf(u);
  if (i < 0) return;
  p.hand.splice(i, 1);
  u.state = 'deck';
  p.deck.push(u);
  if (draw) g.draw(o);
 }
 function topToBottom(g, u) {
  const o = u.owner, p = g.p[o], i = p.deck.indexOf(u);
  if (i < 0) return;
  p.deck.splice(i, 1);
  p.deck.push(u);
 }

 // ---------- Choices ----------
 const CHOICES = {
  tideTop: {
   options: (g, c, u) => g.p[u.owner].deck.slice(0, 2),
   apply: (g, c, u, t) => {
    const p = g.p[u.owner], i = p.deck.indexOf(t);
    if (i < 0) return;
    const other = p.deck.find(x => x !== t && p.deck.indexOf(x) < 2);
    if (other) topToBottom(g, other);
    p.deck.splice(p.deck.indexOf(t), 1);
    p.deck.unshift(t);
   }
  },
  tideShift: {
   options: (g, c, u) => c.data.mode === 'flow' ? deploying(g, u.owner) : deployed(g, u.owner),
   apply: (g, c, u, t) => { if (c.data.mode === 'flow') t.readyAt = Math.max(g.now, t.readyAt - 2); else addShield(g, t, 2); }
  },
  tideTutor: {
   options: (g, c, u) => g.p[u.owner].deck.filter(x => x.kind === 'unit' && isTide(g, x)),
   apply: (g, c, u, t) => g.search(u.owner, t.key, g.c.cards[u.key].short, t.id)
  },
  tideCut: {
   options: (g, c, u) => deployed(g, 1 - u.owner),
   apply: (g, c, u, t) => g.damage(t, c.data.mode === 'flow' ? 2 : 4)
  },
  tideHaul: {
   options: (g, c, u) => c.data.mode === 'ebb' ? tideCards(g, u.owner, 'grave') : exiledTide(g, u.owner),
   apply: (g, c, u, t) => {
    if (c.data.mode === 'ebb') moveToHand(g, t);
    else exiledToDeckBottom(g, t);
   }
  },
  tideDiver: {
   options: (g, c, u) => c.data.mode === 'flow' ? tideCards(g, u.owner, 'grave') : exiledTide(g, u.owner),
   apply: (g, c, u, t) => {
    if (c.data.mode === 'ebb') return exiledToHand(g, t);
    g.detach(t);
    t.state = 'deck';
    g.p[u.owner].deck.unshift(t);
   }
  },
  tideMark: {
   options: (g, c, u) => deployed(g, u.owner),
   apply: (g, c, u, t) => {
    if (c.data.mode === 'flow') buffAtk(g, t, 2);
    else t.tideWindup = (t.tideWindup || 0) + 0.5;
   }
  },
  tideHandDown: {
   options: (g, c, u) => g.p[u.owner].hand,
   apply: (g, c, u, t) => handToBottom(g, t, true)
  },
  tideGrave: {
   options: (g, c, u) => tideCards(g, u.owner, 'grave'),
   apply: (g, c, u, t) => moveToHand(g, t)
  },
  tideDelay: {
   options: (g, c, u) => deployed(g, 1 - u.owner),
   apply: (g, c, u, t) => {
    if (c.data.mode === 'flow') t.tideWindupPenalty = (t.tideWindupPenalty || 0) + 3;
    else t.tideWindupPenalty = (t.tideWindupPenalty || 0) + 2;
   }
  },
  tideHandShift: {
   options: (g, c, u) => g.p[u.owner].hand.filter(x => x.kind === 'unit' && isTide(g, x)),
   apply: (g, c, u, t) => { t.tideNextDiscount = (t.tideNextDiscount || 0) + 3; }
  },
  tideDual: {
   options: (g, c, u) => deployed(g, u.owner),
   apply: (g, c, u, t) => {
    if (c.data.mode === 'flow') buffAtk(g, t, 2);
    else { t.tideWindup = (t.tideWindup || 0) + 0.5; t.tideDrawOnHit = 1; }
   }
  },
  tideBuff: {
   options: (g, c, u) => deployed(g, u.owner).filter(x => c.data.anyMonster || isTide(g, x)),
   apply: (g, c, u, t) => buffAtk(g, t, c.data.amount ?? 1)
  }
 };
 const isTideChoice = c => !!(c && c.data && c.data.tide && CHOICES[c.code]);
 const sourceOf = (g, c) => g.locate(c.sourceId)?.u || (g.p[c.owner].resolvingSpells || []).find(x => x.id === c.sourceId);
 function choiceOptions(g, c) {
  const u = sourceOf(g, c);
  if (!u) return [];
  return opts(g, CHOICES[c.code].options(g, c, u));
 }
 function offer(g, u, code, data = {}) {
  const c = g.offer(u, code);
  c.data = { tide: true, ...data };
  if (!choiceOptions(g, c).length) { g.choices = g.choices.filter(x => x !== c); return null; }
  return c;
 }
 const findTarget = (g, c, u, value) => CHOICES[c.code].options(g, c, u).find(x => x.id === value);
 function finishSource(g, u) { if (u && INSTANT.has(u.key) && u.state === 'resolving') g.sendGrave(u); }
 function aiPick(g, c, u) {
  const list = CHOICES[c.code].options(g, c, u);
  if (!list.length) return null;
  const best = score => [...list].sort((a, b) => score(b) - score(a) || a.id - b.id)[0];
  switch (c.code) {
   case 'tideShift': return c.data.mode === 'flow' ? best(x => x.readyAt) : best(x => (x.shieldTurn === g.turn ? -(x.shield || 0) : 0) + x.atk + x.hp / 3);
   case 'tideCut': {
    const damage = c.data.mode === 'flow' ? 2 : 4;
    return best(x => {
     const life = x.hp + (x.shieldTurn === g.turn ? x.shield || 0 : 0);
     const lethal = life <= damage;
     const attacking = g.events.some(e => e.source.id === x.id);
     return (lethal ? 12 : 0) + x.atk + (lethal && attacking ? 8 : 0) + Math.min(damage, life);
    });
   }
   case 'tideMark': case 'tideDual': return best(x => x.atk || 0);
   case 'tideBuff': return best(x => (canAttackAfter(g, x, g.now) ? 100 : 0) + x.atk);
   case 'tideDelay': return best(x => x.atk || 0);
   default: return list[0];
  }
 }
 const baseChoiceOptions = p.choiceOptions;
 p.choiceOptions = function (c) { return isTideChoice(c) ? choiceOptions(this, c) : baseChoiceOptions.call(this, c); };
 const baseChoose = p.choose;
 p.choose = function (o, id, value) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (!isTideChoice(c)) return baseChoose.call(this, o, id, value);
  const u = sourceOf(this, c);
  if (!u || !this.running || this.ended) return false;
  const t = findTarget(this, c, u, value);
  if (!t) return false;
  this.choices = this.choices.filter(x => x.id !== c.id);
  CHOICES[c.code].apply(this, c, u, t);
  finishSource(this, u);
  this.drain();
  return true;
 };
 const baseSkip = p.skip;
 p.skip = function (o, id) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (!isTideChoice(c)) return baseSkip.call(this, o, id);
  const u = sourceOf(this, c);
  this.choices = this.choices.filter(x => x.id !== c.id);
  if (u) { const t = aiPick(this, c, u); if (t) CHOICES[c.code].apply(this, c, u, t); }
  finishSource(this, u);
  this.drain();
  return true;
 };

 // ---------- Core effects ----------
 function instantEffect(g, u, mode) {
  const o = u.owner;
  switch (u.key) {
   case 'backtiderule': return offer(g, u, 'tideShift', { mode });
   case 'flowcall':
    if (mode === 'flow') return offer(g, u, 'tideTutor');
    g.draw(o); return null;
   case 'tidecut': return offer(g, u, 'tideCut', { mode });
   case 'ebbhaul': return offer(g, u, 'tideHaul', { mode });
   case 'tidemark': return offer(g, u, 'tideMark', { mode });
   case 'flowrule':
    if (mode === 'flow') return offer(g, u, 'tideHandShift');
    return offer(g, u, 'tideBuff', { amount: 1 });
   case 'ebbcache':
    if (mode === 'flow') return offer(g, u, 'tideHandDown');
    return offer(g, u, 'tideGrave');
   case 'tidecutline': {
    const c = offer(g, u, 'tideDelay', { mode });
    if (!c) g.tideNextDiscount = { ...(g.tideNextDiscount || {}), [o]: Math.max(2, g.tideNextDiscount?.[o] || 0) };
    return c;
   }
   case 'dualtidemark': return offer(g, u, 'tideDual', { mode });
   case 'tidechorus':
    for (const x of deploying(g, o)) if (isTide(g, x) && x !== u) x.readyAt = Math.min(x.readyAt, g.now + 1);
    return null;
   case 'fulltideverdict':
    if (mode === 'flow') {
     const count = g.tideFlow[g.turn][o];
     return offer(g, u, 'tideBuff', { amount: 2 * count, anyMonster: true });
    }
    {
     const row = g.tideEbb?.[g.turn] || [0, 0];
     const x = row[o] || 0;
     if (x > 0) { g.log(tr('满潮裁决：X = ', 'Full Tide Verdict: X = ') + x); g.damage(g.p[1 - o], 2 * x); }
    }
    return null;
  }
  return null;
 }
 function arrivalEffect(g, u, mode) {
  const o = u.owner;
  switch (u.key) {
   case 'tidepicker':
    if (mode === 'flow') g.draw(o); else addShield(g, u, 1);
    break;
   case 'ebbwarden':
    if (mode === 'flow') g.tideNextDiscount = { ...(g.tideNextDiscount || {}), [o]: 2 };
    else addShield(g, u, 2);
    break;
   case 'sunkentider':
    if (mode === 'ebb') g.damage(g.p[1 - o], 2); else addShield(g, u, 1);
    break;
   case 'tidewatch':
    if (mode === 'flow') offer(g, u, 'tideTop'); else g.draw(o);
    break;
   case 'ebbguard':
    if (mode === 'flow') addShield(g, u, 1); else u.tideRetaliate = g.turn;
    break;
   case 'fulltidecall':
    if (mode === 'flow') for (const x of deploying(g, o).filter(x => isTide(g, x))) x.readyAt = Math.max(g.now, x.readyAt - 2);
    else for (const x of deployed(g, o).filter(x => isTide(g, x))) buffAtk(g, x, 1);
    break;
   case 'undertowdiver':
    offer(g, u, 'tideDiver', { mode });
    break;
   case 'tidescribe': {
    const want = ['tidechorus', 'flowcall', 'flowchronicle', 'fulltideverdict', 'tidecut', 'ebbcache', 'ebbhaul', 'dualtidemark'];
    const pool = g.p[o].deck.filter(x => x.kind !== 'unit' && isTide(g, x));
    const t = pool.sort((a, b) => (want.indexOf(a.key) + 1 || 99) - (want.indexOf(b.key) + 1 || 99))[0];
    if (t) g.search(o, t.key, g.c.cards[u.key].short, t.id);
    break;
   }
   case 'tideoath':
    if (mode === 'ebb') addShield(g, u, 2);
    break;
   case 'tidecolossus':
    if (mode === 'flow') addShield(g, u, 2); else g.damage(g.p[1 - o], 2);
    break;
  }
  // 潮门落潮光环
  if (u.kind === 'unit' && isTide(g, u) && board(g, o).some(x => x?.key === 'tidegate' && live(g, x) && x.tideMode === 'ebb')) addShield(g, u, 1);
 }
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
   const mode = phase(this, u);
   if (!mode) { this.sendGrave(u); return; }
   if (u.key === 'fulltideverdict') {
    this.tideVerdictUsed ??= [false, false];
    if (this.tideVerdictUsed[u.owner]) { this.sendGrave(u); return; }
    this.tideVerdictUsed[u.owner] = true;
   } else if (!once(this, u)) {
    this.sendGrave(u); return;
   }
   markTide(this, u, mode);
   const pending = instantEffect(this, u, mode);
   if (!pending) this.sendGrave(u);
   return;
  }
  const was = u.state === 'deploying';
  const out = baseResolve.call(this, u);
  if (!was || u.state !== 'ready' || !onBoard(this, u)) return out;
  const mode = phase(this, u);
  if (!mode) return out;
  if (!REPEATABLE.has(u.key) && !once(this, u)) return out;
  markTide(this, u, mode);
  if (u.key === 'tidegate') { u.tideMode = mode; return out; }
  if (specs[u.key] && u.kind === 'unit') arrivalEffect(this, u, mode);
  return out;
 };

 // ---------- Combat / turn hooks ----------
 const baseAttack = p.attack;
 p.attack = function (o, id, target) {
  const u = this.get({ owner: o, id });
  let add = 0;
  if (u?.tideWindup) add -= u.tideWindup;
  if (u?.tideWindupPenalty) add += u.tideWindupPenalty;
  if (target?.id === 'hero') {
   add += board(this, 1 - o).filter(x => x?.key === 'tidegate' && live(this, x) && x.tideMode === 'flow').length;
  }
  if (add) this.c.attackWindup += add;
  try { return baseAttack.call(this, o, id, target); }
  finally {
   if (add) this.c.attackWindup -= add;
   if (u) { delete u.tideWindup; delete u.tideWindupPenalty; }
  }
 };
 const baseAfterPrimary = p.afterPrimaryAttack;
 p.afterPrimaryAttack = function (a, b, ...rest) {
  const out = baseAfterPrimary.call(this, a, b, ...rest);
  if (a?.tideDrawOnHit) { delete a.tideDrawOnHit; this.draw(a.owner); }
  return out;
 };
 const baseBattleDamage = p.battleDamage;
 p.battleDamage = function (t, n, attacker, ...rest) {
  const out = baseBattleDamage.call(this, t, n, attacker, ...rest);
  if (t?.tideRetaliate === this.turn && attacker && attacker.owner !== t.owner) this.damage(attacker, 1);
  return out;
 };
 const basePlay = p.play;
 p.play = function (o, id, ...args) {
  const out = basePlay.call(this, o, id, ...args);
  const u = this.p[o].board.find(x => x?.id === id);
  if (out && u && isTide(this, u) && this.tideNextDiscount?.[o]) {
   u.readyAt = Math.max(this.now + 1, u.readyAt - this.tideNextDiscount[o]);
   delete this.tideNextDiscount[o];
  }
  if (out && u && u.tideNextDiscount) {
   u.readyAt = Math.max(this.now + 1, u.readyAt - u.tideNextDiscount);
   delete u.tideNextDiscount;
  }
  return out;
 };
 const baseSendGrave = p.sendGrave;
 p.sendGrave = function (u, ...rest) {
  const fromField = u?.key === 'tideoath' && u.kind === 'unit' && this.locate(u.id)?.zone === 'board';
  const out = baseSendGrave.call(this, u, ...rest);
  if (fromField && this.canUse(u, 2, 'name')) {
   this.spend(u, 2, 'name');
   const o = u.owner;
   this.p[o].guardUntilTurn = Math.max(this.p[o].guardUntilTurn || 0, this.turn + (this.active === o ? 2 : 1));
   this.log(tr('潮岸守誓者：直到己方下回合开始，己方角色受到的伤害为0', 'Tideshore Oathkeeper: your hero takes no damage until your next turn'));
  }
  return out;
 };
 const baseEndTurn = p.endTurn;
 function clearAttackBuff(u) {
  if (!u?.tideAtkBuff) return;
  u.atk = Math.max(0, u.atk - u.tideAtkBuff);
  delete u.tideAtkBuff;
 }
 const baseDetach = p.detach;
 p.detach = function (u) {
  clearAttackBuff(u);
  return baseDetach.call(this, u);
 };
 p.endTurn = function (...args) {
  for (const u of this.field()) clearAttackBuff(u);
  const out = baseEndTurn.apply(this, args);
  this.tideEbb = {};
  this.tideFlow = {};
  this.tideNextDiscount = {};
  return out;
 };

 // ---------- 双潮：主动改写下一张的潮位 ----------
 p.canAbility = (base => function (u, n) {
  if (u?.key === 'doubletide' && n === 1) {
   return u.owner === this.active && live(this, u) && u.tideAbilityTurn !== this.turn &&
    deploying(this, u.owner).some(x => isTide(this, x));
  }
  return base.call(this, u, n);
 })(p.canAbility);
 p.abilityTargets = (base => function (u, n) {
  if (u?.key === 'doubletide' && n === 1) return deploying(this, u.owner).filter(x => isTide(this, x));
  return base.call(this, u, n);
 })(p.abilityTargets);
 p.useAbility = (base => function (o, id, n, targetId, ...rest) {
  const u = this.sourceOnField(id);
  if (u?.key === 'doubletide' && n === 1) {
   if (!this.canAbility(u, 1) || !this.abilityTargets(u, 1).some(x => x.id === targetId)) return false;
   u.tideAbilityTurn = this.turn;
   this.sourceOnField(targetId).tideFlip = true;
   this.drain();
   return true;
  }
  return base.call(this, o, id, n, targetId, ...rest);
 })(p.useAbility);

 // ---------- AI ----------
 const VERDICT = 'fulltideverdict';
 function projectedArrival(g, o, key, u, useDiscount = true) {
  let seconds = g.c.cards[key].deploy * g.c.deployScale;
  const shared = useDiscount && g.tideNextDiscount?.[o];
  if (shared) seconds = Math.max(1, seconds - shared);
  if (u?.tideNextDiscount) seconds = Math.max(1, seconds - u.tideNextDiscount);
  return g.now + seconds;
 }
 function projectedEbb(g, o, at) {
  const table = board(g, o).some(u => u?.key === 'tidetable' && u.state === 'ready' && u.durationEndsAt > at + EPS);
  return g.turnEndsAt - at <= (table ? 10 : 15) + EPS;
 }
 function ebbBefore(g, o, at) {
  const keys = new Set();
  for (const u of deploying(g, o)) {
   if (!isTide(g, u) || u.key === VERDICT || u.readyAt >= at - EPS ||
    projectedEbb(g, o, u.readyAt) === !!u.tideFlip) continue;
   if (REPEATABLE.has(u.key)) keys.add(u.id);
   else if (g.canUse(u, 1, 'name')) keys.add(u.key);
  }
  return keys.size;
 }
 const baseAiPlan = p.aiPlan;
 p.aiPlan = function (o, key) {
  if (!specs[key]) return baseAiPlan.call(this, o, key);
  const d = this.c.cards[key], foe = 1 - o;
   const hand = this.p[o].hand, unit = hand.find(u => u.key === key && u.noDeployTurn !== this.turn);
   const pending = deploying(this, o), slots = board(this, o).filter(u => !u).length;
   const at = projectedArrival(this, o, key, unit), gap = this.turnEndsAt - at;
   if (gap < -EPS || !slots) return { score: -100 };
   const verdictDeck = this.tideVerdictUsed?.[o] || hand.some(u => u.key === VERDICT) ||
    pending.some(u => u.key === VERDICT) || this.p[o].deck.some(u => u.key === VERDICT);
   if (verdictDeck && unit && INSTANT.has(key) && key !== VERDICT &&
    (!this.canUse(unit, 1, 'name') || pending.some(u => u.key === key))) return { score: -100 };
   const mode = projectedEbb(this, o, at) ? 'ebb' : 'flow';
  const mineUnits = deployed(this, o).filter(x => isTide(this, x));
   const rival = this.p[foe], protectedHero = this.turn < (rival.guardUntilTurn || 0);
   const accumulated = this.tideEbb?.[this.turn]?.[o] || 0;
   const verdict = !this.tideVerdictUsed?.[o] && !protectedHero &&
    !pending.some(u => u.key === VERDICT) && hand.find(u => u.key === VERDICT && u.noDeployTurn !== this.turn);
   if (key === VERDICT) {
    if (this.tideVerdictUsed?.[o] || pending.some(u => u.key === VERDICT)) return { score: -100 };
    if (!unit) return { score: 5 };
    if (mode === 'flow') {
     const bonus = 2 * ((this.tideFlow?.[this.turn]?.[o] || 0) + 1);
     const allies = deployed(this, o).filter(u => canAttackAfter(this, u, at));
     const enemies = deployed(this, foe);
     const lethal = !protectedHero && !enemies.length && allies.some(u => u.atk + bonus >= rival.hp);
     return { score: lethal ? 40 : bonus >= 6 && enemies.some(e =>
      allies.some(u => u.atk < e.hp && u.atk + bonus >= e.hp)) ? 18 : -100 };
    }
    if (protectedHero) return { score: -100 };
    const damage = 2 * (accumulated + ebbBefore(this, o, at) + 1);
    if (damage >= rival.hp) return { score: 40 };
    const wait = Math.max(1.5, this.c.botInterval * 2);
    return { score: damage >= 6 && gap <= wait ? 24 : -100 };
   }
   let setup = 0;
   if (unit && verdict) {
    const latest = this.turnEndsAt - (projectedArrival(this, o, VERDICT, verdict, false) - this.now);
    const beforeDeadline = at + this.c.botInterval < latest - EPS;
    const plannedDamage = 2 * (accumulated + ebbBefore(this, o, this.turnEndsAt + EPS) + 1);
    if (slots === 1 && plannedDamage >= Math.min(6, rival.hp) && latest >= this.now &&
     (!INSTANT.has(key) || !beforeDeadline)) return { score: -100 };
    const alreadyScheduled = !REPEATABLE.has(key) && pending.some(u => u.key === key && u.readyAt < at);
    if (beforeDeadline && !alreadyScheduled && (REPEATABLE.has(key) || this.canUse(unit, 1, 'name'))) {
     if (mode === 'ebb') setup = 4;
     // Only hold damage payoffs briefly, and only while another monster can protect the hero.
     else if (mineUnits.length && ['sunkentider', 'tidecolossus'].includes(key) &&
      projectedEbb(this, o, at + 2) && at + 2 + this.c.botInterval < latest) return { score: -100 };
    }
   }
   const plan = (score, ordinary = score) => ({ score: verdictDeck ? (score > 0 ? score + setup : score) : ordinary });
   if (d.kind === 'unit') {
    let score = 7 + d.atk * .6 + d.hp * .3 + (mode === 'flow' ? .5 : 1);
    if (verdictDeck && !mineUnits.length && !pending.some(u => u.kind === 'unit')) score += 4;
    if (key === 'fulltidecall') score += !verdictDeck || mode === 'ebb' ? mineUnits.length :
     pending.filter(u => isTide(this, u) && u.readyAt > at).length;
    if (key === 'tidecolossus') score += mode === 'ebb' ? 3 : 1;
    if (key === 'ebbwarden' || key === 'ebbguard') score += mode === 'ebb' ? 2 : 1;
    return plan(score);
   }
   switch (key) {
   case 'backtiderule': {
    const other = deployed(this, o);
    const targets = mode === 'flow' ? pending.filter(u => u.readyAt > at) : other;
    return plan(targets.length ? 7 : -5, pending.length || other.length ? 7 : 3);
   }
   case 'flowcall': return plan(mode === 'flow' && this.p[o].deck.some(x => x.kind === 'unit' && isTide(this, x)) ? 8 : 4);
   case 'tidecut': {
    const targets = deployed(this, foe);
    const damage = mode === 'ebb' ? 4 : 2;
    const kill = targets.some(u => u.hp + (u.shieldTurn === this.turn ? u.shield || 0 : 0) <= damage);
    return plan(kill ? 17 : targets.length ? 8 : -5, targets.length ? 8 : -5);
   }
   case 'ebbhaul': {
    const grave = tideCards(this, o, 'grave'), exiled = exiledTide(this, o);
    return plan((mode === 'ebb' ? grave : exiled).length ? 6 : -5, grave.length || exiled.length ? 6 : 2);
   }
   case 'tidemark':
   case 'dualtidemark': {
    const targets = deployed(this, o);
    return plan(targets.some(u => canAttackAfter(this, u, at)) ? 9 : -5, targets.length ? key === 'tidemark' ? 6 : 7 : 2);
   }
   case 'flowrule': {
    const target = mode === 'flow' ? hand.some(x => x.kind === 'unit' && isTide(this, x)) : mineUnits.some(u => canAttackAfter(this, u, at));
    return plan(target ? 7 : -5, mode === 'flow' ? target ? 7 : 3 : mineUnits.length ? 6 : 2);
   }
   case 'ebbcache': {
    const grave = tideCards(this, o, 'grave');
    return plan((mode === 'flow' ? hand.length > 1 : grave.length) ? 7 : -5, mode === 'flow' ? hand.length ? 6 : 3 : grave.length ? 7 : 2);
   }
   case 'tidecutline': {
    const enemies = deployed(this, foe);
    return plan(enemies.length ? 7 : 5, 6);
   }
   case 'tidechorus': {
    const tide = pending.filter(u => isTide(this, u) && u.readyAt > at + 2);
    const reaper = deployed(this, o).some(u => u.key === 'ebbreaper') && mode === 'ebb';
    return plan(tide.length ? 6 + 2 * tide.length + (reaper ? 3 : 0) : -5);
   }
   case 'flowchronicle':
    return plan(mode === 'flow' && slots >= 2 && !board(this, o).some(u => u?.key === key) ? 8 : -5);
   case 'doubletide': return plan(pending.some(u => isTide(this, u)) && slots >= 2 ? 6 : -5, pending.some(u => isTide(this, u)) ? 5 : 1);
   case 'tidetable': return plan(verdict ? -5 : mineUnits.length ? 6 : -5, mineUnits.length ? 6 : 2);
   }
   return plan(4);
 };
 function canAttackAfter(g, u, at) {
  return Math.max(at, u.charges > 0 ? at : u.rechargeAt) + g.c.attackWindup <= g.turnEndsAt + EPS;
 }
 const baseBot = p.bot;
 p.bot = function (o) {
  const runChoices = () => {
   if (!this.running || this.ended) return;
   for (let guard = 0; guard < 12; guard++) {
    const c = this.choices.find(x => isTideChoice(x) && x.owner === o);
    if (!c) break;
    const u = sourceOf(this, c);
    const t = u && aiPick(this, c, u);
    if (!t || !this.choose(o, c.id, t.id)) this.skip(o, c.id);
   }
  };
  runChoices();
  const out = baseBot.call(this, o);
  runChoices();
  if (this.running && !this.ended && this.active === o) {
   for (const u of board(this, o).filter(x => x?.key === 'doubletide' && this.canAbility(x, 1))) {
    const t = this.abilityTargets(u, 1).filter(x => !x.tideFlip && x.readyAt <= this.turnEndsAt + EPS &&
     !projectedEbb(this, o, x.readyAt) && ['sunkentider', 'tidecolossus', 'tidecut', 'fulltideverdict'].includes(x.key))
     .sort((a, b) => Number(b.key === VERDICT) - Number(a.key === VERDICT) || a.readyAt - b.readyAt)[0];
    if (t) this.useAbility(o, u.id, 1, t.id);
   }
  }
  return out;
 };
}
