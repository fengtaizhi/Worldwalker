const counters = () => ({
  copies: 0, opening: 0, draws: 0, searched: 0, recovered: 0, generated: 0,
  plays: 0, deployed: 0, exiled: 0, expiredDeploys: 0, sentToGrave: 0, returned: 0,
  effectsActivated: 0, effectsResolved: 0, attacks: 0, hits: 0, kills: 0,
  heroDamage: 0, unitDamage: 0, damageTaken: 0, heroHealing: 0,
  deploySecondsSaved: 0, deploySecondsAdded: 0, handAtEnd: 0
});

function installTelemetry(Game) {
  const active = new WeakMap();
  const row = (s, u) => {
    const id = u.owner + ':' + u.key;
    if (!s.cards.has(id)) s.cards.set(id, { side: u.owner, card: u.key, ...counters() });
    return s.cards.get(id);
  };
  const combo = (s, source, target, type) => {
    if (!source?.key || !target?.key || source.owner !== target.owner || source.sourceId === target.id) return;
    const id = JSON.stringify([source.owner, source.key, target.key, type]);
    if (!s.combos.has(id)) s.combos.set(id, { side: source.owner, source: source.key, target: target.key, type, count: 0 });
    s.combos.get(id).count++;
  };
  const wrap = (name, handler) => {
    const base = Game.prototype[name];
    Game.prototype[name] = function(...args) {
      const stats = active.get(this);
      return stats ? handler.call(this, stats, base, args) : base.apply(this, args);
    };
  };
  const logEvent = (s, game, type, data) => {
    if (s.trace) s.trace.push({ time: game.now, turn: game.turn, type, ...data });
  };
  const byHand = (name, field) => wrap(name, function(s, base, args) {
    const before = new Set(this.p[args[0]].hand.map(u => u.id));
    const result = base.apply(this, args);
    for (const u of this.p[args[0]].hand) {
      if (before.has(u.id)) continue;
      row(s, u)[field]++;
      s.handAdds.add(u.id);
      combo(s, s.effect, u, field);
      logEvent(s, this, field, { owner: u.owner, card: u.key, cardId: u.id, source: s.effect?.key });
    }
    return result;
  });
  byHand('draw', 'draws');
  byHand('search', 'searched');
  byHand('addGenerated', 'generated');
  wrap('play', function(s, base, args) {
    const u = this.p[args[0]].hand.find(x => x.id === args[1]);
    const result = base.apply(this, args);
    if (u && result) {
      row(s, u).plays++;
      logEvent(s, this, 'play', { owner: u.owner, card: u.key, cardId: u.id });
    }
    return result;
  });
  wrap('resolve', function(s, base, [u]) {
    const pending = u.state === 'deploying';
    const previous = s.arrival;
    s.arrival = pending ? { owner: u.owner, key: u.key, sourceId: u.id } : previous;
    let result;
    try { result = base.call(this, u); } finally { s.arrival = previous; }
    if (pending && u.state !== 'deploying') row(s, u).deployed++;
    return result;
  });
  for (const [name, stat, zone] of [['sendGrave','sentToGrave','grave'], ['banish','exiled','exiled'], ['bounce','returned','hand']]) {
    wrap(name, function(s, base, args) {
      const u = args[0], from = u && this.locate(u.id)?.zone;
      const expired = name === 'banish' && this.closing && u?.state === 'deploying';
      const already = zone === 'exiled' && this.exiled.some(x => x.id === u?.id);
      const result = base.apply(this, args);
      const moved = u && from !== zone && !already && (zone === 'exiled'
        ? this.exiled.some(x => x.id === u.id) : this.locate(u.id)?.zone === zone);
      if (moved) {
        row(s, u)[stat]++;
        if (expired) row(s, u).expiredDeploys++;
        if (name === 'bounce') s.handAdds.add(u.id);
        combo(s, s.effect, u, stat);
        logEvent(s, this, stat, { owner: u.owner, card: u.key, cardId: u.id, from, expired });
      }
      return result;
    });
  }
  wrap('activate', function(s, base, args) {
    const result = base.apply(this, args);
    if (args[0] && result) {
      row(s, args[0]).effectsActivated++;
      combo(s, s.effect || s.arrival, args[0], 'triggers');
    }
    return result;
  });
  wrap('resolveEffect', function(s, base, [e]) {
    const source = { owner: e.owner, key: e.key, sourceId: e.sourceId };
    const pending = this.field().filter(u => u.state === 'deploying').map(u => [u, u.readyAt]);
    const units = this.field().filter(u => u.kind === 'unit').map(u => [u, u.atk, u.maxHp, u.rechargeAt, u.attackIntervalReduction || 0]);
    const hp = this.p[e.owner].hp;
    const hand = new Set(this.p[e.owner].hand.map(u => u.id));
    const previousEffect = s.effect, previousHandAdds = s.handAdds;
    s.effect = source;
    s.handAdds = new Set();
    const data = row(s, source);
    data.effectsResolved++;
    try {
      const result = base.call(this, e);
      data.heroHealing += Math.max(0, this.p[e.owner].hp - hp);
      for (const [u, before] of pending) {
        if (u.state !== 'deploying' || !Number.isFinite(before) || !Number.isFinite(u.readyAt)) continue;
        const diff = u.readyAt - before;
        if (diff < 0) data.deploySecondsSaved -= diff;
        if (diff > 0) data.deploySecondsAdded += diff;
        if (diff < 0) combo(s, source, u, 'deployment_haste');
      }
      for (const [u, atk, maxHp, recharge, cooldown] of units) {
        if (u.state === 'ready' && (u.atk > atk || u.maxHp > maxHp || u.rechargeAt < recharge || (u.attackIntervalReduction || 0) > cooldown))
          combo(s, source, u, 'buff');
      }
      for (const u of this.p[e.owner].hand) {
        if (hand.has(u.id) || s.handAdds.has(u.id)) continue;
        row(s, u).recovered++;
        combo(s, source, u, 'recovered');
      }
      logEvent(s, this, 'effect', { owner: e.owner, card: e.key, code: e.code, sourceId: e.sourceId, data: e.data });
      return result;
    } finally {
      s.effect = previousEffect;
      for (const id of s.handAdds) previousHandAdds.add(id);
      s.handAdds = previousHandAdds;
    }
  });
  wrap('attack', function(s, base, args) {
    const u = this.sourceOnField(args[1]);
    const result = base.apply(this, args);
    if (result && u) {
      row(s, u).attacks++;
      const hit = this.events.find(e => e.source.id === u.id);
      logEvent(s, this, 'attack', { owner: u.owner, card: u.key, cardId: u.id, target: hit?.target });
    }
    return result;
  });
  wrap('battleDamage', function(s, base, args) {
    const hit = this.combatHits.at(-1), attacker = args[2], previous = s.attacker;
    if (hit?.source.id === attacker?.id && hit?.id !== s.lastHit) {
      s.lastHit = hit.id;
      row(s, attacker).hits++;
    }
    s.attacker = attacker;
    try { return base.apply(this, args); } finally { s.attacker = previous; }
  });
  wrap('damage', function(s, base, args) {
    const t = args[0], hp = t?.hp;
    const result = base.apply(this, args);
    const amount = Math.min(Math.max(hp, 0), hp - t?.hp);
    if (!(amount > 0)) return result;
    const attacker = s.attacker || s.effect;
    if (t.key) row(s, t).damageTaken += amount;
    if (attacker?.key && attacker.owner !== t.owner) {
      const stats = row(s, attacker);
      stats[t.key ? 'unitDamage' : 'heroDamage'] += amount;
      if (t.key && t.hp <= 0) stats.kills++;
    }
    logEvent(s, this, 'damage', { owner: attacker?.owner, card: attacker?.key, targetOwner: t.owner, target: t.key || 'hero', amount });
    return result;
  });
  return {
    start(game, decks, trace) {
      const s = { cards: new Map(), combos: new Map(), handAdds: new Set(), trace: trace ? [] : null };
      active.set(game, s);
      for (const p of game.p) {
        for (const key of decks[p.owner]) row(s, { owner: p.owner, key }).copies++;
        for (const u of p.hand) row(s, u).opening++;
      }
    },
    finish(game) {
      const s = active.get(game);
      for (const p of game.p) for (const u of p.hand) row(s, u).handAtEnd++;
      active.delete(game);
      return { cards: [...s.cards.values()], combos: [...s.combos.values()], trace: s.trace };
    }
  };
}

module.exports = { installTelemetry, counters };
