function installBatchCards(Game, cards, english, deckCounts) {
 'use strict';
 const p = Game.prototype;
 const tr = (zh, en) => english ? en : zh;
 const specs = {
  ashdraw: ['灰中取火', 'Fire from Ashes', '', 3,
   '①从己方墓地除外一张烬契牌作为代价，抽两张；若除外的牌是怪物，对敌方角色造成1点伤害。此牌名的①效果每回合一次。',
   '① As a cost, banish an Emberpact card from your graveyard, then draw two. If the banished card was a monster, deal 1 damage to the enemy hero. Once per turn per name.'],
  lineweaver: ['并线工', 'Line Weaver', 'weave', 4,
   '①登场时，若己方有两张以上部署中的牌，抽一张。②此牌登场后，每个己方回合第一次有己方部署中的牌完成部署时，此牌获得1点护盾。',
   '① On arrival, if you have two or more deploying cards, draw a card. ② After this arrives, the first time a friendly deploying card completes deployment each turn, this gains 1 shield.', [1, 4]],
  frozenline: ['冻线', 'Frozen Line', 'garrison', 3,
   '持续魔法，持续12秒。①留场期间，敌方对己方角色的攻击预告延长1秒。②己方雪线怪物从场上回手时，此牌剩余时间减少2秒。',
   'Persistent spell, 12s. ① While in play, enemy attacks against your hero have their windup extended by 1s. ② When a friendly Snowline monster is returned from the field to hand, this loses 2s of duration.', 12],
  rollcall: ['归队点名', 'Roll Call', 'garrison', 3,
   '①倒计时结束时，抽等同于本回合己方卡牌从场上回到手牌次数的牌；若本回合没有回手，抽一张。此牌名的①效果每回合一次。',
   '① On completion, draw cards equal to the number of friendly cards returned from the field to hand this turn; if none, draw one. Once per turn per name.'],
  unquenchedblade: ['未淬的胚刃', 'Unquenched Blank', 'arms', 4,
   '①登场时，可从牌组将一张「武装」持续魔法加入手牌；若如此做，此牌当前生命减少1（最低1）。此牌名的①效果每回合一次。',
   '① On arrival, you may add an Armament persistent spell from your deck to hand; if you do, this loses 1 current HP (minimum 1). Once per turn per name.', [5, 2]],
  bloodtax: ['血税官', 'Blood Tax Collector', 'warband', 4,
   '①己方回合一次，支付3点生命：使另一只己方已登场怪物攻击+2，直到回合结束。②此牌登场时，若己方角色生命不高于15，抽一张。',
   '① Once per turn on your turn, pay 3 HP: another deployed friendly monster gains +2 ATK until end of turn. ② On arrival, if your hero has 15 HP or less, draw a card.', [2, 4]],
  emptyboard: ['空场协议', 'Empty Board Protocol', 'neutral', 3,
   '①倒计时结束时，若己方场上没有已登场怪物，抽两张；否则抽一张。',
   '① On completion, if you have no deployed monsters, draw two; otherwise draw one.']
 };
 const lore = {
  ashdraw: '火烧过的地方，名字比灰更轻。',
  lineweaver: '她不催任何一条线，只让它们别断。',
  frozenline: '线没有断，只是把抵达推迟了一息。',
  rollcall: '名字点到最后，总有人要应声。',
  unquenchedblade: '还没开刃，就已经知道要往哪儿砍。',
  bloodtax: '血要先流出去，才知道该收谁的税。',
  emptyboard: '清空不是退让，是把选择留到下一息。'
 };
 for (const [key, [zh, en, faction, deploy, cn, eng, shape]] of Object.entries(specs)) {
  const name = tr(zh, en), unit = Array.isArray(shape);
  cards[key] = {
   name, short: name, faction, deploy, text: tr(cn, eng), lore: lore[key],
   kind: unit ? 'unit' : 'spell',
   ...(unit ? { atk: shape[0], hp: shape[1] } : { spellType: shape ? 'persistent' : 'instant', ...(shape ? { duration: shape } : {}) })
  };
  deckCounts[key] = 0;
 }

 const board = (g, o = 0) => g.p[o].board;
 const ready = (g, o = 0) => board(g, o).filter(u => g.isDeployedMonster(u));
 const pending = (g, o = 0) => board(g, o).filter(u => u?.state === 'deploying');
 const ember = (g, u) => g.isEmberCard(u);
 const faction = (g, u) => g.c.cards[u.key]?.faction;
 const isBatch = c => !!(c && c.data && c.data.batch);
 const opts = (g, list) => list.map(x => ({ value: x.id, label: g.c.cards[x.key].short + ' #' + x.id }));
 const finish = { value: -1, label: tr('完成选择', 'Finish selection') };

 function open(g, u, code) {
  const c = g.offer(u, code);
  c.data = { batch: true };
  return c;
 }

 function batchOptions(g, c) {
  const o = c.owner;
  if (c.code === 'batchAshdraw') return opts(g, g.p[o].grave.filter(x => ember(g, x)));
  if (c.code === 'batchUnquenched') {
   const list = g.p[o].deck.filter(x => x.kind === 'spell' && g.c.cards[x.key].faction === 'arms' && g.c.cards[x.key].spellType === 'persistent');
   return list.length ? [...opts(g, list), finish] : [];
  }
  return [];
 }

 function batchChoose(g, o, c, value) {
  const u = g.locate(c.sourceId)?.u || (g.p[o].resolvingSpells || []).find(x => x.id === c.sourceId);
  if (!u) return false;
  if (c.code === 'batchAshdraw') {
   const cost = g.p[o].grave.find(x => x.id === value);
   if (!cost || !ember(g, cost)) return false;
   g.choices = g.choices.filter(x => x.id !== c.id);
   const wasUnit = cost.kind === 'unit';
   g.banish(cost);
   g.draw(o); g.draw(o);
   if (wasUnit) g.damage(g.p[1 - o], 1);
   g.sendGrave(u);
   g.drain();
   return true;
  }
  if (c.code === 'batchUnquenched') {
   g.choices = g.choices.filter(x => x.id !== c.id);
   if (value !== -1) {
    const card = g.p[o].deck.find(x => x.id === value);
    if (!card) return false;
    g.search(o, card.key, g.c.cards[u.key].short, card.id);
    if (g.p[o].hand.includes(card)) u.hp = Math.max(1, u.hp - 1);
   }
   g.drain();
   return true;
  }
  return false;
 }

 function batchSkip(g, o, c) {
  if (c.code === 'batchUnquenched') {
   g.choices = g.choices.filter(x => x.id !== c.id);
   g.drain();
   return true;
  }
  return false;
 }

 const baseChoiceOptions = p.choiceOptions;
 p.choiceOptions = function (c) {
  if (isBatch(c)) return batchOptions(this, c);
  return baseChoiceOptions.call(this, c);
 };
 const baseChoose = p.choose;
 p.choose = function (o, id, value) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (isBatch(c)) return batchChoose(this, o, c, value);
  return baseChoose.call(this, o, id, value);
 };
 const baseSkip = p.skip;
 p.skip = function (o, id) {
  const c = this.choices.find(x => x.id === id && x.owner === o);
  if (isBatch(c)) return batchSkip(this, o, c);
  return baseSkip.call(this, o, id);
 };

 const baseResolve = p.resolve;
 p.resolve = function (u) {
  if (!u) return baseResolve.call(this, u);
  if ((u.key === 'ashdraw' || u.key === 'rollcall' || u.key === 'emptyboard') && u.state === 'deploying' && !u.durationTick) {
   if (this.locate(u.id)?.zone === 'coveredSpells') {
    this.detach(u);
    (this.p[u.owner].resolvingSpells ??= []).push(u);
   }
   u.state = 'resolving';
   if (u.key === 'ashdraw') {
    const grave = this.p[u.owner].grave.filter(x => ember(this, x));
    if (!grave.length) this.sendGrave(u);
    else open(this, u, 'batchAshdraw');
   } else if (u.key === 'rollcall') {
    const o = u.owner, n = this.batchBounceCount?.[o] || 0;
    this.batchRollcallTurn ??= [0, 0];
    if (this.batchRollcallTurn[o] !== this.turn) {
     this.batchRollcallTurn[o] = this.turn;
     for (let i = 0; i < Math.max(1, n); i++) this.draw(o);
    }
    this.sendGrave(u);
   } else {
    const o = u.owner;
    this.draw(o);
    if (!ready(this, o).length) this.draw(o);
    this.sendGrave(u);
   }
   return;
  }
  const wasDeploying = u.state === 'deploying';
  const out = baseResolve.call(this, u);
  if (wasDeploying && u.owner === 0 && u.state !== 'deploying' && this.active === 0) {
   const lw = board(this, 0).find(x => x?.key === 'lineweaver' && this.isDeployedMonster(x) && x.id !== u.id);
   if (lw && this.batchLineweaverTurn !== this.turn) {
    lw.shield = (lw.shield || 0) + 1;
    this.batchLineweaverTurn = this.turn;
   }
  }
  if (u.owner === 0 && u.state === 'ready' && this.active === 0) {
   if (u.key === 'lineweaver' && !u.batchArrivalDone) {
    u.batchArrivalDone = true;
    if (pending(this, 0).length >= 2) this.draw(0);
   }
   if (u.key === 'bloodtax' && !u.batchArrivalDone) {
    u.batchArrivalDone = true;
    if (this.p[0].hp <= 15) this.draw(0);
   }
   if (u.key === 'unquenchedblade' && !u.batchArrivalDone) {
    u.batchArrivalDone = true;
    const list = this.p[0].deck.filter(x => x.kind === 'spell' && this.c.cards[x.key].faction === 'arms' && this.c.cards[x.key].spellType === 'persistent');
    if (list.length) open(this, u, 'batchUnquenched');
   }
  }
  return out;
 };

 const baseBounce = p.bounce;
 p.bounce = function (u, ...args) {
  const wasBoard = this.locate(u.id)?.zone === 'board';
  const res = baseBounce.call(this, u, ...args);
  if (res && wasBoard && u.owner === 0) {
   this.batchBounceCount ??= [0, 0];
   this.batchBounceCount[0]++;
   if (u.kind === 'unit' && faction(this, u) === 'garrison') {
    for (const f of board(this, 0).filter(x => x?.key === 'frozenline' && x.state === 'ready' && this.locate(x.id)?.zone === 'board')) {
     f.durationEndsAt = Math.max(this.now, f.durationEndsAt - 2);
    }
   }
   delete u.batchBloodtaxBuff;
  }
  return res;
 };

 const baseAttack = p.attack;
 p.attack = function (o, id, target) {
  const frozen = o === 1 && target?.id === 'hero'
   ? board(this, 0).filter(x => x?.key === 'frozenline' && x.state === 'ready' && this.locate(x.id)?.zone === 'board').length
   : 0;
  if (frozen) this.c.attackWindup += frozen;
  try {
   return baseAttack.call(this, o, id, target);
  } finally {
   if (frozen) this.c.attackWindup -= frozen;
  }
 };

 const baseEndTurn = p.endTurn;
 p.endTurn = function (...args) {
  for (const x of board(this, 0).filter(x => x?.batchBloodtaxBuff?.turn === this.turn)) {
   x.atk = Math.max(0, x.atk - x.batchBloodtaxBuff.amount);
   delete x.batchBloodtaxBuff;
  }
  const out = baseEndTurn.apply(this, args);
  this.batchBounceCount = [0, 0];
  this.batchRollcallTurn = [0, 0];
  this.batchLineweaverTurn = 0;
  return out;
 };

 const baseCanAbility = p.canAbility;
 p.canAbility = function (u, n) {
  if (u?.key === 'bloodtax' && n === 1) {
   return u.owner === this.active && this.isDeployedMonster(u) && this.p[u.owner].hp > 3 &&
    u.batchBloodtaxTurn !== this.turn && ready(this, u.owner).some(x => x.id !== u.id);
  }
  return baseCanAbility.call(this, u, n);
 };
 const baseAbilityTargets = p.abilityTargets;
 p.abilityTargets = function (u, n) {
  if (u?.key === 'bloodtax' && n === 1) return ready(this, u.owner).filter(x => x.id !== u.id);
  return baseAbilityTargets.call(this, u, n);
 };
 const baseUseAbility = p.useAbility;
 p.useAbility = function (o, id, n, targetId) {
  const u = this.sourceOnField(id);
  if (u?.key === 'bloodtax' && n === 1) {
   if (!this.canAbility(u, 1) || !this.abilityTargets(u, 1).some(x => x.id === targetId)) return false;
   const target = this.sourceOnField(targetId);
   u.batchBloodtaxTurn = this.turn;
   this.p[o].hp -= 3;
   this.relicBloodPayment?.(u, 3);
   target.atk += 2;
   const prev = target.batchBloodtaxBuff?.turn === this.turn ? target.batchBloodtaxBuff.amount : 0;
   target.batchBloodtaxBuff = { turn: this.turn, amount: prev + 2 };
   this.drain();
   return true;
  }
  return baseUseAbility.call(this, o, id, n, targetId);
 };

 const baseAiPlan = p.aiPlan;
 p.aiPlan = function (o, key) {
  if (!specs[key]) return baseAiPlan.call(this, o, key);
  const d = this.c.cards[key], me = this.p[o], foe = ready(this, 1 - o);
  const gap = this.turnEndsAt - this.now - d.deploy * this.c.deployScale;
  if (gap < 0 || !board(this, o).some(x => !x)) return { score: -100 };
  if (d.kind === 'unit') return { score: 7 + d.atk * .6 + d.hp * .3 + (key === 'bloodtax' && me.hp <= 15 ? 2 : 0) };
  switch (key) {
   case 'ashdraw': return { score: me.grave.some(x => this.isEmberCard(x)) ? 9 : 2 };
   case 'frozenline': return { score: foe.length ? 8 : 4 };
   case 'rollcall': return { score: (this.batchBounceCount?.[o] || 0) > 0 ? 9 : 6 };
   case 'emptyboard': return { score: ready(this, o).length ? 5 : 9 };
   default: return { score: 5 };
  }
 };

 const baseBot = p.bot;
 p.bot = function (o) {
  const runBatch = () => {
   if (!this.running || this.ended) return;
   for (let guard = 0; guard < 10; guard++) {
    const c = this.choices.find(x => isBatch(x) && x.owner === o);
    if (!c) break;
    const list = this.choiceOptions(c);
    if (!list.length) { this.skip(o, c.id); continue; }
    const pick = list.find(x => x.value !== -1) || list[0];
    if (!this.choose(o, c.id, pick.value)) this.skip(o, c.id);
   }
  };
  runBatch();
  const out = baseBot.call(this, o);
  runBatch();
  if (this.running && !this.ended) {
   for (const u of board(this, o).filter(x => x?.key === 'bloodtax' && this.canAbility(x, 1))) {
    const target = this.abilityTargets(u, 1).sort((a, b) => b.atk - a.atk)[0];
    if (target) this.useAbility(o, u.id, 1, target.id);
   }
  }
  return out;
 };
}
