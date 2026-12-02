// Battle record export (2026-11-29).
// Keeps, for every battle: the engine log, a full snapshot at the start and at every turn change (both heroes, every
// card in hand / deck order / board with stats / grave / banished), the relics and campaign node, and the result.
// The journal dialog gets an "export battle record" button; the latest 5 battles are also kept in localStorage
// ("worldwalker-battle-records") so the campaign map can export them after the battle screen has closed.
// Active in both the developer build and the player edition (2026-11-29, owner's request; the player build rewrites
// localStorage to its own prefixed storage).
//
// 2026-12-01 (Claude Code, owner's request): structured action log, so attacks, targets and damage can be analysed.
// Each record gains `actions` (format "worldwalker-actions/1"): compact rows [time, side, op, ...]:
//   P play     [t, o, 'P', key, id, slot, target]
//   A attack   [t, o, 'A', key, id, target]                 (declaration; the hit shows up as D rows)
//   U ability  [t, o, 'U', key, id, n, ...args]
//   C choose   [t, o, 'C', code, sourceKey, value]
//   K skip     [t, o, 'K', code, sourceKey]
//   D damage   [t, owner, 'D', key or 'hero', id, amount, hpAfter]   (amount after shields and guards)
//   E end turn [t, active, 'E', turn]
//   H / G / R  hand ability, graveyard ability, relic   [t, o, op, key, id, ...args]
// Actions committed from a tactical pause are logged when they reach the real battle (12-01 fix: the first version
// skipped them because the global `game` is the preview copy during a pause).
// target = 'hero0' / 'hero1' or 'owner:key#id'. The latest 40 battles are kept (about one two-chapter run); when storage
// is full the oldest records are dropped first. `runSeed` (the campaign seed) lets tools group battles by run.
(function installBattleRecord() {
  if (typeof game === 'undefined' || !game) return;
  const KEY = 'worldwalker-battle-records', KEEP = 40, FORMAT = 'worldwalker-battle-record/1', ACTIONS = 'worldwalker-actions/1';
  const proto = Object.getPrototypeOf(game);
  if (proto.__battleRecordInstalled) return;
  proto.__battleRecordInstalled = true;
  const records = new WeakMap();
  const card = u => u && ({ key: u.key, id: u.id, state: u.state, atk: u.atk, hp: u.hp, maxHp: u.maxHp,
    readyAt: u.readyAt === undefined ? undefined : +(+u.readyAt).toFixed(2), charges: u.charges, shield: u.shield });
  const snapshot = (g, reason) => ({
    reason, turn: g.turn, active: g.active, now: +g.now.toFixed(2), turnEndsAt: +(+g.turnEndsAt).toFixed(2),
    players: g.p.map(p => ({ name: p.name, hp: p.hp, maxHp: p.maxHp, nextDraw: +(+p.nextDraw).toFixed(2),
      hand: p.hand.map(card), deck: p.deck.map(u => u.key), grave: p.grave.map(u => u.key), board: p.board.map(card) })),
    exiled: (g.exiled || []).map(u => ({ owner: u.owner, key: u.key, id: u.id })),
    pending: { effects: (g.effects || []).length, events: (g.events || []).length, choices: (g.choices || []).length }
  });
  const english = g => g.p?.[0]?.name === 'You';
  function record(g) {
    let r = records.get(g);
    if (!r) {
      r = { format: FORMAT, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), startedAt: new Date().toISOString(),
        language: english(g) ? 'en' : 'zh', campaignId: g.campaignId || null, relics: [...(g.relics || [])],
        config: { turnSeconds: g.c.turnSeconds, drawInterval: g.c.drawInterval, handLimit: g.c.handLimit, boardSlots: g.c.boardSlots },
        runSeed: g.c.seed ?? null, actionsFormat: ACTIONS, actions: [],
        snapshots: [snapshot(g, 'start')], result: null };
      records.set(g, r);
    }
    return r;
  }
  function full(g) {
    const r = record(g);
    return { ...r, savedAt: new Date().toISOString(), current: snapshot(g, 'export'), history: g.history || [] };
  }
  function store(g) {
    try {
      const list = JSON.parse(localStorage.getItem(KEY) || '[]').filter(x => x && x.id !== record(g).id);
      list.unshift(full(g));
      // Drop the oldest records until the list fits in storage (shared with saves; about 30-45 KB per battle).
      for (let n = Math.min(KEEP, list.length); n >= 1; n--) {
        try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, n))); return; } catch (e) { /* quota: try fewer */ }
      }
    } catch (e) { /* storage unavailable: the journal button still exports */ }
  }
  // Structured action log.
  const T = g => Math.round(g.now * 100) / 100;
  const ref = (g, t) => {
    if (!t) return null;
    if (t.id === 'hero') return 'hero' + t.owner;
    const u = g.get?.(t) || null;
    return t.owner + ':' + (u?.key || '?') + '#' + t.id;
  };
  const log = (g, row) => { const r = record(g); if (r.actions.length < 5000) r.actions.push(row); };
  const act = (name, pre, post) => {
    const base = proto[name];
    if (typeof base !== 'function') return;
    proto[name] = function (...args) {
      // Log only the recorded battle object. During a tactical pause the global `game` is the preview copy and the
      // queued actions are committed to the real battle (TacticalPlan.commit), so `this !== game` would miss them;
      // previews and AI look-ahead copies are fresh objects that never get a record.
      if (!records.has(this)) return base.apply(this, args);
      let ctx = null;
      try { ctx = pre.call(this, args); } catch (e) { ctx = null; }
      const out = base.apply(this, args);
      try { if (ctx) post.call(this, ctx, out, args); } catch (e) { /* recording must never break the battle */ }
      return out;
    };
  };
  act('play', function ([o, id, target, slot]) {
    const u = this.p[o]?.hand.find(x => x.id === id);
    return u && { o, key: u.key, id, slot, target: ref(this, target) };
  }, function (c) {
    if (this.p[c.o].hand.some(x => x.id === c.id)) return;
    const at = this.p[c.o].board.findIndex(x => x?.id === c.id);
    log(this, [T(this), c.o, 'P', c.key, c.id, at >= 0 ? at : (c.slot ?? null), c.target]);
  });
  act('attack', function ([o, id, target]) {
    const u = this.get?.({ owner: o, id });
    return u && { o, key: u.key, id, target: ref(this, target), events: this.events.length };
  }, function (c, out) {
    if (out !== false && this.events.length > c.events) log(this, [T(this), c.o, 'A', c.key, c.id, c.target]);
  });
  act('useAbility', function ([o, id, n, ...rest]) {
    const u = this.sourceOnField?.(id) || this.p[o]?.board.find(x => x?.id === id);
    return { o, key: u?.key || '?', id, n, rest: rest.map(x => (x && typeof x === 'object' ? ref(this, x) : x)) };
  }, function (c, out) {
    if (out) log(this, [T(this), c.o, 'U', c.key, c.id, c.n, ...c.rest]);
  });
  // A tactical pause can be committed at 0 s, before the real battle has ticked: open its record first.
  if (typeof TacticalPlan !== 'undefined' && TacticalPlan.prototype && !TacticalPlan.prototype.__battleRecordCommit) {
    const commit = TacticalPlan.prototype.commit;
    TacticalPlan.prototype.__battleRecordCommit = true;
    TacticalPlan.prototype.commit = function (...args) {
      try { if (this.live && !this.live.ended) record(this.live); } catch (e) { /* never block the commit */ }
      return commit.apply(this, args);
    };
  }
  // Hand / graveyard abilities and relics: [t, o, 'H'|'G'|'R', key, id, ...args]
  for (const [name, op] of [['handAbility', 'H'], ['graveAbility', 'G'], ['useRelic', 'R']]) act(name, function ([o, id, ...rest]) {
    const p = this.p[o];
    const u = op === 'R' ? null : (p?.hand.find(x => x.id === id) || p?.grave.find(x => x.id === id) || this.locate?.(id)?.u);
    return { o, key: op === 'R' ? String(id) : (u?.key || '?'), id: op === 'R' ? null : id, rest: rest.map(x => (x && typeof x === 'object' ? ref(this, x) : x)) };
  }, function (c, out) {
    if (out) log(this, [T(this), c.o, op, c.key, c.id, ...c.rest]);
  });
  const choiceInfo = (g, o, id) => { const ch = g.choices.find(x => x.id === id && x.owner === o); return ch && { o, code: ch.code, key: ch.key || g.get?.({ owner: ch.owner, id: ch.sourceId })?.key || null }; };
  act('choose', function ([o, id, value]) { const c = choiceInfo(this, o, id); return c && { ...c, value: value && typeof value === 'object' ? JSON.stringify(value) : value }; },
    function (c, out) { if (out !== false) log(this, [T(this), c.o, 'C', c.code, c.key, c.value]); });
  act('skip', function ([o, id]) { return choiceInfo(this, o, id); },
    function (c) { log(this, [T(this), c.o, 'K', c.code, c.key]); });
  act('damage', function ([t]) {
    if (!t) return null;
    const hero = t === this.p[t.owner];
    return { t, hero, before: t.hp };
  }, function (c) {
    const amount = c.before - c.t.hp;
    if (amount) log(this, [T(this), c.t.owner, 'D', c.hero ? 'hero' : c.t.key, c.hero ? null : c.t.id, amount, c.t.hp]);
  });
  act('endTurn', function () { return { active: this.active, turn: this.turn }; },
    function (c) { if (this.turn !== c.turn) log(this, [T(this), c.active, 'E', c.turn]); });
  const wrap = (name, after) => {
    const base = proto[name];
    if (typeof base !== 'function') return;
    proto[name] = function (...args) {
      // Only the battle on screen: trial copies (trigger feasibility, AI look-ahead) share this prototype.
      if (typeof game === 'undefined' || this !== game) return base.apply(this, args);
      const before = { turn: this.turn, ended: this.ended };
      const out = base.apply(this, args);
      try { after.call(this, before); } catch (e) { /* recording must never break the battle */ }
      return out;
    };
  };
  wrap('tick', function () { if (this.running && !records.has(this)) record(this); });
  wrap('endTurn', function (before) { if (this.turn !== before.turn) { record(this).snapshots.push(snapshot(this, 'turn')); store(this); } });
  wrap('finish', function (before) {
    if (!before.ended && this.ended) {
      const r = record(this);
      r.result = { endedAt: +this.now.toFixed(2), turn: this.turn, hp: this.p.map(p => p.hp) };
      r.snapshots.push(snapshot(this, 'end'));
      store(this);
    }
  });
  function download() {
    if (typeof game === 'undefined' || !game) return;
    const data = full(game);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    a.download = `worldwalker-battle-${data.startedAt.slice(0, 19).replace(/[:T]/g, '-')}-t${game.turn}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    store(game);
  }
  window.exportBattleRecord = download;
  const close = document.getElementById('closeJournal');
  if (close && !document.getElementById('exportBattleRecord')) {
    const b = document.createElement('button');
    b.id = 'exportBattleRecord';
    b.type = 'button';
    b.textContent = english(game) ? 'Export battle record' : '导出对局记录';
    b.title = english(game) ? 'Download this battle: log and a full snapshot at every turn change.' : '下载本局记录：战斗日志与每回合开始时的完整局面。';
    b.onclick = download;
    close.before(b);
  }
})();
