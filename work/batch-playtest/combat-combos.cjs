function installCombatCombos(Game, enabled) {
  const { aiPlan, aiMillScore, bot, choose, reigniteOptions, attack } = Game.prototype;
  const longDeployments = ['breaker', 'command', 'demon', 'veteran'];
  const cleanTarget = (game, card, owner, lead) => {
    const left = game.remaining(card) - lead;
    const budget = game.aiView(owner).budget - lead;
    if (card.owner !== owner) return left > 0 && left < 3 ? (3 - left) * 2 : -100;
    if (left <= 3 || budget < 3.1 || card.key === 'hell') return -100;
    const opponent = game.p[1 - owner].board.filter(Boolean);
    const sweep = card.key === 'breaker' && !game.p[owner].breakerSweepUsed;
    return Math.min(15, left - 3) + (left > budget ? 7 : 0)
      + (sweep && opponent.length ? 8 : 0) + (card.key === 'command' && budget > 9 ? 4 : 0);
  };

  Game.prototype.aiPlan = function(owner, key) {
    const plan = aiPlan.call(this, owner, key);
    if (!enabled(this, owner) || this.active !== owner) return plan;
    const { p, field, budget } = this.aiView(owner);
    const card = this.c.cards[key];
    const time = card.deploy * this.c.deployScale;
    const response = this.c.responseWindow;
    const score = value => ({ ...plan, score: value, comboPlan: true });
    const handHas = key => p.hand.some(u => u.key === key);
    const fieldHas = key => field.some(u => u.key === key);
    const enemyUnits = this.p[1 - owner].board.filter(u => u?.kind === 'unit');
    const offbeatReady = this.canUse({owner, key: 'offbeat'}, 1, 'name');

    if (key === 'offbeat') {
      if (!offbeatReady || fieldHas(key)) return score(-100);
      const best = this.aiPick(this.field().filter(u => u.state === 'deploying'),
        u => cleanTarget(this, u, owner, time + response + this.c.botInterval));
      return score(best?.score > 0 ? 13 + best.score : -100);
    }
    if (longDeployments.includes(key)) {
      const sweep = key === 'breaker' && !p.breakerSweepUsed && enemyUnits.length > 0;
      const value = key === 'breaker' && !sweep ? 16 : 27;
      const completesAfterCombo = budget > this.c.cards.offbeat.deploy * this.c.deployScale
        + this.c.botInterval * 2 + response * (key === 'breaker' ? 2 : 1) + 3;
      if (offbeatReady && handHas('offbeat') && !fieldHas('offbeat') && !fieldHas(key)
          && p.board.filter(u => !u).length >= 2 && completesAfterCombo) return score(value);
      if (time > budget) return score(-100);
    }
    if (key === 'hell') {
      if (time + response >= budget || fieldHas(key) || !this.canUse({ owner, key }, 2, 'name')) return score(-100);
      const buffer = Math.min(time, 9);
      const mills = ['imp', 'cinderkeeper', 'soulkiln'].filter(k => handHas(k)
        || field.some(u => u.key === k && u.state === 'deploying' && this.remaining(u) + response <= buffer));
      return score(8 + Math.min(3, this.graveCount[owner]) * 3 + mills.length * 4);
    }
    if (key === 'reignite') {
      if (time >= budget || fieldHas(key)) return score(-100);
      const exiled = this.exiled.filter(u => u.owner === owner && this.isEmberCard(u)).length;
      const fodder = p.hand.some(u => ['imp', 'sacrifice', 'rebirth', 'ashvessel'].includes(u.key));
      return score(exiled >= 4 ? 18 : fodder && !fieldHas('hell') ? 15 : 7);
    }
    if (['imp', 'cinderkeeper', 'soulkiln'].includes(key) && time + response < budget
        && fieldHas('hell') && p.deck.some(u => u.kind === 'unit' && this.isEmberCard(u))) {
      return score(Math.max(plan.score, this.canUse({ owner, key }, key === 'cinderkeeper' ? 1 : 2, 'name') ? 23 : 12));
    }
    return plan;
  };

  Game.prototype.aiMillScore = function(owner, unit) {
    const base = aiMillScore.call(this, owner, unit);
    if (!enabled(this, owner) || unit.key !== 'ashvessel') return base;
    const p = this.p[owner];
    return p.grave.some(u => u.key === 'hell') && this.canUse(unit, 1, 'name')
      && p.hand.length < this.c.handLimit ? Math.max(20, base) : base;
  };

  Game.prototype.choose = function(owner, id, value) {
    if (enabled(this, owner)) {
      const c = this.choices.find(x => x.id === id && x.owner === owner);
      if (c?.code === 'offbeat1' || c?.code === 'ashvessel1') {
        const ranked = this.aiPick(this.choiceOptions(c), option => {
          const target = this.controlSource(option.targetId);
          if (c.code === 'offbeat1') return cleanTarget(this, target, owner, this.c.responseWindow);
          return ({ hell: 20, reignite: 15, soulkiln: 10, furnace: 9 })[target.key] || 0;
        });
        if (!ranked || ranked.score < 0) {
          this.skip(owner, id);
          return false;
        }
        value = ranked.x.value;
      }
    }
    return choose.call(this, owner, id, value);
  };

  Game.prototype.reigniteOptions = function(owner, id) {
    const options = reigniteOptions.call(this, owner, id);
    if (!enabled(this, owner)) return options;
    const priority = { reignite: 12, hell: 11, imp: 10, cinderkeeper: 9, sacrifice: 8, rebirth: 8, ashvessel: 8 };
    return options.sort((a, b) => (priority[b.key] || 0) - (priority[a.key] || 0) || a.id - b.id);
  };

  Game.prototype.bot = function(owner) {
    if (enabled(this, owner) && this.running && !this.ended && this.active === owner && this.turn > 1) {
      const { field, ready, budget } = this.aiView(owner);
      const enemy = this.p[1 - owner];
      const windup = this.c.attackWindup;
      const fireClosesIn = Math.min(...field.filter(u => u.key === 'hell' && u.state === 'deploying')
        .filter(u => this.canUse(u, 2, 'name')).map(u => this.remaining(u)));
      const burns = fireClosesIn > windup && fireClosesIn + this.c.responseWindow < budget
        && this.turn >= (enemy.guardUntilTurn || 0) && enemy.hp <= (this.graveCount[owner] + 1) * 3 + 9;
      const needsExile = field.some(u => u.key === 'reignite' && this.canUse(u, 1, 'name'));
      if (budget > windup + this.c.responseWindow && (burns || needsExile)) {
        for (const u of ready) {
          if (!['imp', 'sacrifice', 'rebirth', 'ashvessel'].includes(u.key) || !u.charges) continue;
          const payoff = u.key === 'imp' || (u.key === 'ashvessel'
            ? this.canUse(u, 1, 'name') && this.p[owner].grave.some(card => card.kind === 'spell' && this.isEmberCard(card))
            : this.canUse(u, 2, 'name') && this.p[owner].deck.some(card => card.kind === (u.key === 'sacrifice' ? 'spell' : 'unit')));
          if (!burns && !payoff) continue;
          const target = this.aiPick(this.attackTargets(owner).filter(ref => {
            const target = this.get(ref);
            return ref.id !== 'hero' && target?.state === 'ready' && target.atk >= u.hp
              + (u.shieldTurn === this.turn ? u.shield || 0 : 0)
              && !this.events.some(e => e.target.id === target.id);
          }), ref => {
            const target = this.get(ref);
            return (target.hp <= u.atk ? 15 : 0) + target.atk - target.hp * .2;
          });
          if (target && attack.call(this, owner, u.id, target.x)) this.aiReason(owner, '主动送墓，衔接失控余火或余火再燃');
        }
      }
    }
    return bot.call(this, owner);
  };
}

module.exports = { installCombatCombos };
