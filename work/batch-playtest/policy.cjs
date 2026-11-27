const relicPriority = { dream: 15, banner: 14, ember: 10, clock: 9, return: 8, coin: 7, sketch: 6, exile: 5 };
const groups = [
  { keys: ['meshling', 'filament', 'weaveloom'], partners: ['knot', 'weaveseed', 'weaveanchor', 'shell'] },
  { keys: ['weaveseed'], partners: ['spark', 'filament', 'shell', 'meshling', 'weaveanchor'] },
  { keys: ['hell', 'furnace', 'cinderkeeper', 'soulkiln'], partners: ['imp', 'sacrifice', 'rebirth', 'ashvessel', 'ashharvester'] },
  { keys: ['reignite', 'amulet'], partners: ['hell', 'furnace', 'ashvessel', 'ashharvester'] },
  { keys: ['command', 'breaker', 'snowdispatch', 'relief'], partners: ['vanguard', 'medic', 'veteran', 'relayrider', 'quartermaster', 'rearguard', 'bulwark'] },
  { keys: ['recorder', 'borrowed', 'archive'], partners: ['delaynote', 'ceasefire', 'seal', 'recorder'] }
];
const standalone = { spark: 2, shell: 3, knot: 3, pulse: 7, fracture: 8, mend: 5, weaveseed: 2, guard: 5, broker: -4 };
const count = (deck, keys) => deck.filter(key => keys.includes(key)).length;

function cardScore(cards, key, deck) {
  const card = cards[key];
  let score = card.kind === 'unit'
    ? 4 + card.atk * .8 + card.hp * .6 - card.deploy * .25
    : 4 - card.deploy * .16;
  score += standalone[key] || 0;
  for (const { keys, partners } of groups) {
    if (keys.includes(key)) score += Math.min(5, count(deck, partners) * .55) - (count(deck, partners) < 3 ? 4 : 0);
    if (partners.includes(key)) score += Math.min(2, count(deck, keys) * .35);
  }
  const copies = count(deck, [key]);
  return score - Math.max(0, copies - (key === 'mend' ? 2 : 3)) * (key === 'pulse' ? .7 : 1.25);
}

function packScore(cards, pack, deck, cap) {
  const trial = [...deck];
  let score = 0;
  for (const key of pack) {
    const value = cardScore(cards, key, [...trial, ...pack.filter(k => k !== key)]);
    score += trial.length < cap ? value : value * .2;
    trial.push(key);
  }
  return score;
}

function trimDeck(cards, deck, collection, min) {
  const pool = [...deck, ...collection];
  const picked = [];
  const target = Math.min(pool.length, Math.max(min, 33));
  while (picked.length < target) {
    const unitCount = picked.filter(k => cards[k].kind === 'unit').length;
    const fastCount = picked.filter(k => cards[k].kind === 'unit' && cards[k].deploy <= 7).length;
    const score = key => {
      const unit = cards[key].kind === 'unit';
      return cardScore(cards, key, picked)
        + (unit && unitCount < 16 ? 3.5 : 0)
        + (unit && cards[key].deploy <= 7 && fastCount < 10 ? 2.5 : 0);
    };
    const best = pool.reduce((a, k, i) => score(k) > score(pool[a]) ? i : a, 0);
    picked.push(pool.splice(best, 1)[0]);
  }
  return [picked, pool];
}

function installBattlePolicy(Game, policies) {
  const { bot, aiPlan, attack, choose } = Game.prototype;
  const smart = game => policies.get(game) === 'smart';

  Game.prototype.aiPlan = function(owner, key) {
    const plan = aiPlan.call(this, owner, key);
    if (owner !== 0 || !smart(this) || plan.comboPlan) return plan;
    const { p, budget, field, ready } = this.aiView(owner);
    const d = this.c.cards[key], enemy = this.p[1];
    const time = d.deploy * this.c.deployScale;
    const missing = p.maxHp - p.hp;
    const opponents = enemy.board.filter(u => u?.kind === 'unit' && u.hp > 0);
    const allies = field.filter(u => u.kind === 'unit');
    const score = value => ({ ...plan, score: value });
    if (time > budget - .12) {
      const canAccelerate = d.kind === 'unit' && time <= budget + 1.8 && field.some(u =>
        u.state === 'deploying' && ['meshling', 'filament', 'weaveloom'].includes(u.key)
        && this.remaining(u) + this.c.responseWindow < budget);
      return score(canAccelerate ? 3 : -100);
    }
    if (d.kind === 'unit') {
      const pressure = opponents.reduce((sum, u) => sum + u.atk, 0);
      return score(8 + d.atk * 1.3 + d.hp * .75 - time * .37 + (!allies.length ? 5 : 0)
        + (key === 'shell' && missing >= 2 ? 3 : 0) + (key === 'knot' ? 3 : 0)
        + (key === 'weaveseed' && p.grave.some(u => u.kind === 'unit' && this.c.cards[u.key].faction === 'weave' && this.c.cards[u.key].deploy <= 7) ? 4 : 0)
        + (['meshling', 'filament'].includes(key) && field.some(u => u.state === 'deploying' && this.remaining(u) > time + 1) ? 3 : 0)
        + (d.hp > 4 && pressure >= 9 ? 2 : 0));
    }
    if (key === 'mend') return score(p.deck.length && (missing >= 2 || p.hand.length <= 2) ? 10 + Math.min(3, missing) * 2 : missing ? 5 : -10);
    if (key === 'pulse' || key === 'fracture') {
      const damage = key === 'pulse' ? 3 : 4;
      const target = key === 'pulse' ? [...opponents].sort((a,b) => a.hp - b.hp || a.id - b.id)[0] : [...opponents].sort((a,b) => (b.hp <= damage) - (a.hp <= damage) || b.atk - a.atk)[0];
      const pendingRemoval = field.filter(u => u.state === 'deploying' && u.key === key).length;
      if (!target) return score(key === 'pulse' && (enemy.guardUntilTurn || 0) <= this.turn && (enemy.hp <= 2 || ready.length >= 2 && budget < 8) ? 19 : -20);
      return score((target.hp <= damage ? 16 : 8) + target.atk - pendingRemoval * 5 + (!ready.length ? 2 : 0));
    }
    if (key === 'weaveloom') {
      if (!this.canUse({ owner, key }, 1, 'name')) return score(-20);
      return score(p.deck.length ? (field.some(u => u.state === 'deploying' && this.remaining(u) > time + 1) ? 13 : 7) : -20);
    }
    if (d.faction === 'neutral' && /inscription/i.test(key) && !allies.length) return score(-20);
    return plan;
  };

  Game.prototype.attack = function(owner, id, target) {
    if (owner !== 0 || !smart(this)) return attack.call(this, owner, id, target);
    const attacker = this.sourceOnField(id);
    if (!attacker?.charges || this.events.some(e => e.source.id === id)
        || this.aiView(owner).budget < this.c.attackWindup + .05) return false;
    const allies = this.p[owner].board.filter(u => u?.kind === 'unit' && u.state === 'ready');
    const ranked = this.aiPick(this.attackTargets(owner), ref => {
      const t = this.get(ref);
      if (ref.id === 'hero') return this.turn < (t.guardUntilTurn || 0) ? -100 : 100;
      const pending = this.events.filter(e => e.target.id === t.id);
      const incoming = pending.reduce((n, e) => n + (this.get(e.source)?.atk || 0), 0);
      const shield = t.shieldTurn === this.turn ? t.shield || 0 : 0;
      const health = t.hp + shield - incoming;
      if (health <= 0) return -100;
      const retaliation = Math.max(0, t.atk - (attacker.shieldTurn === this.turn ? attacker.shield || 0 : 0));
      const dies = retaliation >= attacker.hp;
      const kill = attacker.atk >= health;
      const support = allies.filter(u => u.id !== id && !this.events.some(e => e.source.id === u.id)
        && (u.charges || u.rechargeAt <= this.now + 2)).reduce((n, u) => n + u.atk, 0);
      if (!kill && dies && attacker.atk + support < health) return -100;
      const reusable = this.aiView(owner).budget >= this.c.attackCooldown + 2 * this.c.attackWindup;
      return (kill ? 22 : 0) + t.atk * 2.7 + (t.state === 'ready' ? 3 : 0)
        + (!kill && support + attacker.atk >= health ? 6 : 0) + (reusable && !dies ? 3 : 0)
        - (dies ? 6 + attacker.atk * 1.2 : retaliation * .8) - Math.max(0, attacker.atk - health) * .7
        - (t.key === 'guard' && this.attackTargets(owner).length > 1 ? 5 : 0);
    });
    return ranked?.score > 0 ? attack.call(this, owner, id, ranked.x) : false;
  };

  Game.prototype.choose = function(owner, id, value) {
    const c = smart(this) && owner === 0 ? this.choices.find(x => x.id === id && x.owner === owner) : null;
    if (c && ['fracture1', 'weaveseed1', 'meshling1'].includes(c.code)) {
      const ranked = this.aiPick(this.choiceOptions(c), opt => {
        const t = this.controlSource(opt.targetId);
        if (c.code === 'fracture1') return (t.hp <= 4 ? 16 : 0) + t.atk * 2 + (t.state === 'deploying' ? 3 : 0);
        if (c.code === 'weaveseed1') return cardScore(this.c.cards, t.key, this.p[0].hand.map(u => u.key))
          + (t.key === 'shell' && this.p[0].hp < this.p[0].maxHp - 1 ? 5 : 0);
        const remaining = this.remaining(t), budget = this.aiView(0).budget;
        return (remaining > budget && remaining - 2 <= budget ? 20 : 0) + remaining;
      });
      if (ranked) value = ranked.x.value;
    }
    return choose.call(this, owner, id, value);
  };

  Game.prototype.bot = function(owner) {
    const result = bot.call(this, owner);
    if (owner !== 0 || !smart(this) || this.active !== owner || this.ended) return result;
    for (const u of this.p[0].board) {
      if (u?.kind === 'unit' && u.state === 'ready' && u.charges && !this.effects.some(e => e.code === 'relief1' && e.data.targetId === u.id))
        this.attack(owner, u.id);
    }
    return result;
  };
}

module.exports = { cardScore, packScore, trimDeck, relicPriority, installBattlePolicy };
