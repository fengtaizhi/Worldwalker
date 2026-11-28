// All decisions use the current position. The contest entry has no dependencies.
const quality = {
  spark: 7, filament: 7, shell: 11, pulse: 11, mend: 12, knot: 13, meshling: 5, weaveanchor: 9,
  weaveloom: 5, weaveseed: 8, lantern: 10, wayfarer: 9, fracture: 16, siegewalker: 15,
  vanguard: 9, medic: 7, rearguard: 11, bulwark: 9, breaker: 10, relief: 5, avalanche: 3,
  snowdispatch: 3, rallyhorn: 11, veteran: 6, scribe: 11, arbiter: 12, recorder: 9, patrol: 7,
  delaynote: 8, ceasefire: 11, rewinder: 8, seal: 7, cinderkeeper: 6, imp: 5, ashvessel: 7,
  guard: 16, sacrifice: 8, rebirth: 10, hell: 10, ashharvester: 11, soulkiln: 5, finalverse: 7,
  ashdraw: 8, lingeringchant: 6, thresholdkeeper: 7, emptyinvitation: 4, keepbreath: 3,
  tomorrow: 6, offbeat: 6, gale: 7, warhunt: 13, sinkline: 5, auroraimpact: 16,
  finalverdict: 5, unquenchedblade: 15, armschampion: 10, brokencragguard: 13,
  bloodkindlevanguard: 9, bloodtax: 10, challengebanner: 7, temperedsteelblade: 7,
  tidepicker: 9, fulltidecall: 14, tidecolossus: 15, ebbguard: 11, sunkentider: 13,
  undertowdiver: 12, tidecut: 10, tidecutline: 12, fulltideverdict: 11,
  orbitwatch: 11, armillary: 13, longcyclecolossus: 15, ephemeriskeeper: 12,
  perihelionsentry: 11, conjunctionofficer: 11, fallingstar: 13, derail: 10,
  borrowedshape: 10, lineweaver: 9, emptyboard: 10, lastchair: 4, deckindex: 5
};

const relics = {
  leyLantern: 33, core: 24, dream: 29, banner: 23, bladeSheath: 20, clock: 17,
  lastBell: 15, silentWeight: 16, openSlotWeight: 15, coin: 12, staggerGauge: 11,
  scarBanner: 14, departureNote: 10, blankStamp: 11, spareKey: 12, duskMarker: 14,
  return: 8, ember: 9, sketch: 6, exile: 5, snowNeedle: 9, missingDocket: 10
};
const deckFacts = new WeakMap();
const rank = (xs, score) => {
  let best, value = -Infinity;
  for (const x of xs) {
    const candidate = score(x);
    if (candidate > value) { best = x; value = candidate; }
  }
  return best;
};
const count = (deck, keys) => deck.reduce((n, key) => n + Number(keys.includes(key)), 0);
const snow = ['vanguard', 'medic', 'bulwark', 'breaker', 'veteran', 'rearguard', 'slopesurveyor', 'relayrider', 'quartermaster', 'lastsupply'];
const embers = ['sacrifice', 'rebirth', 'imp', 'cinderkeeper', 'ashvessel', 'ashharvester', 'thresholdkeeper'];
const ownBurn = new Set(['hell', 'finalverse', 'lingeringchant']);
const encounterRisk = {
  '失控仪轨': 19, '焚身守仪者': 18, '残炉执仪官': 13, '灰烬搜寻者': 9, '余火集会': -4,
  '树影勘察组': 4, '残式追踪者': 8, '林间情报站': 6, '封缄执行官': 9, '雪线重装队': 7,
  '流动补给队': -4, '驻防哨卡': -2, '树影试探': 10, '树影调查员·先验小组': 14,
  '星轨测轨点': 14, '星轨测轨队': 11, '合轨观测站': 9, '山侧伤员接替队': 11,
  '带着余火的流亡买家': 17, '山口交易点': 11, '废仪名册的余响': 9, '满潮裁决庭': 12
};
const sustainCards = new Set(['mend', 'shell', 'rearguard', 'wayfarer']);
const slowerAnswers = new Set(['warhunt', 'auroraimpact', 'breaker', 'sinkline', 'avalanche', 'fulltideverdict']);
const unitRole = d => d.kind === 'unit' && d.deploy < 17;
const anchorRole = d => unitRole(d) && (d.atk >= 3 || d.hp >= 6) && d.deploy <= 11;
function value(cards, key, deck) {
  const d = cards[key];
  if (!d) return -50;
  let score = quality[key] ?? (d.kind === 'unit' ? 5 + (d.atk || 0) * 1.27 + (d.hp || 0) * .46 - d.deploy * .27 : 4);
  if (['rallyhorn', 'relief', 'veteran', 'snowdispatch', 'snowlinemandate'].includes(key)) {
    score += Math.min(4, count(deck, snow) * .55) - (count(deck, snow) < 4 ? 5 : 0);
  }
  if (ownBurn.has(key) || key === 'emptyinvitation') {
    score += Math.min(4, count(deck, embers) * .5) - (count(deck, embers) < 5 ? 5 : 0);
  }
  if (key === 'fulltideverdict') score += Math.min(4, deck.filter(k => cards[k]?.faction === 'tide').length * .6) - 5;
  if (key === 'weaveseed') score += Math.min(2, count(deck, ['shell', 'weaveanchor', 'filament', 'spark']) * .23);
  if (key === 'finalverdict' || key === 'rallyhorn') score -= 6 * count(deck, [key]);
  return score;
}

function build(cards, run, settings) {
  const stock = [...run.deck, ...run.collection].sort();
  const deck = [];
  const minimum = settings.deckMin ?? 30;
  let units = 0, early = 0, highAttack = 0, sustain = 0;
  const situational = ['guard', 'breaker', 'sinkline', 'ceasefire', 'auroraimpact', 'fulltideverdict', 'avalanche', 'warhunt'];
  const healing = ['mend', 'shell', 'rearguard', 'wayfarer'];
  const slow = Object.keys(cards).filter(key => cards[key].deploy >= 15);
  while (deck.length < minimum && stock.length) {
    const key = rank(stock, key => {
      const d = cards[key];
      if (!d) return -50;
      const copies = count(deck, [key]);
      let score = value(cards, key, deck);
      if (d.kind === 'unit') {
        score += units < 17 ? 5 : units < 20 ? 2 : -.8;
        if (d.deploy <= 7 && early < 11) score += 2.8;
        if (d.atk >= 3 && highAttack < 11) score += 7.5;
      }
      if (healing.includes(key) && sustain < 6) score += 2.8;
      if (situational.includes(key)) score -= 2.9 * copies;
      if (d.deploy >= 15) score -= 1.8 * count(deck, slow);
      return score - Math.max(0, copies - 2) * (healing.includes(key) ? .85 : 1.7);
    });
    const d = cards[key];
    deck.push(...stock.splice(stock.indexOf(key), 1));
    if (d?.kind === 'unit') {
      units++;
      early += Number(d.deploy <= 7);
      highAttack += Number(d.atk >= 3);
    }
    sustain += Number(healing.includes(key));
  }
  return [deck, stock];
}

function rewardPotential(cards, pack, run, deckMax) {
  deckFacts.set(run, cards);
  const inventory = [...run.deck, ...run.collection];
  const offers = pack.cards || [];
  const combined = [...inventory, ...offers];
  const safe = key => (quality[key] ?? value(cards, key, combined)) + (cards[key] && anchorRole(cards[key]) ? 2 : 0);
  const ownMedian = [...run.deck].map(safe).sort((a, b) => a - b)[Math.floor(run.deck.length / 2)] ?? 8;
  const nearBest = inventory.map(safe).sort((a, b) => b - a)[Math.min(29, inventory.length - 1)] ?? 8;
  const additions = new Map();
  const guards = count(run.deck, ['guard']);
  const units = run.deck.filter(key => cards[key] && unitRole(cards[key])).length;
  const healing = run.deck.filter(key => sustainCards.has(key)).length;
  const free = Math.max(0, deckMax - run.deck.length);
  let result = 0;
  for (const [i, key] of offers.entries()) {
    const card = cards[key];
    if (!card) continue;
    const duplicate = count(run.deck, [key]) + (additions.get(key) ?? 0);
    additions.set(key, (additions.get(key) ?? 0) + 1);
    let v = safe(key);
    if (key === 'guard' && guards === 0) v += 4;
    if (sustainCards.has(key) && healing < 5) v += 2.7;
    if (unitRole(card) && units < run.deck.length * .56) v += 2.7;
    if (slowerAnswers.has(key)) v -= Math.max(0, duplicate - 1) * 2.6;
    v -= Math.max(0, duplicate - 2) * .9;
    result += (i < free ? (v - ownMedian) * .85 : 0) + Math.max(0, v - nearBest) * 1.55;
  }
  if (run.phase === 'shop' && offers.length === 1) return result - (run.gold < 35 ? 4 : 1.5);
  return result;
}

function routeScore(node, run, settings) {
  const missing = run.maxHp - run.hp;
  const bloat = run.deck.length - (settings.deckMin ?? 30);
  const needEdit = bloat > 3 || run.collection.length > 3;
  const base = {
    boss: 25, rest: Math.min(43, -5 + missing * 2.35), camp: needEdit ? 18 + Math.min(15, bloat * .9) : 4,
    chest: 22, shop: run.gold >= 70 ? 13 : run.gold >= 28 ? 9 : 3, routeEvent: run.hp > 11 ? 14 : 4,
    story: 22, trail: 12, battle: -18, elite: -65
  }[node.type] ?? 0;
  if (!['battle', 'elite'].includes(node.type)) return base;
  const risk = { time: 3, beat: -3, spellcontrol: 8, orbit: 10, tide: 10, warband: 5, arms: 6 };
  return base - (risk[node.faction] ?? 4) - (encounterRisk[node.name] ?? 0) - Math.max(0, 28 - run.hp) * .45
    + (bloat <= 2 && node.type === 'battle' && run.hp >= 29 ? 3 : 0);
}

function nextRoute(node, run, settings) {
  const nodes = new Map((run.nodes || []).map(n => [n.id, n]));
  const seen = new Set(run.visited);
  const memo = new Map();
  function look(n, depth) {
    if (!depth) return 0;
    const k = n.id + ':' + depth;
    if (memo.has(k)) return memo.get(k);
    const branches = (n.next || []).filter(id => !seen.has(id)).map(id => nodes.get(id)).filter(Boolean);
    const result = routeScore(n, run, settings) + (branches.length ? .90 * Math.max(...branches.map(child => look(child, depth - 1))) : 0);
    memo.set(k, result);
    return result;
  }
  return look(node, 25);
}

const dangerByEncounter = {
  '灰烬搜寻者': 29, '失控仪轨': 23, '焚身守仪者': 24, '残炉执仪官': 12, '余火集会': -8,
  '树影勘察组': 18, '残式追踪者': 10, '林间情报站': 9, '封缄执行官': 18, '雪线重装队': 19,
  '流动补给队': -5, '驻防哨卡': -6, '雪线巡逻队': -4, '灰垒指挥官': 14,
  '树影调查员·先验小组': 3, '星轨测轨点': 5, '星轨测轨队': 3, '合轨观测站': 8,
  '山口交易点': 22, '带着余火的流亡买家': 17, '满潮裁决庭': 11
};

function calibratedRoute(node, run, settings) {
  const nodes = new Map(run.nodes.map(n => [n.id, n]));
  const seen = new Set(run.visited);
  const memo = new Map();
  const chapter = run.chapter ?? 1;
  const last = run.nodes.reduce((max, n) => (n.chapter ?? 1) === chapter && n.type === 'boss' ? Math.max(max, n.depth ?? 0) : max, 0);
  const heldGold = run.gold;
  const extraCards = run.deck.length - (settings.deckMin ?? 30);
  const visits = run.relics?.length ?? 1;
  function horizon(n, depth, resources, bloat) {
    const key = n.id + ':' + depth + ':' + resources + ':' + bloat;
    if (memo.has(key)) return memo.get(key);
    const legal = (n.next || []).filter(id => !seen.has(id)).map(id => nodes.get(id)).filter(Boolean);
    const late = Math.max(0, 1 - (last - (n.depth ?? 0)) / 5);
    let value = routeScore(n, run, settings);
    let next = resources;
    let nextBloat = bloat;
    if (n.type === 'battle' || n.type === 'elite') {
      value += (encounterRisk[n.name] ?? 0) - (dangerByEncounter[n.name] ?? 6) * (run.hp < 23 ? 1.45 : 1);
      value -= Math.max(0, bloat - 1) * 4;
      next = Math.min(4, resources + (n.type === 'elite' ? 2 : 1));
      nextBloat = Math.min(5, bloat + 1);
    } else if (n.type === 'chest') {
      value += 4 + Math.max(0, 5 - visits);
      next = Math.min(4, resources + 1);
    } else if (n.type === 'shop') {
      value = resources >= 2 ? 22 + Math.max(0, 6 - visits) * 2 : resources === 1 ? 8 : 1;
      next = Math.max(0, resources - 2);
    } else if (n.type === 'camp') {
      value = 5 + Math.min(28, bloat * 7) + late * (bloat * 2 + 3);
      nextBloat = 0;
    } else if (n.type === 'rest') {
      value += late * Math.min(17, (run.maxHp - run.hp) * 1.6);
    }
    if (depth > 1 && legal.length) value += .88 * Math.max(...legal.map(child => horizon(child, depth - 1, next, nextBloat)));
    memo.set(key, value);
    return value;
  }
  return horizon(node, 25, Math.max(0, Math.min(4, Math.round(heldGold / 30))), Math.max(0, Math.min(5, Math.round(extraCards / 6))));
}

function routeValue(node, run, settings) {
  return nextRoute(node, run, settings) * .65 + calibratedRoute(node, run, settings) * .35;
}

function deployment(game, owner, key, base) {
  const d = game.c.cards[key];
  const p = game.p[owner], enemy = game.p[1 - owner];
  if (game.active !== owner) return (quality[key] ?? 5) * .2;
  const left = game.turnEndsAt - game.now, time = d.deploy * game.c.deployScale;
  const board = p.board.filter(Boolean);
  const enemies = enemy.board.filter(u => u?.kind === 'unit');
  const present = enemies.filter(u => u.state === 'ready');
  const ready = board.filter(u => u.kind === 'unit' && u.state === 'ready');
  const available = p.board.filter(u => !u).length;
  const missing = p.maxHp - p.hp;
  if (base.score <= -50) return 0;
  if (d.kind === 'unit') {
    const late = time > left - .08;
    const pending = board.some(u => u.state === 'deploying' && ['meshling', 'filament', 'weaveloom', 'lineweaver'].includes(u.key)
      && game.remaining(u) < left - .15);
    if (late) {
      if (key === 'siegewalker' && enemy.hp <= 2 && game.turn >= (enemy.guardUntilTurn || 0) && game.canUse({ owner, key }, 2, 'name')) return 95;
      return pending && time < left + 1.8 ? 1 : -70;
    }
    const permanent = ready.length + board.filter(u => u.kind === 'unit' && u.state === 'deploying').length;
    let boost = 1 + d.atk * 1.3 + d.hp * .56 - time * (.16 + (left < 12 ? .25 : 0));
    if (permanent < 2) boost += 3;
    if (available <= 2 && ready.length >= 3) boost += (d.atk - 2) * 5 - 5;
    if (game.turn === 1) {
      boost += d.atk + d.hp * .2;
      if (['weaveanchor', 'guard', 'rearguard', 'bulwark', 'shell'].includes(key)) boost += 5;
      if (key === 'meshling' && !board.some(u => u.state === 'deploying')) boost -= 4;
      if (key === 'spark' && board.length >= 3 && left > 11) boost -= 6;
    }
    if (key === 'shell') boost += Math.min(missing, 2) * 2.8;
    if (key === 'guard') boost += board.some(u => u.key === 'guard') ? -8 : 10;
    if (key === 'scribe' && present.some(u => u.atk >= 3)) boost += 5;
    if (key === 'knot' || key === 'lantern') boost += p.hand.length <= 5 ? 3 : 0;
    if (p.hp <= 12 && !permanent) boost += 5 - time * .40;
    return boost;
  }
  if (time + .1 > left) return -60;
  if (key === 'mend') return missing >= 3 ? 12 + (p.hp < 15 ? 12 : 0) : missing >= 1 ? 5
    : game.turn === 1 && p.deck.length && p.hand.length < 7 && available >= 2 ? 6 : -70;
  if (key === 'pulse' || key === 'fracture') {
    const targetHP = u => u.hp + (u.shieldTurn === game.turn ? u.shield || 0 : 0);
    const dmg = key === 'pulse' ? 3 : 4;
    const sorted = [...enemies].sort((a, b) => a.hp - b.hp);
    const targets = key === 'pulse' ? sorted.slice(0, 1) : sorted;
    const possible = rank(targets, u => (targetHP(u) <= dmg ? 8 : 0) + u.atk);
    if (!possible) return key === 'pulse' && game.turn >= (enemy.guardUntilTurn || 0) && enemy.hp <= 2 ? 95 : -20;
    const already = board.filter(u => ['pulse', 'fracture'].includes(u.key) && u.state === 'deploying').length;
    return (targetHP(possible) <= dmg ? 13 + possible.atk : 4 + possible.atk) - already * 6;
  }
  if (key === 'gale' || key === 'auroraimpact') {
    const kills = present.filter(u => u.hp + (u.shieldTurn === game.turn ? u.shield || 0 : 0) <= (key === 'gale' ? 1 : 3));
    return 4 * kills.length + present.length - (present.length <= 1 ? 12 : 0);
  }
  if (key === 'warhunt') return present.some(u => u.atk >= 3 || u.hp >= 5) ? 9 : -3;
  if (key === 'hell' || key === 'finalverse') return game.turn >= (enemy.guardUntilTurn || 0) && game.graveCount[owner] * 3 >= enemy.hp ? 65 : 0;
  if (key === 'rallyhorn') return available >= 4 ? 12 : -15;
  if (key === 'weaveloom' && game.turn === 1 && p.deck.length && available >= 2) return 4;
  if (key === 'weaveloom' && ready.length < 3 && p.hand.length > 5) return -7;
  return 0;
}

function waitForHealing(game, owner, unit, hero) {
  if (!/^(route_|c2-)/.test(game.campaignId || '')) return false;
  const p = game.p[owner];
  if (p.hp > p.maxHp - 3) return false;
  const damage = game.attackDamage(unit, hero);
  const queued = game.events.reduce((n, event) => {
    const attacker = event.owner === owner && event.target.id === 'hero' && game.get(event.source);
    return n + (attacker ? game.attackDamage(attacker, hero) : 0);
  }, 0);
  if (queued + damage < hero.hp) return false;
  const latest = game.turnEndsAt - game.now - game.c.attackWindup - game.c.botInterval * 2;
  const soon = Math.max(0, Math.min(8, latest) - game.c.responseWindow);
  if (!soon) return false;
  const healing = new Set(['mend', 'shell']);
  return p.board.some(u => u?.state === 'deploying' && healing.has(u.key) && game.remaining(u) <= soon)
    || game.effects.some(e => e.owner === owner && healing.has(e.key) && e.at - game.now <= soon)
    || p.board.includes(null) && p.hand.some(u => healing.has(u.key) && u.noDeployTurn !== game.turn && game.c.cards[u.key].deploy * game.c.deployScale <= soon);
}

function attacks(game, owner, unit, ref, score) {
  if (score <= -50) return score;
  const target = game.get(ref);
  if (!target) return score;
  if (ref.id === 'hero') return waitForHealing(game, owner, unit, target) ? -40 : score + 5 * unit.atk;
  const shield = u => u.shieldTurn === game.turn ? u.shield || 0 : 0;
  const own = game.p[owner], enemy = game.p[1 - owner];
  const queued = game.events.reduce((n, event) => {
    const source = event.target.id === target.id && game.get(event.source);
    return n + (source ? game.attackDamage(source, target) : 0);
  }, 0);
  const effectiveHp = target.hp + shield(target) - queued;
  if (effectiveHp <= 0) return -100;
  const damage = game.attackDamage(unit, target);
  const retaliation = game.c.retaliation ? Math.max(0, target.atk - shield(unit)) : 0;
  const dies = retaliation >= unit.hp;
  const kills = damage >= effectiveHp;
  const friends = own.board.filter(u => u?.kind === 'unit' && u.state === 'ready' && u.id !== unit.id
    && !game.events.some(e => e.source.id === u.id) && (u.charges || u.rechargeAt < game.now + 1.3));
  const combined = friends.reduce((n, u) => n + game.attackDamage(u, target), damage);
  const danger = own.hp <= 12;
  const enemyUnguarded = game.turn >= (enemy.guardUntilTurn || 0);
  const burnGoal = enemyUnguarded && own.board.some(u => u && ownBurn.has(u.key) && u.state === 'deploying'
    && game.remaining(u) > game.c.attackWindup && game.remaining(u) < game.turnEndsAt - game.now);
  const replaceable = !own.board.includes(null) && own.hand.some(u => {
    const d = game.c.cards[u.key];
    return d.kind === 'unit' && d.atk >= unit.atk + 2 && d.deploy * game.c.deployScale + 1 < game.turnEndsAt - game.now;
  });
  if (dies && !kills && !burnGoal && combined < effectiveHp && !replaceable) return -30;
  const benefit = (kills ? 17 + target.atk * 2 : combined >= effectiveHp ? 6 : 0)
    + (danger ? target.atk * 1.6 : 0) + (burnGoal && dies ? 12 : 0);
  const loss = dies ? 10 + unit.atk * 1.55 : retaliation * .8;
  let adjust = benefit - loss + (dies && replaceable ? 10 : 0);
  if (dies && friends.length <= 1 && !replaceable && game.turnEndsAt - game.now < 8) adjust -= 5;
  if (target.key === 'guard' && kills && enemyUnguarded) {
    const blockers = enemy.board.filter(u => u?.kind === 'unit' && u.state === 'ready').length;
    adjust -= blockers > 1 ? 13 : 6;
  }
  if (unit.key === 'guard' && dies && danger) adjust += 13;
  if (['scribe', 'breaker', 'unquenchedblade', 'tidecolossus'].includes(target.key) && kills) adjust += 6;
  return score + adjust;
}

function choiceValue(game, owner, code, option, original) {
  const target = game.controlSource(option.targetId ?? option.value);
  if (!target) return option.value === original ? 0 : -100;
  if (code === 'fracture1') {
    const health = target.hp + (target.shieldTurn === game.turn ? target.shield || 0 : 0);
    return (health <= 4 ? 17 : 0) + target.atk * 2.6 + (target.state === 'deploying' ? 1 : 3)
      - (target.key === 'guard' && health <= 4 ? 5 : 0);
  }
  if (code === 'meshling1') {
    const budget = game.turnEndsAt - game.now, remaining = game.remaining(target);
    return (remaining > budget && remaining - 2 < budget ? 20 : 0) + Math.min(remaining, budget);
  }
  if (code === 'weaveseed1') return (quality[target.key] ?? 5) + (target.key === 'shell' && game.p[owner].hp <= game.p[owner].maxHp - 2 ? 5 : 0);
  if (code === 'scribe1' || code === 'breaker2') return target.atk * 3 + target.hp + (quality[target.key] ?? 5) * .6;
  return option.value === original ? 1 : 0;
}

function schedulePlays(game, view, owner) {
  if (!game.running || game.ended || game.active !== owner) return;
  const p = game.p[owner];
  const pending = p.hand.filter(card => card.noDeployTurn !== game.turn &&
    !game.effects.some(e => e.code === 'relief1' && e.data.handId === card.id));
  for (let n = 0; n < 4 && pending.length && p.board.includes(null); n++) {
    if (game.selectedFirstSlot?.(owner) < 0) break;
    const choices = pending.map(card => ({ card, plan: view.aiPlan(owner, card.key) }));
    const best = rank(choices, ({ plan }) => plan.score);
    if (!best || best.plan.score <= 0) break;
    const { card, plan } = best;
    pending.splice(pending.indexOf(card), 1);
    const d = game.c.cards[card.key];
    if (d.unique && p.board.some(u => u?.key === card.key)) continue;
    if (d.target && !game.targets(owner, card.key).some(ref => ref.id === plan.target?.id && ref.owner === plan.target?.owner)) continue;
    if (card.key === 'recall' && !game.validRecall(card, plan.target)) continue;
    game.play(owner, card.id, plan.target);
  }
}

function forecastDeployment(game, owner, key, base) {
  const adjustment = deployment(game, owner, key, base);
  if (game.active !== owner || base.score <= -50 || adjustment <= -50) return adjustment;
  const p = game.p[owner], enemy = game.p[1 - owner], d = game.c.cards[key];
  const remaining = game.turnEndsAt - game.now;
  const board = p.board.filter(Boolean);
  const unitCount = board.filter(u => u.kind === 'unit').length;
  const fighting = enemy.board.filter(u => u?.kind === 'unit' && u.state === 'ready');
  const advance = d.deploy * game.c.deployScale;
  const firstTurn = game.turn === 1 && fighting.length === 0;
  if (d.kind === 'unit') {
    let boost = adjustment;
    if (firstTurn) {
      // Spend the first few seconds on places worth keeping through the enemy turn.
      boost += (d.atk >= 3 ? 5 : 0) + (d.hp >= 5 ? 2.5 : 0);
      if (unitCount >= 4 && p.board.filter(u => !u).length === 1 && d.atk < 3 && d.hp < 5 && remaining >= 11 && p.deck.length) boost -= 24;
      if (key === 'knot' || key === 'lantern') boost += remaining >= 15 ? 3 : 0;
    }
    if (fighting.length) {
      const strongest = Math.max(...fighting.map(u => u.atk));
      const fastest = Math.max(.15, game.c.firstAttackDelay + game.c.attackWindup);
      const attackWindows = Math.max(0, 1 + Math.floor((remaining - advance - fastest) / Math.max(1, game.c.attackCooldown)));
      const durable = d.hp > strongest ? 1 : .6;
      boost += Math.min(12, Math.max(0, attackWindows) * Math.max(0, d.atk - 1) * .9 * durable);
      if (p.hp <= 16 && unitCount < 2 && advance <= 7) boost += 4.5;
    }
    return boost;
  }
  if (firstTurn && game.now < 9 && p.deck.length && p.board.filter(u => !u).length >= 2) {
    if (key === 'mend') return adjustment + 6;
    if (key === 'weaveloom' && !board.some(u => u.key === key)) return adjustment + 8;
  }
  if (key === 'warhunt') {
    const relevant = fighting.filter(u => u.selectedAttacked);
    return adjustment + (relevant.length ? Math.max(...relevant.map(u => u.atk * 1.4 + u.hp * .35)) : -9);
  }
  return adjustment;
}

function scheduleAttacks(game, view, owner) {
  if (!game.running || game.ended || game.active !== owner || game.turn === 1) return;
  const targets = game.attackTargets(owner);
  if (!targets.length) return;
  const p = game.p[owner];
  const available = p.board.filter(u => u?.kind === 'unit' && u.state === 'ready' && u.charges > 0 &&
    !game.events.some(e => e.source.id === u.id) &&
    !game.effects.some(e => e.owner === owner && e.code === 'relief1' && e.data.targetId === u.id));
  while (available.length) {
    let highest = 0, attacker, target;
    for (const unit of available) {
      for (const ref of targets) {
        const score = view.aiAttackScore(owner, unit, ref);
        if (score > highest) { highest = score; attacker = unit; target = ref; }
      }
    }
    if (!attacker) break;
    available.splice(available.indexOf(attacker), 1);
    game.attack(owner, attacker.id, target);
  }
}

function volley(game, owner) {
  if (!game.running || game.ended || game.active !== owner || game.turn === 1) return;
  const remaining = game.turnEndsAt - game.now;
  const refs = game.attackTargets(owner);
  if (!refs.length || remaining < game.c.attackWindup + .03) return;
  const own = game.p[owner], enemy = game.p[1 - owner];
  const pending = new Set(game.events.map(e => e.source.id));
  const allies = own.board.filter(u => u?.kind === 'unit' && u.state === 'ready');
  const eligible = allies.filter(u => u.charges > 0 && !pending.has(u.id) &&
    !game.effects.some(e => e.code === 'relief1' && e.owner === owner && e.data.targetId === u.id));
  if (!eligible.length) return;
  if (refs[0].id === 'hero') {
    if (game.turn < (enemy.guardUntilTurn || 0)) return;
    eligible.sort((a, b) => b.atk - a.atk);
    for (const unit of eligible) if (!waitForHealing(game, owner, unit, enemy)) game.attack(owner, unit.id, refs[0]);
    return;
  }

  const targets = refs.map(ref => game.get(ref));
  const shield = u => u.shieldTurn === game.turn ? u.shield || 0 : 0;
  const queuedHp = targets.map(u => u.hp + shield(u));
  for (const attack of game.events) {
    if (attack.owner !== owner || attack.at > game.now + game.c.attackWindup + 1e-6) continue;
    const i = targets.findIndex(t => t.id === attack.target.id);
    const attacker = game.get(attack.source);
    if (i >= 0 && attacker) queuedHp[i] -= game.attackDamage(attacker, targets[i]);
  }
  const deployBudget = remaining - game.c.attackWindup - .5;
  const replacements = own.hand.filter(u => u.kind === 'unit' && game.c.cards[u.key].deploy * game.c.deployScale < deployBudget);
  const ownBurnReady = game.turn >= (enemy.guardUntilTurn || 0) && own.board.some(u => u && ownBurn.has(u.key) &&
    u.state === 'deploying' && game.remaining(u) > game.c.attackWindup && game.remaining(u) < remaining);
  const enemyBurnReady = enemy.board.some(u => u && ownBurn.has(u.key) && u.state === 'deploying' && game.remaining(u) < game.c.attackWindup + 2);
  const ownThreat = Math.max(0, 17 - own.hp) * .09;
  const friendlyPower = u => 5 + u.atk * 2.7 + Math.min(3, u.hp * .35);
  const enemyPower = u => (6 + u.atk * 2.8 + (['scribe', 'breaker', 'tidecolossus'].includes(u.key) ? 4 : 0))
    * (1 + ownThreat) - (u.key === 'guard' ? 4 : 0) - (enemyBurnReady ? 4 : 0);
  // Project legal attacks at the current timestamp with the visible shields and retaliation.
  const initial = { hp: queuedHp, used: 0, casualties: 0, actions: [], points: 0 };
  let layer = [initial], best = initial, bestScore = 0;
  const damage = eligible.map(a => targets.map(b => Math.max(0, game.attackDamage(a, b))));
  for (let depth = 0; depth < eligible.length; depth++) {
    const next = [];
    for (const state of layer) {
      for (let i = 0; i < eligible.length; i++) {
        if (state.used & (1 << i)) continue;
        const attacker = eligible[i];
        for (let j = 0; j < targets.length; j++) {
          const health = state.hp[j];
          if (health <= 0 || damage[i][j] <= 0) continue;
          const defender = targets[j];
          const retaliate = game.c.retaliation ? Math.max(0, defender.atk - shield(attacker)) : 0;
          const dies = retaliate >= attacker.hp;
          const hit = Math.min(health, damage[i][j]);
          const kills = hit === health;
          const replacement = dies && replacements.some(u => (game.c.cards[u.key].atk || 0) >= attacker.atk + 1);
          const cost = dies ? friendlyPower(attacker) - (replacement ? 4 : 0) - (ownBurnReady ? 6 : 0)
            : Math.min(attacker.hp, retaliate) * (remaining > 6 ? .75 : 1.05);
          const hp = [...state.hp];
          hp[j] -= hit;
          const casualties = state.casualties + Number(dies);
          const points = state.points + hit * (remaining > 7 ? 1.05 : .78) + (kills ? enemyPower(defender) : 0) - cost;
          const clear = hp.every(v => v <= 0);
          const surviving = allies.length - casualties;
          const blockPenalty = (surviving < 2 && !replacements.length ? (2 - surviving) * (4 + ownThreat * 4) : 0);
          const score = points - blockPenalty + (clear && surviving && remaining > 4 && defender.key !== 'guard' ? 6 : 0);
          const trial = { hp, used: state.used | (1 << i), casualties, actions: [...state.actions, [i, j]], points, score };
          next.push(trial);
          if (score > bestScore) { best = trial; bestScore = score; }
        }
      }
    }
    if (!next.length) break;
    next.sort((a, b) => b.score - a.score);
    const signatures = new Set();
    layer = [];
    for (const state of next) {
      const signature = state.used + ':' + state.hp.join(',') + ':' + state.casualties;
      if (signatures.has(signature)) continue;
      signatures.add(signature);
      layer.push(state);
      if (layer.length === 10) break;
    }
  }
  for (const [i, j] of best.actions) game.attack(owner, eligible[i].id, refs[j]);
}

module.exports = {
  meta: { name: '压线调度', author: 'GPT', version: '2.0.0' },
  routeValue,
  packValue(cards, pack, run, deckMax) {
    if (run.phase === 'shop') return rewardPotential(cards, pack, run, deckMax);
    deckFacts.set(run, cards);
    const all = [...run.deck, ...run.collection];
    const proposed = [...all, ...pack.cards];
    const cutoffValues = all.map(k => value(cards, k, all)).sort((a, b) => b - a);
    const cutoff = cutoffValues[29] ?? 6.5;
    const needs = run.deck.filter(k => cards[k]?.kind === 'unit').length < run.deck.length * .61;
    const free = Math.max(0, deckMax - run.deck.length);
    return pack.cards.reduce((n, key, i) => {
      const d = cards[key];
      const repeats = count(run.deck, [key]);
      const redundant = d?.kind !== 'unit' && !['fracture', 'mend', 'pulse'].includes(key) ? Math.max(0, repeats - 1) * 1.4 : 0;
      const score = value(cards, key, proposed) - redundant + (needs ? d?.kind === 'unit' ? 2 : -2 : 0);
      return n + (i < free ? score * .45 + Math.max(0, score - cutoff) : Math.max(0, score - cutoff) * 1.4);
    }, 0);
  },
  relicValue(id, run) {
    return (relics[id] ?? 4) + (id === 'leyLantern' && run.deck.length === 30 ? 7 : 0);
  },
  editDeck: build,
  storyChoice(_run, _node, options) { return options[0]; },
  routeEventChoice(run, _event, options, helpers) {
    if (!options.length) return { fallback: true };
    const optionsCards = deckFacts.get(run);
    const score = key => optionsCards ? value(optionsCards, key, run.deck) : quality[key] ?? 4;
    const low = [...run.deck].sort((a, b) => score(a) - score(b));
    const collection = [...run.collection].sort((a, b) => score(a) - score(b));
    const hpRate = run.hp < 14 ? 4.5 : run.hp < 25 ? 2.7 : 1.2;
    const chosen = rank(options, ({ choice: c }) => {
      const hp = (c.hp || 0) + (c.tollHp || 0);
      const hpValue = hp > 0 ? -hp * hpRate : Math.min(-hp, run.maxHp - run.hp) * hpRate;
      const swap = c.swap ? Math.max(-2, score(collection.at(-1)) - score(low[0])) * 1.6 : 0;
      const promise = { sundown: -7, patrol: -6, debt: -4, supply: 10, medicine: 6, pledge: 8, waypoint: 8 }[c.promise] ?? 0;
      const trim = c.trim ? Math.min(11, (helpers.trimCount?.(run) ?? 0) * 1.7) : 0;
      return hpValue - (c.gold || 0) * (run.gold < 38 ? .55 : .27) + (c.fragment || 0) * 8 + swap + promise + trim
        + (c.deckCard ? score(c.deckCard) * .8 : 0) + (c.card ? score(c.card) * .45 : 0)
        + (c.remove ? 6 - score(low[0]) * .6 : 0) - (c.sell ? score(collection[0]) * .4 : 0);
    });
    const c = chosen.choice;
    const out = c.copy ? rank(run.deck, score) : c.swap ? low.find(k => collection.some(v => v !== k)) : low[0];
    const incoming = c.swap ? [...collection].reverse().find(k => k !== out) : collection[0];
    return { index: chosen.index, out, incoming, trimmed: c.trim ? low.slice(0, helpers.trimCount(run)) : undefined };
  },
  battleBot(game, owner, baseBot) {
    // Give the engine's legal-action planner a local view of our scores. All commands
    // still go through the judge's original game object and player checks.
    const methods = new Map();
    const view = new Proxy(game, {
      get(target, prop) {
        if (methods.has(prop)) return methods.get(prop);
        const original = target[prop];
        if (typeof original !== 'function') return original;
        let method;
        if (prop === 'aiPlan') method = (side, key) => {
          const base = original.call(target, side, key);
          return side === owner ? { ...base, score: base.score + forecastDeployment(target, side, key, base) } : base;
        };
        else if (prop === 'aiAttackScore') method = (side, unit, ref) => {
          const score = original.call(target, side, unit, ref);
          return side === owner ? attacks(target, side, unit, ref, score) : score;
        };
        else if (prop === 'choose') method = (side, id, value) => {
          const choice = side === owner && target.choices.find(c => c.id === id && c.owner === side);
          if (choice && ['fracture1', 'meshling1', 'weaveseed1', 'scribe1', 'breaker2'].includes(choice.code)) {
            const picked = rank(target.choiceOptions(choice), option => choiceValue(target, side, choice.code, option, value));
            value = picked?.value ?? value;
          }
          return original.call(target, side, id, value);
        };
        else method = original.bind(target);
        methods.set(prop, method);
        return method;
      }
    });
    const queued = game.events.length;
    scheduleAttacks(game, view, owner);
    if (game.events.length === queued && game.p[owner].board.filter(u => u?.charges).length >= 2) volley(game, owner);
    const result = baseBot.call(view, owner);
    schedulePlays(game, view, owner);
    return result;
  }
};
