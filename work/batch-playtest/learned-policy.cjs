const { cardScore, relicPriority } = require('./policy.cjs');
const { cardFaction } = require('./draft.cjs');

const factions = ['weave', 'ember', 'snowline', 'shadow', 'neutral'];
const names = [
  ...factions.flatMap(f => ['draft.', 'combat.'].map(prefix => prefix + f)),
  'draft.attack', 'draft.health', 'draft.speed', 'draft.unit', 'draft.synergy', 'draft.duplicates',
  'combat.attack', 'combat.health', 'combat.speed', 'combat.unit', 'combat.pressure', 'combat.healing',
  'attack.kill', 'attack.survive', 'attack.damage', 'attack.threat', 'attack.engine',
  ...['battle', 'elite', 'boss', 'rest', 'camp', 'chest', 'shop'].map(k => 'route.' + k),
  'route.healing', 'route.gold', 'route.collection', 'shop.value', 'camp.size',
  ...Object.keys(relicPriority).map(k => 'relic.' + k)
];
const initial = () => Object.fromEntries(names.map(name => [name, 0]));
const weight = (model, name) => model[name] || 0;

function cardValue(cards, key, deck, model) {
  const c = cards[key], faction = cardFaction(cards, key);
  const similar = deck.filter(k => cardFaction(cards, k) === faction).length / Math.max(1, deck.length);
  const copies = deck.filter(k => k === key).length;
  return cardScore(cards, key, deck) + weight(model, 'draft.' + faction)
    + weight(model, 'draft.attack') * (c.atk || 0) / 5
    + weight(model, 'draft.health') * (c.hp || 0) / 5
    + weight(model, 'draft.speed') * (10 - c.deploy) / 10
    + weight(model, 'draft.unit') * Number(c.kind === 'unit')
    + weight(model, 'draft.synergy') * similar
    + weight(model, 'draft.duplicates') * Math.min(5, copies);
}

function packValue(cards, pack, run, cap, model) {
  const trial = [...run.deck];
  let score = 0;
  for (const key of pack) {
    score += cardValue(cards, key, trial, model) * (trial.length < cap ? 1 : .2);
    trial.push(key);
  }
  return score;
}

function editDeck(cards, run, settings, model) {
  const pool = [...run.deck, ...run.collection], deck = [];
  const target = Math.min(pool.length, settings.deckMax,
    Math.max(settings.deckMin, 33 + Math.round(weight(model, 'camp.size') * 2)));
  while (deck.length < target) {
    const units = deck.filter(k => cards[k].kind === 'unit').length;
    const fast = deck.filter(k => cards[k].kind === 'unit' && cards[k].deploy <= 7).length;
    const cache = new Map();
    const score = key => {
      if (!cache.has(key)) cache.set(key, cardValue(cards, key, deck, model)
        + (cards[key].kind === 'unit' && units < 16 ? 3.5 : 0)
        + (cards[key].kind === 'unit' && cards[key].deploy <= 7 && fast < 10 ? 2.5 : 0));
      return cache.get(key);
    };
    let best = 0;
    for (let i = 1; i < pool.length; i++) if (score(pool[i]) > score(pool[best])) best = i;
    deck.push(pool.splice(best, 1)[0]);
  }
  return [deck, pool];
}

function routeValue(node, run, settings, model) {
  const missing = run.maxHp - run.hp;
  const base = { rest: missing >= 9 ? 20 + missing : 1, camp: run.deck.length > 36 ? 20 : 8,
    chest: 17, shop: run.gold >= settings.shopBase ? 12 : 2, battle: 8,
    elite: run.hp < 28 ? -15 : 3, boss: 0 }[node.type];
  return base + weight(model, 'route.' + node.type) * 3
    + (node.type === 'rest' ? weight(model, 'route.healing') * missing : 0)
    + (node.type === 'shop' ? weight(model, 'route.gold') * run.gold / 10 : 0)
    + (node.type === 'camp' ? weight(model, 'route.collection') * run.collection.length : 0);
}

const relicValue = (id, model) => (relicPriority[id] || 0) + weight(model, 'relic.' + id) * 3;

// Only the player receives learned scores. Enemy hidden zones and future routes are never inspected.
function installLearnedPolicy(Game) {
  const models = new WeakMap(), basePlan = Game.prototype.aiPlan, baseAttack = Game.prototype.aiAttackScore;
  Game.prototype.aiPlan = function(owner, key) {
    const plan = basePlan.call(this, owner, key), model = models.get(this);
    if (owner !== 0 || !model || !Number.isFinite(plan.score) || plan.score <= -50) return plan;
    const c = this.c.cards[key], player = this.p[0];
    const faction = cardFaction(this.c.cards, key);
    const pressure = this.p[1].board.filter(u => this.isDeployedMonster(u)).reduce((n, u) => n + u.atk, 0);
    const score = plan.score + weight(model, 'combat.' + faction)
      + weight(model, 'combat.attack') * (c.atk || 0) / 5
      + weight(model, 'combat.health') * (c.hp || 0) / 5
      + weight(model, 'combat.speed') * (10 - c.deploy) / 10
      + weight(model, 'combat.unit') * Number(c.kind === 'unit')
      + weight(model, 'combat.pressure') * Number(c.kind === 'unit') * Math.min(2, pressure / 10)
      + weight(model, 'combat.healing') * Number(['shell', 'mend', 'medic'].includes(key))
        * (player.maxHp - player.hp) / player.maxHp;
    return { ...plan, score };
  };
  Game.prototype.aiAttackScore = function(owner, unit, ref) {
    const score = baseAttack.call(this, owner, unit, ref), model = models.get(this);
    if (owner !== 0 || !model || score <= -50 || ref.id === 'hero') return score;
    const target = this.get(ref);
    if (!target) return score;
    const shield = target.shieldTurn === this.turn ? target.shield || 0 : 0;
    const kill = this.attackDamage(unit, target) >= target.hp + shield;
    const survive = unit.hp + (unit.shieldTurn === this.turn ? unit.shield || 0 : 0) > target.atk;
    return score + weight(model, 'attack.kill') * Number(kill)
      + weight(model, 'attack.survive') * Number(survive)
      + weight(model, 'attack.damage') * Math.min(target.hp, this.attackDamage(unit, target)) / 5
      + weight(model, 'attack.threat') * target.atk / 5
      + weight(model, 'attack.engine') * Number(['breaker', 'armschampion', 'patrol', 'scribe'].includes(unit.key));
  };
  return models;
}

module.exports = { names, initial, cardValue, packValue, editDeck, routeValue, relicValue, installLearnedPolicy };
