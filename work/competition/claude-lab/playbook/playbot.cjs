// Playbook battle bot (2026-11-29): the engine AI plus whole combo lines.
// On its own turn, when the state changed, it lists the lines whose `when` holds, plays each one out on copies of the
// game (hidden information re-shuffled; the opponent and everything after the line is the engine AI) through the
// opponent's next turn, does the same for "engine AI only", and commits to the best line if it beats the baseline.
// A committed line runs step by step in the real game with the same executor; a step that stalls aborts the line and
// control returns to the engine AI. Usage: const bot = makeBot(lines); installBots(game, bot, null) / judgecore duel.
'use strict';

const OPTS = { samples: 2, margin: 0.5, research: 4, maxLines: 8, horizonNext: 6, stepTimeout: { play: 3, attack: 35, ability: 65 } };

function clone(src) {
  const seen = new Map();
  const walk = v => {
    if (v === null || typeof v !== 'object') return v;
    const hit = seen.get(v); if (hit !== undefined) return hit;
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
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function determinize(g, o, seed) {
  const r = rng(seed), foe = g.p[1 - o], me = g.p[o];
  const pool = shuffle([...foe.hand, ...foe.deck], r);
  foe.hand = pool.slice(0, foe.hand.length); foe.deck = pool.slice(foe.hand.length);
  shuffle(me.deck, r);
}
function power(g, o) {
  let s = 0;
  for (const u of g.p[o].board) { if (!u) continue; s += u.kind === 'unit' ? (u.state === 'ready' ? 1 : 0.6) * ((u.atk || 0) * 1.2 + Math.max(0, u.hp || 0) * 0.8) : 1.5; }
  return s;
}
function evaluate(g, o) {
  const me = g.p[o], foe = g.p[1 - o];
  if (foe.hp <= 0 && me.hp > 0) return 1000 + me.hp;
  if (me.hp <= 0) return -1000 - foe.hp;
  return (me.hp - foe.hp) + 0.35 * (power(g, o) - power(g, 1 - o)) + 0.4 * (me.hand.length - foe.hand.length);
}

// ---- line matching -------------------------------------------------------------------------------------------
function zoneKeys(g, o) {
  const p = g.p[o];
  return {
    hand: p.hand.map(u => u.key), board: p.board.filter(u => u && (u.kind !== 'unit' || u.state === 'ready')).map(u => u.key),
    grave: p.grave.map(u => u.key), deck: p.deck.map(u => u.key), exiled: (g.exiled || []).filter(u => u.owner === o).map(u => u.key)
  };
}
function contains(have, need) { const left = [...have]; for (const k of need || []) { const i = left.indexOf(k); if (i < 0) return false; left.splice(i, 1); } return true; }
// Loose match: the first step can be done now, board/grave/exiled requirements hold, and every other card the line
// uses exists somewhere I own (hand, board, grave, banished, deck). Whether the line is worth it, including a line
// that stalls halfway, is left to the simulation.
function matches(g, o, line) {
  const w = line.when || {}, z = zoneKeys(g, o), foe = g.p[1 - o];
  if (!['board', 'grave', 'exiled'].every(k => contains(z[k], w[k]))) return false;
  const all = [...z.hand, ...z.board, ...z.grave, ...z.exiled, ...z.deck, ...g.p[o].board.filter(Boolean).map(u => u.key)];
  const used = [...(w.hand || []), ...(line.steps || []).map(s => s.card).filter(Boolean)];
  if (!used.every(k => all.includes(k))) return false;
  const first = (line.steps || [])[0];
  if (first?.do === 'play' && !z.hand.includes(first.card)) return false;
  if (first?.do === 'ability' && !z.hand.includes(first.card) && !g.p[o].board.some(u => u && u.key === first.card)) return false;
  if (first?.do === 'attack' && !g.p[o].board.some(u => u && u.key === first.card && u.state === 'ready')) return false;
  const enemyUnits = foe.board.filter(u => u && u.kind === 'unit').length;
  if ((w.enemyUnitsAtLeast || 0) > enemyUnits) return false;
  if (w.enemyHpAtMost !== undefined && foe.hp > w.enemyHpAtMost) return false;
  if (w.myHpAtMost !== undefined && g.p[o].hp > w.myHpAtMost) return false;
  return true;
}

// ---- executor (shared by simulation and the real game) -------------------------------------------------------
function findCard(g, id) {
  for (const p of g.p) for (const z of ['board', 'hand', 'deck', 'grave']) { const u = p[z].find(x => x && x.id === id); if (u) return { u, zone: z, owner: p.owner }; }
  const u = (g.exiled || []).find(x => x.id === id); return u ? { u, zone: 'exiled', owner: u.owner } : null;
}
function optionScore(g, o, opt, spec) {
  const ref = [opt.value, opt.targetId, opt.handId, opt.deckId, opt.id].map(v => (v !== undefined ? findCard(g, v) : null)).find(Boolean);
  if (!spec || spec === 'none') return 0;
  if (spec === 'enemy_hero') return /英雄|角色|hero/i.test(String(opt.label)) || opt.value === 'hero' ? 10 : -1;
  if (!ref) return -1;
  const [kind, key] = String(spec).split(':');
  if (kind === 'enemy_unit_best' || kind === 'enemy_unit_any') return ref.owner !== o && ref.u.kind === 'unit' ? 5 + (ref.u.atk || 0) + (ref.u.hp || 0) / 2 : -1;
  if (key) return ref.u.key === key && (kind !== 'own_unit' || ref.owner === o) && (!['deck', 'grave', 'hand', 'exiled'].includes(kind) || ref.zone === kind) ? 10 : (ref.u.key === key ? 6 : -1);
  return 0;
}
function answerChoices(g, o, plan) {
  const specs = plan.line.steps.slice(plan.i);
  for (const c of [...g.choices].filter(c => c.owner === o)) {
    const opts = g.choiceOptions(c) || [];
    if (!opts.length) continue;
    const mine = specs.filter(s => s.card === c.key);
    if (!mine.length && !specs.some(s => s.card === c.key) && !plan.line.steps.some(s => s.card === c.key)) continue; // not ours: leave to the engine AI
    const want = (mine.length ? mine : specs).map(s => s.target).filter(Boolean);
    let best = null, bestScore = -Infinity;
    for (const x of opts) { const sc = Math.max(0, ...want.map(t => optionScore(g, o, x, t))); if (sc > bestScore) { bestScore = sc; best = x; } }
    if (best && g.choose(o, c.id, best.value)) plan.fired.add(c.code);
  }
}
// A step is fired once its effect has been activated as many times (since the plan started) as there are steps with
// the same effect up to and including it (魔剑士② sets 狂风, then 共沉线).
function fired(g, o, plan, s) {
  const n = s.n || 1, short = g.c.cards[s.card]?.short || s.card;
  const need = plan.line.steps.slice(0, plan.i + 1).filter(x => x.do === 'ability' && x.card === s.card && (x.n || 1) === n).length;
  const count = g.history.filter(h => h.time >= plan.start - 1e-6 && h.text.startsWith(g.p[o].name) && h.text.includes('发动「' + short + '」' + n)).length;
  return count >= need || (need === 1 && plan.fired.has(s.card + n));
}
// Cards in hand that the rest of the plan still needs: hidden from the engine AI while it acts.
function reserved(g, o, plan) {
  const keys = plan.line.steps.slice(plan.i).filter(s => s.do === 'play' || s.do === 'ability').map(s => s.card);
  const out = [];
  for (const k of keys) { const u = g.p[o].hand.find(x => x.key === k && !out.includes(x)); if (u) out.push(u); }
  return out;
}
function baseWithout(g, o, base, hide) {
  if (!hide.length) return base.call(g, o);
  const hand = g.p[o].hand;
  g.p[o].hand = hand.filter(u => !hide.includes(u));
  // The hidden cards were out of the engine AI's reach, so they are still exactly where they were: put them back.
  try { return base.call(g, o); } finally { g.p[o].hand = [...g.p[o].hand, ...hide]; }
}
function newPlan(line, g) { return { line, i: 0, start: g.now, stepStart: g.now, fired: new Set(), waitFrom: null, delayUntil: null, activated: false }; }
// Advance the plan as far as possible now. Returns 'done', 'abort', 'idle' (waiting on the clock; the engine AI may act)
// or 'busy' (waiting for this line's own step; the engine AI should not spend cards).
function stepPlan(g, o, plan) {
  for (let guard = 0; guard < 8; guard++) {
    answerChoices(g, o, plan);
    const s = plan.line.steps[plan.i];
    if (!s) return 'done';
    const next = () => { plan.i++; plan.stepStart = g.now; plan.waitFrom = null; plan.delayUntil = null; plan.activated = false; };
    const age = g.now - plan.stepStart, p = g.p[o];
    if (s.do === 'wait') { if (plan.waitFrom === null) plan.waitFrom = g.turn; if (g.active === o && g.turn > plan.waitFrom) { next(); continue; } return 'idle'; }
    if (s.do === 'delay') { if (plan.delayUntil === null) plan.delayUntil = g.now + (Number(s.seconds) || 1); if (g.now >= plan.delayUntil) { next(); continue; } return 'busy'; }
    if (s.do === 'enemy_turn_end') {
      if (g.active !== o && g.turnEndsAt - g.now <= (Number(s.secondsLeft) || 10)) { next(); continue; }
      return age > 95 ? 'abort' : 'idle';
    }
    if (s.do === 'play') {
      if (g.active !== o) return 'idle';
      const u = p.hand.find(x => x.key === s.card);
      if (!u) { if (age > OPTS.stepTimeout.play) return 'abort'; return 'busy'; }
      let target;
      if (g.c.cards[s.card].target) {
        target = (g.targets(o, s.card) || []).map(r => ({ r, sc: optionScore(g, o, { value: r.id }, s.target) })).sort((a, b) => b.sc - a.sc)[0]?.r;
        if (!target) return 'abort';
      }
      const slot = p.board.findIndex((x, i) => !x && (!g.selectedSlotOpen || g.selectedSlotOpen(o, i)));
      if (!g.play(o, u.id, target, slot < 0 ? undefined : slot)) return age > OPTS.stepTimeout.play ? 'abort' : 'busy';
      next(); continue;
    }
    if (s.do === 'ability') {
      if (fired(g, o, plan, s)) { next(); continue; }
      const n = s.n || 1, code = s.card + n;
      const u = p.board.find(x => x && x.key === s.card) || p.hand.find(x => x.key === s.card);
      if (u && !plan.activated && p.board.includes(u) && g.canAbility(u, n)) {
        const ts = g.abilityTargets(u, n) || [];
        const t = ts.length ? ts.map(x => ({ x, sc: optionScore(g, o, { value: x.id }, s.target) })).sort((a, b) => b.sc - a.sc)[0].x : null;
        if (g.useAbility(o, u.id, n, t?.id)) { plan.activated = true; plan.fired.add(code); next(); continue; }
      }
      if (u && p.hand.includes(u)) { let ok = false; try { ok = g.handAbility(o, u.id); } catch (e) { ok = false; } if (ok) { plan.fired.add(code); next(); continue; } }
      if (!u) return 'abort';
      if (age > OPTS.stepTimeout.ability) return 'abort';
      // Waiting for the effect's own timing (opponent's turn, arrival, countdown): the engine AI may act meanwhile,
      // with this plan's cards hidden from it.
      return 'idle';
    }
    if (s.do === 'attack') {
      const u = p.board.find(x => x && x.key === s.card);
      if (!u) return 'abort';
      if (g.active !== o || u.state !== 'ready' || !(u.charges > 0) || g.attackLockTurn === g.turn) return age > OPTS.stepTimeout.attack ? 'abort' : (g.active === o ? 'busy' : 'idle');
      const ts = g.attackTargets(o) || [];
      const t = s.target === 'enemy_hero' ? ts.find(r => !findCard(g, r.id)) || ts[0]
        : ts.filter(r => findCard(g, r.id)).sort((a, b) => (findCard(g, b.id).u.atk || 0) - (findCard(g, a.id).u.atk || 0))[0] || ts[0];
      if (!t || !g.attack(o, u.id, t)) return 'abort';
      next(); continue;
    }
    next();
  }
  return 'busy';
}

// ---- the bot -------------------------------------------------------------------------------------------------
function makeBot(lines, opts = {}) {
  Object.assign(OPTS, opts);
  const state = new WeakMap();
  const stats = { decisions: 0, committed: 0, completed: 0, aborted: 0, byLine: {} };
  function simulate(g, o, line, base, seed) {
    const c = clone(g);
    determinize(c, o, seed);
    const plan = line ? newPlan(line, c) : null;
    let planOver = !plan;
    c.bot = function (who) {
      if (who !== o || planOver) return base.call(this, who);
      if (this.orderRequest || this.triggerRequest) return base.call(this, who);
      const r = stepPlan(this, o, plan);
      if (r === 'done' || r === 'abort') { planOver = true; return base.call(this, who); }
      if (r === 'idle') return baseWithout(this, o, base, reserved(this, o, plan));
    };
    c.interactiveOrdering = g.interactiveOrdering; c.interactiveTriggers = g.interactiveTriggers;
    const startTurn = c.turn, limit = c.now + 95;
    for (let i = 0; i < 2400 && !c.ended && c.now < limit; i++) {
      if (c.active === o && c.turn >= startTurn + 2 && c.now >= c.turnEndsAt - 30 + OPTS.horizonNext) break;
      if (!c.running) c.running = true;
      c.tick(.05);
    }
    return evaluate(c, o);
  }
  function choose(g, o, base) {
    const cand = lines.filter(l => { try { return matches(g, o, l); } catch (e) { return false; } }).slice(0, OPTS.maxLines);
    if (!cand.length) return null;
    stats.decisions++;
    const seeds = Array.from({ length: OPTS.samples }, (_, s) => ((Math.floor(g.now * 20) * 7919 + s * 104729 + g.turn * 31) >>> 0));
    const score = line => seeds.reduce((a, sd) => a + simulate(g, o, line, base, sd), 0) / seeds.length;
    const baseline = score(null);
    let best = null, bestScore = baseline + OPTS.margin;
    for (const l of cand) { const sc = score(l); if (sc > bestScore) { bestScore = sc; best = l; } }
    return best;
  }
  const bot = function (g, o, base) {
    if (g.__pbSim) return base.call(g, o);
    let st = state.get(g); if (!st) { st = { plan: null, sig: '', at: -99 }; state.set(g, st); }
    if (g.orderRequest || g.triggerRequest) return base.call(g, o);
    if (st.plan) {
      const r = stepPlan(g, o, st.plan);
      if (r === 'done' || r === 'abort') {
        stats[r === 'done' ? 'completed' : 'aborted']++;
        if (r === 'abort') { const s = st.plan.line.steps[st.plan.i] || {}; const k = `${st.plan.line.id}@${st.plan.i + 1}:${s.do}:${s.card || ''}`; (stats.aborts ||= {})[k] = ((stats.aborts || {})[k] || 0) + 1; }
        (stats.byLine[st.plan.line.id] ||= { committed: 0, done: 0, abort: 0 })[r === 'done' ? 'done' : 'abort']++;
        st.plan = null; st.at = g.now;
        return base.call(g, o);
      }
      if (r === 'idle') return baseWithout(g, o, base, reserved(g, o, st.plan));
      return;   // busy: do not let the engine AI spend this line's cards
    }
    if (g.active === o && g.running && !g.ended) {
      const p = g.p[o];
      const sig = [g.turn, p.hand.map(u => u.key).sort().join(','), p.board.map(u => u ? u.key + u.state : '-').join(','), g.p[1 - o].board.filter(Boolean).length].join('|');
      if (sig !== st.sig && g.now - st.at >= OPTS.research) {
        st.sig = sig; st.at = g.now;
        g.__pbSim = true;
        let line = null;
        try { line = choose(g, o, base); } finally { g.__pbSim = false; }
        if (line) {
          st.plan = newPlan(line, g); stats.committed++;
          (stats.byLine[line.id] ||= { committed: 0, done: 0, abort: 0 }).committed++;
          return bot(g, o, base);
        }
      }
    }
    return base.call(g, o);
  };
  bot.stats = stats;
  return bot;
}

module.exports = { makeBot, matches, evaluate };
