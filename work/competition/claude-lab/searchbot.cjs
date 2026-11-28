// Search-based battle AI: at each decision, try candidate actions on copies of the game, play them out with
// the engine's own AI for both sides, and keep the best. Hidden information is re-shuffled in every copy
// (opponent hand + deck, own deck), so the search never reads the opponent's actual cards or draw order.
'use strict';

const OPTS = Object.assign({ samples: 2, horizon: 45, research: 3, maxCandidates: 14, endTurn: true, nextTurn: 10 }, process.env.SB_OPTS ? JSON.parse(process.env.SB_OPTS) : {});
let rolling = false;

// Deep copy of a game. Engine objects come from a vm realm, so Map/Set are detected by tag, not instanceof.
// The card table `c` is static and shared.
function clone(src) {
  const seen = new Map();
  const walk = v => {
    if (v === null || typeof v !== 'object') return v;
    const hit = seen.get(v);
    if (hit !== undefined) return hit;
    if (Array.isArray(v)) { const a = new Array(v.length); seen.set(v, a); for (let i = 0; i < v.length; i++) a[i] = walk(v[i]); return a; }
    const tag = Object.prototype.toString.call(v);
    if (tag === '[object Map]') { const m = new v.constructor(); seen.set(v, m); for (const [k, x] of v) m.set(walk(k), walk(x)); return m; }
    if (tag === '[object Set]') { const s = new v.constructor(); seen.set(v, s); for (const x of v) s.add(walk(x)); return s; }
    const o = Object.create(Object.getPrototypeOf(v)); seen.set(v, o);
    for (const k of Object.keys(v)) o[k] = k === 'c' ? v[k] : walk(v[k]);
    return o;
  };
  return walk(src);
}

// Small deterministic generator (the rules forbid outside randomness; everything derives from game state).
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Hide what the bot may not know: the opponent's hand and deck, and the order of its own deck.
function determinize(g, owner, seed) {
  const r = rng(seed);
  const foe = g.p[1 - owner], me = g.p[owner];
  const pool = shuffle([...foe.hand, ...foe.deck], r);
  foe.hand = pool.slice(0, foe.hand.length);
  foe.deck = pool.slice(foe.hand.length);
  shuffle(me.deck, r);
}

function power(g, o) {
  let s = 0;
  for (const u of g.p[o].board) {
    if (!u) continue;
    if (u.kind === 'unit') s += (u.state === 'ready' ? 1 : 0.6) * ((u.atk || 0) * 1.2 + Math.max(0, u.hp || 0) * 0.8);
    else s += 1.5;
  }
  return s;
}
function evaluate(g, owner) {
  const me = g.p[owner], foe = g.p[1 - owner];
  if (g.ended || me.hp <= 0 || foe.hp <= 0) {
    if (foe.hp <= 0 && me.hp > 0) return 1000 + me.hp;
    if (me.hp <= 0) return -1000 - foe.hp;
  }
  return (me.hp - foe.hp) * 1.0 + (OPTS.wPower ?? 0.35) * (power(g, owner) - power(g, 1 - owner)) + (OPTS.wHand ?? 0.4) * (me.hand.length - foe.hand.length);
}

// Candidate actions for the side to move. Each returns true when it changed the game.
function candidates(g, owner) {
  const list = [{ name: 'base' }, { name: 'wait' }];
  if (OPTS.endTurn && g.active === owner && !g.events.length && !g.effects.length) list.push({ name: 'end' });
  const p = g.p[owner];
  const seenKey = new Set();
  for (const h of p.hand) {
    if (seenKey.has(h.key)) continue;
    seenKey.add(h.key);
    const d = g.c.cards[h.key];
    if (!d) continue;
    if (d.target) {
      const targets = (g.targets?.(owner, h.key) || []).slice(0, 4);
      for (const t of targets) list.push({ name: 'play', id: h.id, key: h.key, target: { owner: t.owner, id: t.id } });
    } else {
      const slot = p.board.findIndex((u, i) => !u && (!g.selectedSlotOpen || g.selectedSlotOpen(owner, i)));
      if (slot >= 0) list.push({ name: 'play', id: h.id, key: h.key, slot });
    }
  }
  if (g.turn > 1 && g.attackLockTurn !== g.turn) {
    const targets = (g.attackTargets?.(owner) || []).slice(0, 5);
    for (const u of p.board) {
      if (!u || u.kind !== 'unit' || u.state !== 'ready' || !(u.charges > 0)) continue;
      if (g.events.some(e => e.source.id === u.id)) continue;
      for (const t of targets) list.push({ name: 'attack', id: u.id, target: { owner: t.owner, id: t.id } });
    }
  }
  // Field abilities (①②③ of deployed cards) and pending trigger choices.
  if (OPTS.abilities) {
    for (const u of p.board) {
      if (!u) continue;
      for (const n of [1, 2, 3]) {
        if (!g.canAbility?.(u, n)) continue;
        const ts = g.abilityTargets?.(u, n) || [];
        if (!ts.length) list.push({ name: 'ability', id: u.id, n });
        for (const t of ts.slice(0, 3)) list.push({ name: 'ability', id: u.id, n, target: t.id });
      }
    }
  }
  if (OPTS.choices) {
    for (const c of g.choices.filter(c => c.owner === owner)) {
      for (const x of (g.choiceOptions(c) || []).slice(0, 4)) list.push({ name: 'choose', id: c.id, value: x.value });
      list.push({ name: 'skip', id: c.id });
    }
  }
  return list.slice(0, OPTS.maxCandidates);
}

function apply(g, owner, cand, baseBot) {
  switch (cand.name) {
    case 'base': plus(g, owner, baseBot); return true;
    case 'wait': return true;
    case 'end': return g.requestEndTurn(owner);
    case 'play': return cand.target ? g.play(owner, cand.id, cand.target) : g.play(owner, cand.id, null, cand.slot);
    case 'attack': return g.attack(owner, cand.id, cand.target);
    case 'ability': return cand.target !== undefined ? g.useAbility(owner, cand.id, cand.n, cand.target) : g.useAbility(owner, cand.id, cand.n);
    case 'choose': return g.choose(owner, cand.id, cand.value);
    case 'skip': return g.skip(owner, cand.id);
  }
  return false;
}

// Improved default policy for my side (measured without search: 85.2% → 87.0%):
// use 回流缝合/mend as soon as possible, and let every ready monster attack (hero if open, else the weakest).
function slotFor(g, o) { return g.p[o].board.findIndex((u, i) => !u && (!g.selectedSlotOpen || g.selectedSlotOpen(o, i))); }
function plus(g, o, baseBot) {
  if (OPTS.plus && g.running && !g.ended && g.active === o && !g.orderRequest && !g.triggerRequest) {
    const p = g.p[o];
    const m = p.hand.find(h => h.key === 'mend');
    if (m && p.hand.length < g.c.handLimit && !g.c.cards.mend.target) { const s = slotFor(g, o); if (s >= 0) g.play(o, m.id, null, s); }
    if (g.turn > 1 && g.attackLockTurn !== g.turn) {
      for (const u of p.board) {
        if (!u || u.kind !== 'unit' || u.state !== 'ready' || !(u.charges > 0) || g.events.some(e => e.source.id === u.id)) continue;
        const ts = g.attackTargets(o) || [];
        if (!ts.length) break;
        const hero = ts.find(t => t.id === 'hero');
        const pick = hero || ts.map(t => ({ t, u: g.get(t) })).filter(x => x.u).sort((a, b) => a.u.hp - b.u.hp)[0]?.t;
        if (pick) g.attack(o, u.id, { owner: pick.owner, id: pick.id });
      }
    }
  }
  return baseBot.call(g, o);
}

function rollout(g, owner, horizon, baseBot) {
  g.bot = function (o) { return o === owner ? plus(this, o, baseBot) : baseBot.call(this, o); };
  const end = g.now + horizon;
  for (let i = 0; i < horizon * 20 + 5 && !g.ended && g.now < end; i++) g.tick(.05);
  return evaluate(g, owner);
}

function signature(g, owner) {
  const p = g.p[owner], f = g.p[1 - owner];
  const b = x => x ? x.id + ':' + x.state + ':' + (x.charges || 0) + ':' + x.hp : '-';
  return [g.turn, g.active, p.hand.map(h => h.id).join(','), p.board.map(b).join(','), f.board.map(b).join(','), g.events.length].join('|');
}

const memory = new WeakMap();
const STATS = {};
function searchBot(game, owner, baseBot) {
  if (rolling || !game.running || game.ended) return plus(game, owner, baseBot);
  // Opponent's turn and pending decisions stay with the engine AI.
  const myChoices = game.choices.some(c => c.owner === owner);
  if (game.orderRequest || game.triggerRequest) return baseBot.call(game, owner);
  if (game.active !== owner && !(OPTS.oppTurn && (myChoices || OPTS.abilities))) return baseBot.call(game, owner);
  if (myChoices && !OPTS.choices) return baseBot.call(game, owner);
  const sig = signature(game, owner);
  const mem = memory.get(game) || {};
  if (mem.sig === sig && game.now - mem.at < OPTS.research) {
    if (mem.pick === 'base') return plus(game, owner, baseBot);
    return;
  }
  const list = candidates(game, owner);
  // Through the opponent's next turn, plus the start of my next turn so banked time is valued.
  const horizon = Math.min(OPTS.horizon, Math.max(8, game.turnEndsAt - game.now) + 32 + OPTS.nextTurn);
  let best = null, bestScore = -Infinity;
  rolling = true;
  try {
    for (const cand of list) {
      let total = 0, ok = true;
      for (let s = 0; s < OPTS.samples; s++) {
        const c = clone(game);
        determinize(c, owner, (Math.floor(game.now * 20) * 7919 + s * 104729 + game.turn * 31) >>> 0);
        if (!apply(c, owner, cand, baseBot)) { ok = false; break; }
        total += rollout(c, owner, horizon, baseBot);
      }
      if (!ok) continue;
      const score = total / OPTS.samples + (cand.name === 'base' ? 0.25 : 0);
      if (score > bestScore) { bestScore = score; best = cand; }
    }
  } finally { rolling = false; }
  memory.set(game, { sig, at: game.now, pick: best?.name || 'base' });
  if (OPTS.stats) { const k = (best?.name || 'base') + (best?.name === 'play' ? ':' + best.key + (best.target ? (best.target.id === 'hero' ? '>hero' : best.target.owner === owner ? '>mine' : '>foe') : '') : '') + ' rem<' + (Math.ceil((game.turnEndsAt - game.now) / 10) * 10); STATS[k] = (STATS[k] || 0) + 1; }
  if (!best || best.name === 'base') return plus(game, owner, baseBot);
  apply(game, owner, best, baseBot);
}

module.exports = { searchBot, clone, determinize, evaluate, OPTS, STATS };
