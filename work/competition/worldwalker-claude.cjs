// 行走异度 AI 通关赛 · Claude 参赛脚本 v2（由 work/competition/claude-lab/build-entry.cjs 生成，请改模板后重新生成）
//
// 战斗：搜索。每次轮到己方行动且局面有变化时，列出候选出法（照引擎 AI 走、等待、打出某张牌、某怪物攻击某目标），
//   复制局面、把对方手牌与双方牌组重新洗乱（只用公开信息），用引擎 AI 推演到对方下个回合结束之后，按血量差与
//   场面评分选最优。赛前在 384 场战斗上测试：单场胜率 83.3%（引擎 AI）→ 87.8%。
// 卡牌：价值表来自赛前实测——初始卡组 + 4 张某牌，对第一、二章 192 个敌人各打两局，与初始卡组胜率之差。
// 战役：选路往前看 5 步估算血量；卡包和商店按实测价值；编组留下正价值的牌、移走负价值的牌。
'use strict';

// Search-based battle AI: at each decision, try candidate actions on copies of the game, play them out with
// the engine's own AI for both sides, and keep the best. Hidden information is re-shuffled in every copy
// (opponent hand + deck, own deck), so the search never reads the opponent's actual cards or draw order.

const OPTS = {"samples":2,"horizon":80,"research":3,"maxCandidates":14,"endTurn":false,"nextTurn":10};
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

const CARD_DELTA = {"knot":0.0394,"longcyclecolossus":0.03397,"tidecolossus":0.03125,"siegewalker":0.0299,"armillary":0.0292,"breaker":0.02243,"armschampion":0.02105,"sunkentider":0.02038,"fulltidecall":0.0197,"weaveseed":0.01903,"orbitwatch":0.01903,"brokencragguard":0.01903,"ashharvester":0.01835,"ephemeriskeeper":0.01698,"conjunctionofficer":0.01427,"lastsupply":0.01358,"arbiter":0.0129,"lantern":0.01087,"balanceinscription":0.01087,"emptyboard":0.0095,"wayfarer":0.00882,"shell":0.00613,"rearguard":0.00543,"perihelionsentry":0.00475,"unquenchedblade":0.00135,"guard":0,"ebbguard":0,"weaveanchor":-0.00068,"ashdraw":-0.00135,"recorder":-0.00205,"ebbwarden":-0.00205,"filament":-0.00407,"rebirth":-0.00475,"ashvessel":-0.00475,"courier":-0.00543,"lineweaver":-0.00543,"misnamedwitness":-0.00543,"bloodkindlevanguard":-0.0068,"tidepicker":-0.00747,"rewinder":-0.00815,"mend":-0.0095,"undertowdiver":-0.0095,"veteran":-0.0095,"traveler":-0.01222,"nailedroad":-0.01222,"bloodtax":-0.0129,"offsetbeacon":-0.01358,"relayrider":-0.01495,"thresholdkeeper":-0.01698,"orbitapprentice":-0.01835,"bulwark":-0.01903,"quartermaster":-0.02105,"understudy":-0.02175,"edgeinscription":-0.02175,"patrol":-0.02243,"auroraimpact":-0.02243,"rollcall":-0.0231,"spark":-0.0231,"scribe":-0.02445,"gale":-0.02445,"retrogradecomet":-0.02583,"vigorinscription":-0.02583,"warhunt":-0.02583,"sacrifice":-0.0265,"unansweredseat":-0.0265,"vanguard":-0.0265,"medic":-0.0265,"slopesurveyor":-0.0265,"cinderkeeper":-0.02785,"tidewatch":-0.02785,"fracture":-0.02852,"meshling":-0.03058,"imp":-0.03125,"sinkline":-0.0326,"orbitscribe":-0.0333,"leafcourier":-0.0333,"namescribe":-0.0333,"snowlinecourier":-0.0333,"sundial":-0.03737,"companionstar":-0.03873,"contract":-0.0394,"derail":-0.04075,"weaveloom":-0.04213,"tidecut":-0.04213,"broker":-0.04347,"hell":-0.0496,"pulse":-0.05095,"backtiderule":-0.05162,"offbeat":-0.0523,"siphonblade":-0.0523,"evacuate":-0.05368,"snowdispatch":-0.05368,"orbitaltide":-0.05368,"winter":-0.05368,"ritual":-0.05435,"demon":-0.05435,"fulltideverdict":-0.05435,"fixedchart":-0.05435,"fallingstar":-0.05435,"monument":-0.05435,"eccentricring":-0.05435,"aphelion":-0.05435,"dephase":-0.05435,"emptyinvitation":-0.05435,"reverseseating":-0.05435,"finalverse":-0.05435,"lingeringchant":-0.05435,"casualtyroll":-0.05435,"fate":-0.05435,"borrowed":-0.05435,"archive":-0.05435,"flowrule":-0.05435,"relief":-0.05435,"edict":-0.05435,"reprieve":-0.05435,"temperedsteelblade":-0.05435,"temperedsteelshield":-0.05435,"challengebanner":-0.05435,"tacticalinsignia":-0.05435,"fullsupport":-0.05435,"fullsortie":-0.05435,"recall":-0.05435,"lastchair":-0.05435,"keepbreath":-0.05435,"rallyhorn":-0.05435,"snowlinemandate":-0.05435,"echo":-0.05502,"finalverdict":-0.05502,"tidemark":-0.05502,"leaveposition":-0.05502,"dualtidemark":-0.0557,"stalledastrolabe":-0.0557,"avalanche":-0.0557,"ember":-0.05638,"reignite":-0.05708,"borrowedshape":-0.05708,"delaynote":-0.05708,"ebbcache":-0.05775,"tidegate":-0.05775,"frozenline":-0.05842,"seal":-0.05842,"hasteinscription":-0.05842,"flowcall":-0.0591,"ebbhaul":-0.0591,"tidetable":-0.0591,"ceasefire":-0.0591,"tidecutline":-0.05978,"soulkiln":-0.06045,"doubletide":-0.06725,"deckindex":-0.06863,"tomorrow":-0.072,"observatory":-0.07677};
const RELIC_VALUE = {"banner":5.16,"return":4.62,"ember":2.99,"dream":1.9,"clock":1.9,"exile":0.54,"sketch":0.54,"duskMarker":0,"snowNeedle":0,"missingDocket":0,"stationTag":0,"escortClasp":0,"leakingCup":0,"lastBell":0,"core":0,"lockBox":0,"blankStamp":0,"staggerGauge":0,"deadlinePendulum":0,"spareKey":0,"salvageList":0,"invertedBell":0,"rearstep":0,"watchBell":0,"bladeSheath":0,"unwornInk":0,"ashTray":0,"archiveMirror":0,"fifthClasp":0,"coin":0,"leyLantern":0,"departureNote":0,"scarBanner":0,"gapWhistle":0,"nameTongs":0,"expiredLedger":0,"twinDial":0,"silentWeight":0,"unalteredDial":0,"openSlotWeight":0};
const STARTER = { spark: 3, filament: 3, shell: 4, pulse: 3, mend: 3, knot: 3, meshling: 3, weaveanchor: 3, weaveloom: 3, weaveseed: 2 };

// Measured value of one copy (win-rate change per added copy). Unknown cards count as slightly negative,
// because the experiment showed most cards dilute the deck.
// Starter cards: value from the swap experiment (all copies of one starter card replaced by 初生结点/knot):
// per-copy value = knot's per-copy value − gain per swapped copy. Most starter cards are weak, so
// strong new cards replace them instead of only being added on top.
const STARTER_VALUE = { knot: 0.0394, spark: -0.0050, filament: -0.0005, shell: 0.0115, pulse: -0.0195, mend: -0.0095, meshling: -0.0240, weaveanchor: -0.0023, weaveloom: -0.0095, weaveseed: 0.0013 };
function delta(key) {
  if (STARTER_VALUE[key] !== undefined) return STARTER_VALUE[key];
  return CARD_DELTA[key] !== undefined ? CARD_DELTA[key] : -0.002;
}

function limits(settings) { return { min: settings?.deckMin || 30, max: settings?.deckMax || 60 }; }

// Deck value: sum of per-copy values.
function deckValue(deck) {
  let v = 0;
  for (const k of deck) v += delta(k);
  return v;
}

// Best deck from a pool: every positive card, then the best of the rest until the minimum, up to the maximum.
function buildDeck(pool, min, max) {
  const items = pool.map((k, i) => ({ k, i, v: delta(k) }));
  const sorted = [...items].sort((a, b) => b.v - a.v || a.i - b.i);
  const take = new Set();
  for (const x of sorted) { if (take.size >= max) break; if (x.v > 0 || take.size < min) take.add(x.i); }
  const deck = [], collection = [];
  pool.forEach((k, i) => (take.has(i) ? deck : collection).push(k));
  return [deck, collection];
}
// ---------- map: maximise the chance of surviving to the boss ----------
// Measured win rates (engine AI; the search bot adds about 5 points) by node type and starting HP.
function pWin(type, hp, max) {
  const r = hp / (max || 36);
  const base = type === 'elite' ? 0.78 : type === 'boss' ? 0.8 : 0.87;
  const f = r >= 0.83 ? 1 : r >= 0.6 ? 0.89 : r >= 0.42 ? 0.84 : r >= 0.22 ? 0.55 : 0.4;
  return Math.max(0.05, Math.min(0.98, base * f));
}
const LOSS = { battle: 6, elite: 9, boss: 8 };
// Best log-probability of reaching and beating the chapter boss from node id with hp, over the whole map.
function survival(run, id, hp, memo) {
  const key = id + '@' + Math.round(hp / 2);
  if (memo.has(key)) return memo.get(key);
  memo.set(key, -50);
  const n = (run.nodes || []).find(x => x.id === id);
  if (!n) return 0;
  const max = run.maxHp || 36;
  let h = hp, v = 0;
  if (LOSS[n.type]) { v += Math.log(pWin(n.type, h, max)); h = Math.max(1, h - LOSS[n.type]); }
  if (n.type === 'rest') h = Math.min(max, h + 14);
  if (n.type === 'chest') v += 0.02;
  if (n.type === 'shop') v += (run.gold || 0) >= 35 ? 0.015 : 0;
  if (n.type === 'camp') { const [best] = buildDeck([...run.deck, ...run.collection], 30, 60); v += Math.min(0.08, Math.max(0.005, (deckValue(best) - deckValue(run.deck)) * 0.5)); }
  if (n.type === 'battle') v += 0.01; // card packs improve the deck slightly
  let best = -Infinity;
  for (const x of n.next || []) best = Math.max(best, survival(run, x, h, memo));
  const out = v + (n.type === 'boss' || !(n.next || []).length ? 0 : best);
  memo.set(key, out);
  return out;
}
module.exports = {
  meta: { name: 'claude-search', author: 'Claude', version: '2' },

  routeValue(node, run, settings) {
    return survival(run, node.id, run.hp, new Map());
  },

  packValue(cards, pack, run, deckMax) {
    // Whole bundle enters the deck; harmful cards can be moved out at a camp, so count only the gains
    // (measured: clears 16 → 20 of 288 seeds with the engine AI).
    return (pack.cards || []).reduce((s, k) => s + Math.max(0, delta(k)), 0) * 100;
  },

  relicValue(id, run) {
    return RELIC_VALUE[id] !== undefined ? RELIC_VALUE[id] : 0.5;
  },

  editDeck(CARDS, run, settings) {
    const { min, max } = limits(settings);
    return buildDeck([...run.deck, ...run.collection], min, max);
  },

  storyChoice(run, node, options) {
    return options[0];
  },

  routeEventChoice(run, event, options, helpers) {
    if (!options.length) return { fallback: true };
    const worst = list => [...list].sort((a, b) => deckValue([b]) - deckValue([a]))[list.length - 1];
    const byDelta = (a, b) => delta(a) - delta(b);
    const choice = options[0];
    const c = choice.choice || {};
    const out = c.remove || c.copy || c.swap ? [...run.deck].sort(byDelta)[0] : undefined;
    const incoming = c.sell || c.swap ? [...run.collection].filter(k => k !== out).sort((a, b) => delta(b) - delta(a))[0] : undefined;
    const trimmed = c.trim ? [...run.deck].sort(byDelta).slice(0, helpers?.trimCount ? helpers.trimCount(run) : 0) : undefined;
    return { index: choice.index, out, incoming, trimmed };
  },

  battleBot(game, owner, baseBot) {
    return searchBot(game, owner, baseBot);
  }
};
